import { query } from '../config/db.js';

const selectTableFields = `
  SELECT
    t.table_id,
    t.table_code,
    t.price,
    t.access_type,
    t.host_color,
    t.status,
    t.host_user_id,
    host.username AS host_username,
    t.guest_user_id,
    guest.username AS guest_username,
    t.current_fen,
    t.move_history,
    t.result_type,
    t.winner_user_id,
    winner.username AS winner_username,
    t.resigned_by_user_id,
    resigner.username AS resigned_by_username,
    t.prize_pool,
    t.buy_in_deducted_at,
    t.payout_processed_at,
    t.time_control_ms,
    t.white_time_left_ms,
    t.black_time_left_ms,
    t.turn_started_at,
    t.started_at,
    t.finished_at,
    t.last_move_at,
    t.created_at,
    t.updated_at,
    t.password_hash
  FROM chess_tables t
  JOIN users host ON host.id = t.host_user_id
  LEFT JOIN users guest ON guest.id = t.guest_user_id
  LEFT JOIN users winner ON winner.id = t.winner_user_id
  LEFT JOIN users resigner ON resigner.id = t.resigned_by_user_id
`;

export async function findActiveTableForUser(userId) {
  return query(
    `
      SELECT 1
      FROM chess_tables
      WHERE status IN ('waiting', 'ready', 'in_progress')
        AND (host_user_id = $1 OR guest_user_id = $1)
      LIMIT 1
    `,
    [userId]
  );
}

export async function getTableRowById(tableId) {
  return query(`${selectTableFields} WHERE t.table_code = $1 LIMIT 1`, [tableId]);
}

export async function getTableRowForParticipant(tableId, userId) {
  return query(
    `${selectTableFields} WHERE t.table_code = $1 AND (t.host_user_id = $2 OR t.guest_user_id = $2) LIMIT 1`,
    [tableId, userId]
  );
}

export async function listTableRows(filters) {
  const { tableId, minPrice, maxPrice, status } = filters;
  const conditions = [];
  const params = [];

  if (!status || status === 'all') {
    conditions.push(`t.status IN ('waiting', 'ready', 'in_progress')`);
  }

  if (tableId) {
    params.push(`%${tableId.trim()}%`);
    conditions.push(`t.table_code ILIKE $${params.length}`);
  }

  if (minPrice) {
    params.push(Number(minPrice));
    conditions.push(`t.price >= $${params.length}`);
  }

  if (maxPrice) {
    params.push(Number(maxPrice));
    conditions.push(`t.price <= $${params.length}`);
  }

  if (status && status !== 'all') {
    params.push(status);
    conditions.push(`t.status = $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  return query(`${selectTableFields} ${whereClause} ORDER BY t.created_at DESC`, params);
}