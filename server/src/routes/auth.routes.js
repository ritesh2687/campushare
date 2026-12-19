import { Router } from 'express';
import {
  getAuthProviders,
  getMe,
  googleAuthCallback,
  googleAuthStart,
  login,
  logout,
  register,
} from '../controllers/auth.controller.js';
import { verifyToken } from '../middlewares/auth.middleware.js';
import { authLimiter, oauthLimiter } from '../middlewares/rateLimit.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { loginSchema, registerSchema } from '../validators/auth.validator.js';

const router = Router();

router.get('/providers', getAuthProviders);
router.post('/register', authLimiter, validate(registerSchema, 'body'), register);
router.post('/login', authLimiter, validate(loginSchema, 'body'), login);
router.post('/logout', logout);
router.get('/me', verifyToken, getMe);

router.get('/google', oauthLimiter, googleAuthStart);
router.get('/google/callback', oauthLimiter, googleAuthCallback);

export default router;
