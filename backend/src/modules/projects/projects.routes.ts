import { Router } from 'express';
import {
  getPublicProjectsHandler,
  listProjectsAdminHandler,
  createProjectAdminHandler,
  updateProjectAdminHandler,
  rotateProjectKeysHandler,
  deleteProjectAdminHandler,
} from './projects.controller';
import { authenticateAdmin, requireRole } from '../../middleware/auth';

const router = Router();

// Public
router.get('/public', getPublicProjectsHandler);

// Admin
router.get('/admin', authenticateAdmin, listProjectsAdminHandler);
router.post('/admin', authenticateAdmin, requireRole(['super_admin', 'admin']), createProjectAdminHandler);
router.patch('/admin/:id', authenticateAdmin, requireRole(['super_admin', 'admin']), updateProjectAdminHandler);
router.post('/admin/:id/rotate-keys', authenticateAdmin, requireRole(['super_admin', 'admin']), rotateProjectKeysHandler);
router.delete('/admin/:id', authenticateAdmin, requireRole(['super_admin', 'admin']), deleteProjectAdminHandler);

export default router;

