import bcrypt from 'bcryptjs';
import { query } from '../config/db.js';
import { generateToken } from '../utils/generateToken.js';
import { normalizeUser } from '../utils/normalizeUser.js';

function buildDuplicateUserResponse(rows, normalizedEmail, username) {
  const errors = [];

  if (rows.some((row) => row.email === normalizedEmail)) {
    errors.push({ field: 'email', message: 'A user with this email already exists.' });
  }

  if (rows.some((row) => row.username === username)) {
    errors.push({ field: 'username', message: 'A user with this username already exists.' });
  }

  const message =
    errors.length === 2
      ? 'A user with this email and username already exists.'
      : errors[0]?.message || 'A user with this email or username already exists.';

  return { message, errors };
}

function mapUniqueConstraintError(error) {
  if (error?.code !== '23505') {
    return null;
  }

  const constraint = error.constraint || '';

  if (constraint.includes('email')) {
    return {
      message: 'A user with this email already exists.',
      errors: [{ field: 'email', message: 'A user with this email already exists.' }]
    };
  }

  if (constraint.includes('username')) {
    return {
      message: 'A user with this username already exists.',
      errors: [{ field: 'username', message: 'A user with this username already exists.' }]
    };
  }

  return {
    message: 'A user with this email or username already exists.',
    errors: [
      { field: 'email', message: 'A user with this email may already exist.' },
      { field: 'username', message: 'A user with this username may already exist.' }
    ]
  };
}

export async function getProfile(req, res, next) {
  try {
    const userResult = await query(
      `
        SELECT id, username, email, coins, level, points, rating, created_at, updated_at
        FROM users
        WHERE id = $1
      `,
      [req.user.id]
    );

    const statsResult = await query(
      `
        SELECT
          COUNT(*)::int AS total_games,
          COUNT(*) FILTER (WHERE winner_user_id = $1)::int AS wins,
          COUNT(*) FILTER (WHERE result_type = 'draw')::int AS draws,
          COUNT(*) FILTER (WHERE result_type <> 'draw' AND winner_user_id IS NOT NULL AND winner_user_id <> $1)::int AS losses,
          COALESCE(AVG(jsonb_array_length(move_history)), 0)::float AS average_moves,
          COALESCE(SUM(CASE WHEN winner_user_id = $1 THEN price * 2 WHEN result_type = 'draw' THEN price ELSE 0 END), 0)::int AS coins_earned
        FROM chess_tables
        WHERE status = 'finished'
          AND (host_user_id = $1 OR guest_user_id = $1)
      `,
      [req.user.id]
    );

    const stats = statsResult.rows[0];
    const totalGames = stats.total_games || 0;

    return res.status(200).json({
      profile: {
        user: normalizeUser(userResult.rows[0]),
        stats: {
          totalGames,
          wins: stats.wins || 0,
          losses: stats.losses || 0,
          draws: stats.draws || 0,
          averageMoves: Number(stats.average_moves || 0).toFixed(1),
          coinsEarned: stats.coins_earned || 0,
          winRate: totalGames > 0 ? Math.round(((stats.wins || 0) / totalGames) * 100) : 0
        }
      }
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateProfile(req, res, next) {
  const username = req.body.username.trim();
  const normalizedEmail = req.body.email.toLowerCase().trim();
  const password = req.body.password?.trim();

  try {
    const existing = await query(
      `
        SELECT email, username
        FROM users
        WHERE id <> $1 AND (email = $2 OR username = $3)
      `,
      [req.user.id, normalizedEmail, username]
    );

    if (existing.rowCount > 0) {
      const duplicate = buildDuplicateUserResponse(existing.rows, normalizedEmail, username);

      return res.status(409).json({
        message: duplicate.message,
        errors: duplicate.errors
      });
    }

    const passwordHash = password ? await bcrypt.hash(password, 10) : null;
    const result = await query(
      `
        UPDATE users
        SET
          username = $1,
          email = $2,
          password_hash = COALESCE($3, password_hash),
          updated_at = NOW()
        WHERE id = $4
        RETURNING id, username, email, coins, level, points, rating, created_at, updated_at
      `,
      [username, normalizedEmail, passwordHash, req.user.id]
    );

    const user = normalizeUser(result.rows[0]);
    const token = generateToken(user);

    return res.status(200).json({
      message: 'Profile updated successfully.',
      user,
      token
    });
  } catch (error) {
    const duplicate = mapUniqueConstraintError(error);

    if (duplicate) {
      return res.status(409).json(duplicate);
    }

    return next(error);
  }
}