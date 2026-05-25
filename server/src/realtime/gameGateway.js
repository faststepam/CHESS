import { Chess } from 'chess.js';
import { Server } from 'socket.io';
import { query, withTransaction } from '../config/db.js';
import { env } from '../config/env.js';
import { socketAuth } from '../middleware/socketAuth.js';
import { markUserOffline, markUserOnline } from './presence.js';
import {
  deleteFinishedTable,
  getClockState,
  settleFinishedGame,
  resolveTimedOutTable,
  updateFinishedGameRecord
} from '../services/gameClockService.js';
import { getTableRowById, getTableRowForParticipant } from '../services/tableService.js';
import { normalizeTable } from '../utils/normalizeTable.js';

const LOCKED_PARTICIPANT_TABLE_QUERY = `
  SELECT
    table_code,
    price,
    prize_pool,
    access_type,
    host_color,
    status,
    host_user_id,
    guest_user_id,
    current_fen,
    move_history,
    result_type,
    winner_user_id,
    resigned_by_user_id,
    buy_in_deducted_at,
    payout_processed_at,
    time_control_ms,
    white_time_left_ms,
    black_time_left_ms,
    turn_started_at,
    started_at,
    finished_at,
    last_move_at
  FROM chess_tables
  WHERE table_code = $1
    AND (host_user_id = $2 OR guest_user_id = $2)
  LIMIT 1
  FOR UPDATE
`;

function getPlayerColor(tableRow, userId) {
  const hostColor = tableRow.host_color || 'w';

  if (tableRow.host_user_id === userId) {
    return hostColor;
  }

  if (tableRow.guest_user_id === userId) {
    return hostColor === 'w' ? 'b' : 'w';
  }

  return null;
}

async function loadParticipantTable(tableId, userId) {
  const result = await getTableRowForParticipant(tableId, userId);
  return result.rowCount === 0 ? null : result.rows[0];
}

async function persistGameState(tableId, payload) {
  await query(
    `
      UPDATE chess_tables
      SET current_fen = $1,
          move_history = $2::jsonb,
          status = $3,
          result_type = $4,
          winner_user_id = $5,
          resigned_by_user_id = $6,
          started_at = COALESCE(started_at, $7),
          finished_at = $8,
          last_move_at = $9,
          white_time_left_ms = $10,
          black_time_left_ms = $11,
          turn_started_at = $12
      WHERE table_code = $13
    `,
    [
      payload.currentFen,
      JSON.stringify(payload.moveHistory),
      payload.status,
      payload.resultType,
      payload.winnerUserId,
      payload.resignedByUserId,
      payload.startedAt,
      payload.finishedAt,
      payload.lastMoveAt,
      payload.whiteTimeLeftMs,
      payload.blackTimeLeftMs,
      payload.turnStartedAt,
      tableId
    ]
  );

  const refreshed = await getTableRowById(tableId);
  return refreshed.rows[0];
}

async function persistGameStateWithClient(client, tableId, payload) {
  await client.query(
    `
      UPDATE chess_tables
      SET current_fen = $1,
          move_history = $2::jsonb,
          status = $3,
          result_type = $4,
          winner_user_id = $5,
          resigned_by_user_id = $6,
          started_at = COALESCE(started_at, $7),
          finished_at = $8,
          last_move_at = $9,
          white_time_left_ms = $10,
          black_time_left_ms = $11,
          turn_started_at = $12
      WHERE table_code = $13
    `,
    [
      payload.currentFen,
      JSON.stringify(payload.moveHistory),
      payload.status,
      payload.resultType,
      payload.winnerUserId,
      payload.resignedByUserId,
      payload.startedAt,
      payload.finishedAt,
      payload.lastMoveAt,
      payload.whiteTimeLeftMs,
      payload.blackTimeLeftMs,
      payload.turnStartedAt,
      tableId
    ]
  );
}

function getDrawResultType(chess) {
  if (typeof chess.isStalemate === 'function' && chess.isStalemate()) {
    return 'stalemate';
  }

  if (typeof chess.isInsufficientMaterial === 'function' && chess.isInsufficientMaterial()) {
    return 'insufficient_material';
  }

  if (typeof chess.isThreefoldRepetition === 'function' && chess.isThreefoldRepetition()) {
    return 'repetition';
  }

  return 'draw';
}

async function loadLockedParticipantTable(client, tableId, userId) {
  const result = await client.query(LOCKED_PARTICIPANT_TABLE_QUERY, [tableId, userId]);
  return result.rowCount === 0 ? null : result.rows[0];
}

