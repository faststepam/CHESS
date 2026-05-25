import { query } from '../config/db.js';
import { normalizeUser } from '../utils/normalizeUser.js';
import { applyProgression } from '../utils/progression.js';

export async function recordGameResult(req, res, next) {
  try {
    const resultType = req.body.result;
    const progression = applyProgression(req.user.points, req.user.level, resultType);

    const updateResult = await query(
      `
        UPDATE users
        SET points = $1, level = $2, coins = coins + $3
        WHERE id = $4
        RETURNING id, username, email, coins, level, points, rating, created_at, updated_at
      `,
      [progression.points, progression.level, progression.rewardedCoins, req.user.id]
    );

    const user = normalizeUser(updateResult.rows[0]);

    return res.status(200).json({
      user,
      summary: {
        result: resultType,
        pointsEarned: progression.pointsEarned,
        levelsGained: progression.levelsGained,
        rewardedCoins: progression.rewardedCoins
      }
    });
  } catch (error) {
    return next(error);
  }
}