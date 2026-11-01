import { Router } from 'express';
import { getSettingsHandler, updateSettingsHandler } from './settings.controller';
import { authenticateAdmin, requireRole } from '../../middleware/auth';

const router = Router();

router.get('/', authenticateAdmin, getSettingsHandler);
router.put('/', authenticateAdmin, requireRole(['super_admin']), updateSettingsHandler);

export default router;