async function emitGameState(io, tableRow, eventName, extra = {}) {
  const sockets = await io.in(tableRow.table_code).fetchSockets();

  await Promise.all(
    sockets.map((roomSocket) =>
      roomSocket.emit(eventName, {
        table: normalizeTable(tableRow, { includeGame: true, viewerId: roomSocket.data.user.id }),
        ...extra
      })
    )
  );
}

async function removeAbandonedTable(tableId) {
  return withTransaction(async (client) => {
    const tableResult = await client.query(
      `
        SELECT table_code, status, host_user_id, guest_user_id, price, buy_in_deducted_at, move_history
        FROM chess_tables
        WHERE table_code = $1
        FOR UPDATE
      `,
      [tableId]
    );

    if (tableResult.rowCount === 0) {
      return false;
    }

    const table = tableResult.rows[0];
    const hasMoves = Array.isArray(table.move_history) && table.move_history.length > 0;

    if (table.status === 'waiting' && !table.guest_user_id) {
      await client.query(`DELETE FROM chess_tables WHERE table_code = $1`, [tableId]);
      return true;
    }

    if (table.status === 'ready' && !hasMoves) {
      if (table.buy_in_deducted_at) {
        await client.query(`UPDATE users SET coins = coins + $1 WHERE id = $2`, [table.price, table.host_user_id]);

        if (table.guest_user_id) {
          await client.query(`UPDATE users SET coins = coins + $1 WHERE id = $2`, [table.price, table.guest_user_id]);
        }
      }

      await client.query(`DELETE FROM chess_tables WHERE table_code = $1`, [tableId]);
      return true;
    }

    return false;
  });
}

