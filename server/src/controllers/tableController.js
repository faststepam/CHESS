import bcrypt from 'bcryptjs';
import { randomInt, randomUUID } from 'crypto';
import { query, withTransaction } from '../config/db.js';
import {
  findActiveTableForUser,
  getTableRowById,
  getTableRowForParticipant,
  listTableRows
} from '../services/tableService.js';
import { DEFAULT_TIME_CONTROL_MS, resolveTimedOutTable } from '../services/gameClockService.js';
import { normalizeTable } from '../utils/normalizeTable.js';

function createHttpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function generateTableCode() {
  return String(randomInt(0, 1000000)).padStart(6, '0');
}

async function acquireUserTableLock(client, userId) {
  await client.query(`SELECT pg_advisory_xact_lock($1)`, [Number(userId)]);
}

export async function listTables(req, res, next) {
  try {
    const result = await listTableRows(req.query);

    return res.status(200).json({
      tables: result.rows.map((row) => normalizeTable(row))
    });
  } catch (error) {
    return next(error);
  }
}

export async function getTableDetails(req, res, next) {
  try {
    const result = await getTableRowForParticipant(req.params.tableId, req.user.id);

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Table not found for this player.' });
    }

    const resolvedTable = await resolveTimedOutTable(req.params.tableId);

    return res.status(200).json({
      table: normalizeTable(resolvedTable || result.rows[0], { includeGame: true, viewerId: req.user.id })
    });
  } catch (error) {
    return next(error);
  }
}

export async function createTable(req, res, next) {
  const { price, visibility, password, hostColor } = req.body;

  try {
    const passwordHash = visibility === 'password' ? await bcrypt.hash(password, 10) : null;
    let result = null;

    await withTransaction(async (client) => {
      await acquireUserTableLock(client, req.user.id);

      const activeTable = await client.query(
        `
          SELECT table_id
          FROM chess_tables
          WHERE status IN ('waiting', 'ready', 'in_progress')
            AND (host_user_id = $1 OR guest_user_id = $1)
          LIMIT 1
        `,
        [req.user.id]
      );

      if (activeTable.rowCount > 0) {
        throw createHttpError(
          409,
          'Finish or leave your current active table before creating another one.'
        );
      }

      const balanceResult = await client.query(
        `SELECT coins FROM users WHERE id = $1 LIMIT 1 FOR UPDATE`,
        [req.user.id]
      );
      const availableCoins = balanceResult.rows[0]?.coins ?? 0;

      if (availableCoins < Number(price)) {
        throw createHttpError(409, 'You do not have enough coins to create this table.');
      }

      for (let attempt = 0; attempt < 12; attempt += 1) {
        const internalTableId = randomUUID();
        const tableCode = generateTableCode();

        try {
          result = await client.query(
            `
              INSERT INTO chess_tables (table_id, table_code, host_user_id, price, access_type, password_hash, host_color, status)
              VALUES ($1, $2, $3, $4, $5, $6, $7, 'waiting')
              RETURNING
                table_id,
                table_code,
                price,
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
                time_control_ms,
                white_time_left_ms,
                black_time_left_ms,
                turn_started_at,
                started_at,
                finished_at,
                last_move_at,
                created_at,
                updated_at
            `,
            [internalTableId, tableCode, req.user.id, price, visibility, passwordHash, hostColor || 'w']
          );
          break;
        } catch (error) {
          if (error.code !== '23505' || attempt === 11) {
            throw error;
          }
        }
      }
    });

    if (!result) {
      throw new Error('Could not generate a unique table code.');
    }

    const table = {
      ...result.rows[0],
      host_username: req.user.username,
      guest_username: null,
      winner_username: null,
      resigned_by_username: null,
      host_color: hostColor || 'w',
      time_control_ms: DEFAULT_TIME_CONTROL_MS,
      white_time_left_ms: DEFAULT_TIME_CONTROL_MS,
      black_time_left_ms: DEFAULT_TIME_CONTROL_MS,
      turn_started_at: null
    };

    return res.status(201).json({
      table: normalizeTable(table, { includeGame: true, viewerId: req.user.id })
    });
  } catch (error) {
    return next(error);
  }
}

