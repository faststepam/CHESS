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
      : errors[0]?.message || 'A user with that email or username already exists.';

  return { message, errors };
}

function mapUniqueConstraintError(error, normalizedEmail, username) {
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

export async function register(req, res, next) {
  const { username, email, password } = req.body;
  const normalizedEmail = email.toLowerCase();

  try {
    const existing = await query(
      `SELECT email, username FROM users WHERE email = $1 OR username = $2`,
      [normalizedEmail, username]
    );

    if (existing.rowCount > 0) {
      const duplicate = buildDuplicateUserResponse(existing.rows, normalizedEmail, username);

      return res.status(409).json({
        message: duplicate.message,
        errors: duplicate.errors
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = await query(
      `
        INSERT INTO users (username, email, password_hash, coins, level, points, rating)
        VALUES ($1, $2, $3, 200, 1, 0, 1200)
        RETURNING id, username, email, coins, level, points, rating, created_at, updated_at
      `,
      [username, normalizedEmail, passwordHash]
    );

    const user = normalizeUser(result.rows[0]);
    const token = generateToken(user);

    return res.status(201).json({ user, token });
  } catch (error) {
    const duplicate = mapUniqueConstraintError(error, normalizedEmail, username);

    if (duplicate) {
      return res.status(409).json(duplicate);
    }

    return next(error);
  }
}

export async function login(req, res, next) {
  const { email, password } = req.body;

  try {
    const result = await query(
      `
        SELECT id, username, email, password_hash, coins, level, points, rating, created_at, updated_at
        FROM users
        WHERE email = $1
      `,
      [email.toLowerCase()]
    );

    if (result.rowCount === 0) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const userRow = result.rows[0];
    const isPasswordValid = await bcrypt.compare(password, userRow.password_hash);

    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const user = normalizeUser(userRow);
    const token = generateToken(user);

    return res.status(200).json({ user, token });
  } catch (error) {
    return next(error);
  }
}

export async function me(req, res) {
  return res.status(200).json({ user: normalizeUser(req.user) });
}