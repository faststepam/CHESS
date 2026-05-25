import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { query } from '../config/db.js';

export async function authMiddleware(req, res, next) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authentication required.' });
  }

  const token = header.slice(7);

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    const result = await query(
      `
        SELECT id, username, email, coins, level, points, rating, created_at, updated_at
        FROM users
        WHERE id = $1
      `,
      [payload.sub]
    );

    if (result.rowCount === 0) {
      return res.status(401).json({ message: 'User no longer exists.' });
    }

    req.user = result.rows[0];
    return next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token.' });
  }
}