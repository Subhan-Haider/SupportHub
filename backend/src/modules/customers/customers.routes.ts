import { Router } from 'express';
import {
  listCustomersHandler,
  getCustomerByIdHandler,
  updateCustomerHandler,
  exportCustomersCsvHandler,
} from './customers.controller';
import { authenticateAdmin } from '../../middleware/auth';

const router = Router();

router.get('/', authenticateAdmin, listCustomersHandler);
router.get('/export/csv', authenticateAdmin, exportCustomersCsvHandler);
router.get('/:id', authenticateAdmin, getCustomerByIdHandler);
router.patch('/:id', authenticateAdmin, updateCustomerHandler);

export default router;

