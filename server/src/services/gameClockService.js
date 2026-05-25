import { Chess } from 'chess.js';
import { query, withTransaction } from '../config/db.js';
import { getTableRowById } from './tableService.js';

export const DEFAULT_TIME_CONTROL_MS = 10 * 60 * 1000;

function getStoredTime(tableRow, color) {
  const column = color === 'w' ? tableRow.white_time_left_ms : tableRow.black_time_left_ms;
  return Number.isFinite(column) ? column : tableRow.time_control_ms || DEFAULT_TIME_CONTROL_MS;
}

export function getClockState(tableRow, now = new Date()) {
  const timeControlMs = tableRow.time_control_ms || DEFAULT_TIME_CONTROL_MS;
  const whiteTimeLeftMs = getStoredTime(tableRow, 'w');
  const blackTimeLeftMs = getStoredTime(tableRow, 'b');

  if (!tableRow.guest_user_id || tableRow.status === 'finished') {
    return {
      activeColor: new Chess(tableRow.current_fen).turn(),
      timeControlMs,
      whiteTimeLeftMs,
      blackTimeLeftMs,
      expiredColor: null,
      nowIso: now.toISOString()
    };
  }

  const activeColor = new Chess(tableRow.current_fen).turn();

  if (!tableRow.turn_started_at) {
    return {
      activeColor,
      timeControlMs,
      whiteTimeLeftMs,
      blackTimeLeftMs,
      expiredColor: null,
      nowIso: now.toISOString()
    };
  }

  const elapsedMs = Math.max(0, now.getTime() - new Date(tableRow.turn_started_at).getTime());
  const adjustedWhiteTimeMs = activeColor === 'w' ? Math.max(0, whiteTimeLeftMs - elapsedMs) : whiteTimeLeftMs;
  const adjustedBlackTimeMs = activeColor === 'b' ? Math.max(0, blackTimeLeftMs - elapsedMs) : blackTimeLeftMs;
  const expiredColor =
    activeColor === 'w'
      ? adjustedWhiteTimeMs === 0 ? 'w' : null
      : adjustedBlackTimeMs === 0 ? 'b' : null;

  return {
    activeColor,
    timeControlMs,
    whiteTimeLeftMs: adjustedWhiteTimeMs,
    blackTimeLeftMs: adjustedBlackTimeMs,
    expiredColor,
    nowIso: now.toISOString()
  };
}

export async function updateFinishedGameRecord(client, tableId, payload) {
  const tableResult = await client.query(
    `
      SELECT table_id, host_user_id, guest_user_id, price, prize_pool, payout_processed_at, buy_in_deducted_at, table_code
      FROM chess_tables
      WHERE table_code = $1
      FOR UPDATE
    `,
    [tableId]
  );

  if (tableResult.rowCount === 0) {
    throw new Error('Table not found.');
  }

  const table = tableResult.rows[0];

  if (!table.payout_processed_at) {
    if (payload.resultType === 'draw' && table.buy_in_deducted_at) {
      await client.query(`UPDATE users SET coins = coins + $1 WHERE id = $2`, [table.price, table.host_user_id]);

      if (table.guest_user_id) {
        await client.query(`UPDATE users SET coins = coins + $1 WHERE id = $2`, [table.price, table.guest_user_id]);
      }
    } else if (payload.winnerUserId && table.prize_pool > 0) {
      await client.query(`UPDATE users SET coins = coins + $1 WHERE id = $2`, [table.prize_pool, payload.winnerUserId]);
    }
  }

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
          turn_started_at = $12,
          payout_processed_at = COALESCE(payout_processed_at, NOW()),
          prize_pool = CASE WHEN payout_processed_at IS NULL THEN 0 ELSE prize_pool END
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

export async function settleFinishedGame(tableId, payload) {
  await withTransaction(async (client) => {
    await updateFinishedGameRecord(client, tableId, payload);
  });

  const refreshed = await getTableRowById(tableId);
  return refreshed.rows[0];
}

export async function deleteFinishedTable(tableId) {
  await query(
    `
      DELETE FROM chess_tables
      WHERE table_code = $1
        AND status = 'finished'
    `,
    [tableId]
  );
}

export async function resolveTimedOutTable(tableId) {
  const tableResult = await getTableRowById(tableId);

  if (tableResult.rowCount === 0) {
    return null;
  }

  const table = tableResult.rows[0];

  if (!table.guest_user_id || table.status === 'finished') {
    return table;
  }

  const clockState = getClockState(table);

  if (!clockState.expiredColor) {
    return table;
  }

  const winnerUserId = clockState.expiredColor === 'w' ? table.guest_user_id : table.host_user_id;
  const nowIso = clockState.nowIso;

  return settleFinishedGame(tableId, {
    currentFen: table.current_fen,
    moveHistory: Array.isArray(table.move_history) ? table.move_history : [],
    status: 'finished',
    resultType: 'timeout',
    winnerUserId,
    resignedByUserId: null,
    startedAt: table.started_at || nowIso,
    finishedAt: nowIso,
    lastMoveAt: table.last_move_at || nowIso,
    whiteTimeLeftMs: clockState.whiteTimeLeftMs,
    blackTimeLeftMs: clockState.blackTimeLeftMs,
    turnStartedAt: null
  });
}