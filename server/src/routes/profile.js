import { Router } from 'express';
import { body } from 'express-validator';
import { getProfile, updateProfile } from '../controllers/profileController.js';
import { authMiddleware } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const updateProfileValidation = [
	body('username')
		.trim()
		.isLength({ min: 3, max: 30 })
		.withMessage('Username must be between 3 and 30 characters.'),
	body('email')
		.trim()
		.isEmail()
		.withMessage('A valid email address is required.'),
	body('password')
		.optional({ checkFalsy: true })
		.isLength({ min: 6 })
		.withMessage('Password must be at least 6 characters long.')
];

router.get('/', authMiddleware, getProfile);
router.patch('/', authMiddleware, updateProfileValidation, validate, updateProfile);

export default router;