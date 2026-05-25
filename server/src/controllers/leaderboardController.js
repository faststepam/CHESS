import { query } from '../config/db.js';
import { isUserOnline } from '../realtime/presence.js';

export async function getLeaderboard(req, res, next) {
  const limit = Math.min(Number(req.query.limit) || 25, 100);

  try {
    const result = await query(
      `
        SELECT
          u.id,
          u.username,
          u.coins,
          u.level,
          u.points,
          u.rating,
          COALESCE(stats.total_games, 0)::int AS total_games,
          COALESCE(stats.wins, 0)::int AS wins
        FROM users u
        LEFT JOIN (
          SELECT
            player_id,
            COUNT(*)::int AS total_games,
            COUNT(*) FILTER (WHERE winner_user_id = player_id)::int AS wins
          FROM (
            SELECT host_user_id AS player_id, winner_user_id
            FROM chess_tables
            WHERE status = 'finished'

            UNION ALL

            SELECT guest_user_id AS player_id, winner_user_id
            FROM chess_tables
            WHERE status = 'finished' AND guest_user_id IS NOT NULL
          ) ranked_games
          GROUP BY player_id
        ) stats ON stats.player_id = u.id
        ORDER BY u.rating DESC, u.points DESC, u.coins DESC, u.id ASC
        LIMIT $1
      `,
      [limit]
    );

    return res.status(200).json({
      leaderboard: result.rows.map((row, index) => ({
        rank: index + 1,
        id: row.id,
        username: row.username,
        coins: row.coins,
        level: row.level,
        points: row.points,
        rating: row.rating,
        totalGames: row.total_games,
        wins: row.wins,
        winRate: row.total_games > 0 ? Math.round((row.wins / row.total_games) * 100) : 0,
        online: isUserOnline(row.id)
      }))
    });
  } catch (error) {
    return next(error);
  }
}