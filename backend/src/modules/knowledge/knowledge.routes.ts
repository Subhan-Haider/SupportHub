import { Router } from 'express';
import {
  getPublicKnowledgeCategoriesHandler,
  getPublicArticleBySlugHandler,
  voteArticleHelpfulHandler,
  listArticlesAdminHandler,
  createArticleAdminHandler,
  updateArticleAdminHandler,
  deleteArticleAdminHandler,
} from './knowledge.controller';
import { authenticateAdmin, requireRole } from '../../middleware/auth';

const router = Router();

// Public
router.get('/public/categories', getPublicKnowledgeCategoriesHandler);
router.get('/public/articles/:slug', getPublicArticleBySlugHandler);
router.post('/public/articles/:id/vote', voteArticleHelpfulHandler);

// Admin
router.get('/admin/articles', authenticateAdmin, listArticlesAdminHandler);
router.post('/admin/articles', authenticateAdmin, requireRole(['super_admin', 'admin']), createArticleAdminHandler);
router.patch('/admin/articles/:id', authenticateAdmin, requireRole(['super_admin', 'admin']), updateArticleAdminHandler);
router.delete('/admin/articles/:id', authenticateAdmin, requireRole(['super_admin', 'admin']), deleteArticleAdminHandler);

export default router;
