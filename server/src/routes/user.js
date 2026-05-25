import { Router } from 'express';
import { getProfile } from '../controllers/profileController.js';
import { getOnlineUsers } from '../controllers/userController.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

router.get('/profile', authMiddleware, getProfile);
router.get('/online', authMiddleware, getOnlineUsers);

export default router;