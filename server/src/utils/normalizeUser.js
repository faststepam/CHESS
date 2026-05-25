import { getProgressionStats } from './progression.js';

export function normalizeUser(row) {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    coins: row.coins,
    level: row.level,
    points: row.points,
    rating: row.rating,
    progression: getProgressionStats(row.points, row.level),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}