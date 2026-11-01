import { Router } from 'express';
import { loginHandler, exchangeHandler, forgotPasswordHandler, getMeHandler, logoutHandler } from './auth.controller';
import { authenticateAdmin } from '../../middleware/auth';
import { adminLoginLimiter } from '../../middleware/rateLimiter';

const router = Router();

router.post('/login', adminLoginLimiter, loginHandler);
router.post('/exchange', exchangeHandler);
router.post('/forgot-password', forgotPasswordHandler);
router.post('/logout', logoutHandler);
router.get('/me', authenticateAdmin, getMeHandler);

export default router;

