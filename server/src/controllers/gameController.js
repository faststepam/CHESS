import { query } from '../config/db.js';

export async function getGameHistory(req, res, next) {
  const limit = Math.min(Number(req.query.limit) || 20, 100);
  const offset = Math.max(Number(req.query.offset) || 0, 0);

  try {
    const result = await query(
      `
        SELECT
          t.table_code,
          t.price,
          t.status,
          t.result_type,
          t.host_color,
          t.host_user_id,
          host.username AS host_username,
          t.guest_user_id,
          guest.username AS guest_username,
          t.winner_user_id,
          winner.username AS winner_username,
          t.current_fen,
          t.move_history,
          t.started_at,
          t.finished_at,
          t.created_at
        FROM chess_tables t
        JOIN users host ON host.id = t.host_user_id
        LEFT JOIN users guest ON guest.id = t.guest_user_id
        LEFT JOIN users winner ON winner.id = t.winner_user_id
        WHERE t.status = 'finished'
          AND (t.host_user_id = $1 OR t.guest_user_id = $1)
        ORDER BY COALESCE(t.finished_at, t.created_at) DESC
        LIMIT $2 OFFSET $3
      `,
      [req.user.id, limit, offset]
    );

    return res.status(200).json({
      games: result.rows.map((row) => {
        const yourColor = row.host_user_id === req.user.id ? row.host_color : row.host_color === 'w' ? 'b' : 'w';
        const opponent = row.host_user_id === req.user.id
          ? (row.guest_user_id ? { id: row.guest_user_id, username: row.guest_username } : null)
          : { id: row.host_user_id, username: row.host_username };

        let outcome = 'draw';

        if (row.result_type !== 'draw') {
          outcome = row.winner_user_id === req.user.id ? 'win' : 'loss';
        }

        return {
          id: row.table_code,
          price: row.price,
          status: row.status,
          resultType: row.result_type,
          outcome,
          yourColor,
          opponent,
          winner: row.winner_user_id
            ? { id: row.winner_user_id, username: row.winner_username }
            : null,
          moveCount: Array.isArray(row.move_history) ? row.move_history.length : 0,
          finalFen: row.current_fen,
          startedAt: row.started_at,
          finishedAt: row.finished_at,
          createdAt: row.created_at
        };
      })
    });
  } catch (error) {
    return next(error);
  }
}