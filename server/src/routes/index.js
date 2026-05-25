import { Router } from 'express';
import authRoutes from './auth.js';
import gameRoutes from './game.js';
import leaderboardRoutes from './leaderboard.js';
import profileRoutes from './profile.js';
import progressionRoutes from './progression.js';
import tableRoutes from './tables.js';
import userRoutes from './user.js';

const router = Router();

router.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

router.use('/auth', authRoutes);
router.use('/game', gameRoutes);
router.use('/leaderboard', leaderboardRoutes);
router.use('/profile', profileRoutes);
router.use('/progression', progressionRoutes);
router.use('/tables', tableRoutes);
router.use('/user', userRoutes);

export default router;