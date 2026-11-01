import { Router } from 'express';
import {
  listTeamMembersHandler,
  addTeamMemberHandler,
  updateTeamMemberHandler,
  deleteTeamMemberHandler,
} from './team.controller';
import { authenticateAdmin, requireRole } from '../../middleware/auth';

const router = Router();

router.get('/', authenticateAdmin, listTeamMembersHandler);
router.post('/', authenticateAdmin, requireRole(['super_admin']), addTeamMemberHandler);
router.patch('/:id', authenticateAdmin, requireRole(['super_admin']), updateTeamMemberHandler);
router.delete('/:id', authenticateAdmin, requireRole(['super_admin']), deleteTeamMemberHandler);

export default router;