export async function joinTable(req, res, next) {
  const { tableId, password } = req.body;

  try {
    await withTransaction(async (client) => {
      await acquireUserTableLock(client, req.user.id);

      const activeTable = await client.query(
        `
          SELECT table_id
          FROM chess_tables
          WHERE status IN ('waiting', 'ready', 'in_progress')
            AND (host_user_id = $1 OR guest_user_id = $1)
          LIMIT 1
        `,
        [req.user.id]
      );

      if (activeTable.rowCount > 0) {
        throw createHttpError(
          409,
          'Finish or leave your current active table before joining another one.'
        );
      }

      const lockedTableResult = await client.query(
        `
          SELECT table_code, price, access_type, status, host_user_id, guest_user_id, password_hash
          FROM chess_tables
          WHERE table_code = $1
          FOR UPDATE
        `,
        [tableId]
      );

      if (lockedTableResult.rowCount === 0) {
        throw createHttpError(404, 'Table not found.');
      }

      const table = lockedTableResult.rows[0];

      if (table.host_user_id === req.user.id) {
        throw createHttpError(400, 'You cannot join your own table.');
      }

      if (table.status !== 'waiting' || table.guest_user_id) {
        throw createHttpError(409, 'This table is no longer available.');
      }

      if (table.access_type === 'password') {
        const isPasswordValid = password ? await bcrypt.compare(password, table.password_hash) : false;

        if (!isPasswordValid) {
          throw createHttpError(401, 'Invalid table password.');
        }
      }

      const balancesResult = await client.query(
        `
          SELECT id, coins
          FROM users
          WHERE id = ANY($1::int[])
          ORDER BY id
          FOR UPDATE
        `,
        [[table.host_user_id, req.user.id]]
      );

      const balances = new Map(balancesResult.rows.map((row) => [row.id, row.coins]));
      const hostCoins = balances.get(table.host_user_id) ?? 0;
      const guestCoins = balances.get(req.user.id) ?? 0;

      if (hostCoins < table.price) {
        throw createHttpError(409, 'The host no longer has enough coins for this table.');
      }

      if (guestCoins < table.price) {
        throw createHttpError(409, 'You do not have enough coins to join this table.');
      }

      const hostDebit = await client.query(
        `UPDATE users SET coins = coins - $1 WHERE id = $2 AND coins >= $1 RETURNING id`,
        [table.price, table.host_user_id]
      );

      if (hostDebit.rowCount === 0) {
        throw createHttpError(409, 'The host no longer has enough coins for this table.');
      }

      const guestDebit = await client.query(
        `UPDATE users SET coins = coins - $1 WHERE id = $2 AND coins >= $1 RETURNING id`,
        [table.price, req.user.id]
      );

      if (guestDebit.rowCount === 0) {
        throw createHttpError(409, 'You do not have enough coins to join this table.');
      }

      await client.query(
        `
          UPDATE chess_tables
          SET guest_user_id = $1,
              status = 'ready',
              prize_pool = $2,
              buy_in_deducted_at = NOW(),
              white_time_left_ms = COALESCE(white_time_left_ms, time_control_ms, $4),
              black_time_left_ms = COALESCE(black_time_left_ms, time_control_ms, $4),
              turn_started_at = NOW(),
              started_at = COALESCE(started_at, NOW()),
              payout_processed_at = NULL
          WHERE table_code = $3
        `,
        [req.user.id, table.price * 2, tableId, DEFAULT_TIME_CONTROL_MS]
      );
    });

    const updatedTableResult = await getTableRowById(tableId);
    const updatedTable = updatedTableResult.rows[0];

    return res.status(200).json({
      table: normalizeTable(updatedTable, { includeGame: true, viewerId: req.user.id })
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ message: error.message });
    }

    return next(error);
  }
}