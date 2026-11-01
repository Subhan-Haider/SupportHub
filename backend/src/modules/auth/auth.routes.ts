import { Router } from 'express';
import {
  loginHandler,
  exchangeHandler,
  forgotPasswordHandler,
  getMeHandler,
  getTeamMembersHandler,
  updateProfileHandler,
  uploadAvatarHandler,
  logoutHandler,
} from './auth.controller';
import { authenticateAdmin } from '../../middleware/auth';
import { adminLoginLimiter } from '../../middleware/rateLimiter';
import { upload } from '../attachments/storage.service';

const router = Router();

router.post('/login', adminLoginLimiter, loginHandler);
router.post('/exchange', exchangeHandler);
router.post('/forgot-password', forgotPasswordHandler);
router.post('/logout', logoutHandler);
router.get('/me', authenticateAdmin, getMeHandler);
router.get('/team', authenticateAdmin, getTeamMembersHandler);
router.patch('/profile', authenticateAdmin, updateProfileHandler);
router.put('/profile', authenticateAdmin, updateProfileHandler);
router.post('/avatar', authenticateAdmin, upload.single('avatar'), uploadAvatarHandler);

export default router;

