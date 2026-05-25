import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { query } from '../config/db.js';

export async function socketAuth(socket, next) {
  const bearerHeader = socket.handshake.headers.authorization;
  const token = socket.handshake.auth?.token || (bearerHeader?.startsWith('Bearer ') ? bearerHeader.slice(7) : null);

  if (!token) {
    return next(new Error('Authentication required.'));
  }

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
      return next(new Error('User no longer exists.'));
    }

    socket.data.user = result.rows[0];
    return next();
  } catch {
    return next(new Error('Invalid or expired token.'));
  }
}