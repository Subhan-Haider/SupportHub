import { Router } from 'express';
import {
  createTicketHandler,
  requestVerificationHandler,
  verifyCodeHandler,
  getTicketForCustomerHandler,
  addCustomerReplyHandler,
  listTicketsAdminHandler,
  getTicketByIdAdminHandler,
  updateTicketAdminHandler,
  addAdminReplyHandler,
  addInternalNoteHandler,
  bulkActionAdminHandler,
  deleteTicketAdminHandler,
  exportTicketsCsvHandler,
} from './tickets.controller';
import { upload } from '../attachments/storage.service';
import { authenticateAdmin, requireRole } from '../../middleware/auth';
import { ticketSubmissionLimiter, checkHoneypot, verificationLimiter } from '../../middleware/rateLimiter';

const router = Router();

// Public Endpoints
router.post(
  '/',
  ticketSubmissionLimiter,
  upload.array('attachments', 5),
  checkHoneypot,
  createTicketHandler
);

router.post('/:reference/verify-request', verificationLimiter, requestVerificationHandler);
router.post('/:reference/verify-code', verificationLimiter, verifyCodeHandler);
router.get('/:reference/public', getTicketForCustomerHandler);
router.post('/:reference/messages', upload.array('attachments', 5), addCustomerReplyHandler);

// Admin Endpoints
router.get('/admin/list', authenticateAdmin, listTicketsAdminHandler);
router.get('/admin/export/csv', authenticateAdmin, exportTicketsCsvHandler);
router.get('/admin/:id', authenticateAdmin, getTicketByIdAdminHandler);
router.patch('/admin/:id', authenticateAdmin, requireRole(['super_admin', 'admin', 'support_agent']), updateTicketAdminHandler);
router.post('/admin/:id/replies', authenticateAdmin, requireRole(['super_admin', 'admin', 'support_agent']), upload.array('attachments', 5), addAdminReplyHandler);
router.post('/admin/:id/notes', authenticateAdmin, requireRole(['super_admin', 'admin', 'support_agent']), upload.array('attachments', 5), addInternalNoteHandler);
router.post('/admin/bulk', authenticateAdmin, requireRole(['super_admin', 'admin', 'support_agent']), bulkActionAdminHandler);
router.delete('/admin/:id', authenticateAdmin, requireRole(['super_admin', 'admin']), deleteTicketAdminHandler);

export default router;

