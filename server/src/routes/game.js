import { Router } from 'express';
import { getGameHistory } from '../controllers/gameController.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

router.get('/history', authMiddleware, getGameHistory);

export default router;