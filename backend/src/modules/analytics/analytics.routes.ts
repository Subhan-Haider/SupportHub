import { Router } from 'express';
import { getAnalyticsOverviewHandler } from './analytics.controller';
import { authenticateAdmin } from '../../middleware/auth';

const router = Router();

router.get('/overview', authenticateAdmin, getAnalyticsOverviewHandler);

export default router;

