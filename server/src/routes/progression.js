import { Router } from 'express';
import { body } from 'express-validator';
import { recordGameResult } from '../controllers/progressionController.js';
import { authMiddleware } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.post(
  '/result',
  authMiddleware,
  body('result')
    .isIn(['win', 'loss'])
    .withMessage('Result must be either win or loss.'),
  validate,
  recordGameResult
);

export default router;