export function createGameGateway(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin(origin, callback) {
        if (!origin || env.clientUrls.includes(origin)) {
          callback(null, true);
          return;
        }

        callback(new Error(`Origin ${origin} is not allowed by CORS`));
      },
      credentials: true
    }
  });

  io.use(socketAuth);

  io.on('connection', (socket) => {
    markUserOnline(socket.data.user.id);

    socket.on('table:join', async ({ tableId }) => {
      const userId = socket.data.user.id;
      const table = await loadParticipantTable(tableId, userId);

      if (!table) {
        socket.emit('game:error', { message: 'Table not found for this player.' });
        return;
      }

      const resolvedTable = await resolveTimedOutTable(tableId);

      socket.join(tableId);
      socket.data.tableId = tableId;

      socket.to(tableId).emit('game:presence', {
        userId,
        state: 'connected'
      });

      const activeTable = resolvedTable || table;
      const normalizedTable = normalizeTable(activeTable, { includeGame: true, viewerId: userId });

      socket.emit('table:state', { table: normalizedTable });

      if (activeTable.status === 'finished') {
        socket.emit('game:ended', {
          table: normalizedTable,
          reason: activeTable.result_type
        });
        await deleteFinishedTable(tableId);
        return;
      }

      if (activeTable.guest_user_id) {
        await emitGameState(io, activeTable, 'game:started');
      }
    });

    socket.on('game:move', async ({ tableId, from, to, promotion = 'q' }) => {
      const userId = socket.data.user.id;
      const moveResult = await withTransaction(async (client) => {
        const table = await loadLockedParticipantTable(client, tableId, userId);

        if (!table) {
          return { errorMessage: 'Table not found for this player.' };
        }

        if (!table.guest_user_id) {
          return { errorMessage: 'The game cannot start until a second player joins.' };
        }

        if (table.status === 'finished') {
          return { errorMessage: 'This game has already finished.' };
        }

        const chess = new Chess(table.current_fen);
        const playerColor = getPlayerColor(table, userId);
        const nowDate = new Date();
        const clockState = getClockState(table, nowDate);

        if (!playerColor || chess.turn() !== playerColor) {
          return { errorMessage: 'It is not your turn.' };
        }

        if (clockState.expiredColor === playerColor) {
          await updateFinishedGameRecord(client, tableId, {
            currentFen: table.current_fen,
            moveHistory: Array.isArray(table.move_history) ? table.move_history : [],
            status: 'finished',
            resultType: 'timeout',
            winnerUserId: playerColor === 'w' ? table.guest_user_id : table.host_user_id,
            resignedByUserId: null,
            startedAt: table.started_at || clockState.nowIso,
            finishedAt: clockState.nowIso,
            lastMoveAt: table.last_move_at || clockState.nowIso,
            whiteTimeLeftMs: clockState.whiteTimeLeftMs,
            blackTimeLeftMs: clockState.blackTimeLeftMs,
            turnStartedAt: null
          });

          return {
            emitEnd: true,
            reason: 'timeout',
            errorMessage: 'The active player ran out of time.'
          };
        }

        const move = chess.move({ from, to, promotion });

        if (!move) {
          return { errorMessage: 'Invalid move.' };
        }

        const now = clockState.nowIso;
        const moveHistory = [
          ...(Array.isArray(table.move_history) ? table.move_history : []),
          {
            from: move.from,
            to: move.to,
            san: move.san,
            piece: move.piece,
            color: move.color,
            promotion: move.promotion || null,
            fen: chess.fen(),
            at: now
          }
        ];

        let status = 'in_progress';
        let resultType = null;
        let winnerUserId = null;
        let finishedAt = null;

        if (chess.isCheckmate()) {
          status = 'finished';
          resultType = 'checkmate';
          winnerUserId = userId;
          finishedAt = now;
        } else if (chess.isDraw()) {
          status = 'finished';
          resultType = getDrawResultType(chess);
          finishedAt = now;
        }

        if (status === 'finished') {
          await updateFinishedGameRecord(client, tableId, {
            currentFen: chess.fen(),
            moveHistory,
            status,
            resultType,
            winnerUserId,
            resignedByUserId: null,
            startedAt: table.started_at || now,
            finishedAt,
            lastMoveAt: now,
            whiteTimeLeftMs: clockState.whiteTimeLeftMs,
            blackTimeLeftMs: clockState.blackTimeLeftMs,
            turnStartedAt: null
          });
        } else {
          await persistGameStateWithClient(client, tableId, {
            currentFen: chess.fen(),
            moveHistory,
            status,
            resultType,
            winnerUserId,
            resignedByUserId: null,
            startedAt: table.started_at || now,
            finishedAt,
            lastMoveAt: now,
            whiteTimeLeftMs: clockState.whiteTimeLeftMs,
            blackTimeLeftMs: clockState.blackTimeLeftMs,
            turnStartedAt: now
          });
        }

        return {
          move,
          emitEnd: status === 'finished',
          reason: resultType,
          errorMessage: null
        };
      });

      if (moveResult.errorMessage && !moveResult.emitEnd) {
        socket.emit('game:error', { message: moveResult.errorMessage });
        return;
      }

      const updatedTable = await getTableRowById(tableId).then((result) => result.rows[0] || null);

      if (!updatedTable) {
        socket.emit('game:error', { message: 'Table not found for this player.' });
        return;
      }

      if (moveResult.move) {
        await emitGameState(io, updatedTable, 'game:move', { move: moveResult.move });
      }

      if (moveResult.emitEnd) {
        await emitGameState(io, updatedTable, 'game:ended', {
          reason: moveResult.reason
        });
        await deleteFinishedTable(tableId);
      }

      if (moveResult.errorMessage) {
        socket.emit('game:error', { message: moveResult.errorMessage });
      }
    });

    socket.on('game:resign', async ({ tableId }) => {
      const userId = socket.data.user.id;
      const table = await loadParticipantTable(tableId, userId);

      if (!table) {
        socket.emit('game:error', { message: 'Table not found for this player.' });
        return;
      }

      if (table.status === 'finished') {
        socket.emit('game:error', { message: 'This game has already finished.' });
        return;
      }

      const winnerUserId = table.host_user_id === userId ? table.guest_user_id : table.host_user_id;
      const now = new Date().toISOString();
      const updatedTable = await settleFinishedGame(tableId, {
        currentFen: table.current_fen,
        moveHistory: Array.isArray(table.move_history) ? table.move_history : [],
        status: 'finished',
        resultType: 'resign',
        winnerUserId,
        resignedByUserId: userId,
        startedAt: table.started_at || now,
        finishedAt: now,
        lastMoveAt: table.last_move_at,
        whiteTimeLeftMs: table.white_time_left_ms,
        blackTimeLeftMs: table.black_time_left_ms,
        turnStartedAt: null
      });

      await emitGameState(io, updatedTable, 'game:resigned', {
        resignedByUserId: userId
      });
      await emitGameState(io, updatedTable, 'game:ended', {
        reason: 'resign'
      });
      await deleteFinishedTable(tableId);
    });

    socket.on('disconnect', () => {
      markUserOffline(socket.data.user.id);

      const tableId = socket.data.tableId;

       if (tableId) {
        socket.to(tableId).emit('game:presence', {
          userId: socket.data.user.id,
          state: 'disconnected'
        });
      }

      if (!tableId) {
        return;
      }

      const room = io.sockets.adapter.rooms.get(tableId);

      if (room && room.size > 0) {
        return;
      }

      removeAbandonedTable(tableId).catch(() => {});
    });
  });

  return io;
}