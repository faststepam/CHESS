import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export function generateToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      username: user.username
    },
    env.jwtSecret,
    { expiresIn: '7d' }
  );
}