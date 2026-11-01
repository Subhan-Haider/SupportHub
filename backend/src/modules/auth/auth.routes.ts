import { Router } from 'express';
import { loginHandler, exchangeHandler, forgotPasswordHandler, getMeHandler, updateProfileHandler, logoutHandler } from './auth.controller';
import { authenticateAdmin } from '../../middleware/auth';
import { adminLoginLimiter } from '../../middleware/rateLimiter';

const router = Router();

router.post('/login', adminLoginLimiter, loginHandler);
router.post('/exchange', exchangeHandler);
router.post('/forgot-password', forgotPasswordHandler);
router.post('/logout', logoutHandler);
router.get('/me', authenticateAdmin, getMeHandler);
router.patch('/profile', authenticateAdmin, updateProfileHandler);
router.put('/profile', authenticateAdmin, updateProfileHandler);

export default router;

