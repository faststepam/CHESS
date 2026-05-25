import { Router } from 'express';
import { body } from 'express-validator';
import {
  createTable,
  getTableDetails,
  joinTable,
  listTables
} from '../controllers/tableController.js';
import { authMiddleware } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get('/', authMiddleware, listTables);
router.get('/:tableId', authMiddleware, getTableDetails);

router.post(
  '/create',
  authMiddleware,
  body('price')
    .isInt({ min: 50 })
    .withMessage('Price must be at least 50 coins.'),
  body('visibility')
    .isIn(['public', 'password'])
    .withMessage('Visibility must be public or password.'),
  body('hostColor')
    .optional()
    .isIn(['w', 'b'])
    .withMessage('Host color must be white or black.'),
  body('password').custom((value, { req }) => {
    if (req.body.visibility === 'password' && (!value || value.trim().length < 4)) {
      throw new Error('Password-protected tables require a password with at least 4 characters.');
    }

    return true;
  }),
  validate,
  createTable
);

router.post(
  '/join',
  authMiddleware,
  body('tableId')
    .trim()
    .matches(/^\d{6}$/)
    .withMessage('Table ID must be a 6-digit code.'),
  body('password').optional().isString(),
  validate,
  joinTable
);

export default router;