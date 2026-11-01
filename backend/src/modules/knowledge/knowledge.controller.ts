import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../../database/client';
import { logActivity } from '../../middleware/auditLog';

export async function getPublicKnowledgeCategoriesHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const categories = await prisma.knowledgeCategory.findMany({
      orderBy: { sortOrder: 'asc' },
      include: {
        articles: {
          where: { isPublished: true },
          select: {
            id: true,
            title: true,
            slug: true,
            views: true,
            helpfulCount: true,
            updatedAt: true,
          },
        },
      },
    });

    return res.json({ success: true, categories });
  } catch (err: any) {
    next(err);
  }
}

export async function getPublicArticleBySlugHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { slug } = req.params;

    const article = await prisma.knowledgeArticle.findUnique({
      where: { slug },
      include: {
        category: { select: { id: true, name: true, slug: true } },
      },
    });

    if (!article || !article.isPublished) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Article not found' },
      });
    }

    // Increment view count
    await prisma.knowledgeArticle.update({
      where: { id: article.id },
      data: { views: { increment: 1 } },
    });

    return res.json({ success: true, article });
  } catch (err: any) {
    next(err);
  }
}

export async function voteArticleHelpfulHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const { helpful } = z.object({ helpful: z.boolean() }).parse(req.body);

    const updated = await prisma.knowledgeArticle.update({
      where: { id },
      data: helpful
        ? { helpfulCount: { increment: 1 } }
        : { notHelpfulCount: { increment: 1 } },
    });

    return res.json({
      success: true,
      helpfulCount: updated.helpfulCount,
      notHelpfulCount: updated.notHelpfulCount,
    });
  } catch (err: any) {
    next(err);
  }
}

// ---------------- Admin Handlers ----------------

export async function listArticlesAdminHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const articles = await prisma.knowledgeArticle.findMany({
      orderBy: { updatedAt: 'desc' },
      include: {
        category: true,
        project: { select: { id: true, name: true } },
      },
    });

    return res.json({ success: true, articles });
  } catch (err: any) {
    next(err);
  }
}

export async function createArticleAdminHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const schema = z.object({
      categoryId: z.string(),
      projectId: z.string().nullable().optional(),
      title: z.string().min(3),
      slug: z.string().min(3),
      content: z.string().min(10),
      isPublished: z.boolean().optional(),
      keywords: z.string().optional(),
    });

    const data = schema.parse(req.body);
    const adminId = req.admin!.adminId;

    const existing = await prisma.knowledgeArticle.findUnique({ where: { slug: data.slug } });
    if (existing) {
      return res.status(400).json({
        success: false,
        error: { code: 'DUPLICATE_SLUG', message: 'An article with this slug already exists.' },
      });
    }

    const article = await prisma.knowledgeArticle.create({
      data: {
        categoryId: data.categoryId,
        projectId: data.projectId || null,
        title: data.title,
        slug: data.slug,
        content: data.content,
        isPublished: data.isPublished ?? true,
        keywords: data.keywords,
      },
    });

    await logActivity({
      adminId,
      action: 'knowledge.create_article',
      targetType: 'knowledge_article',
      targetId: article.id,
      details: { title: article.title },
    });

    return res.status(201).json({ success: true, article });
  } catch (err: any) {
    next(err);
  }
}

export async function updateArticleAdminHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const adminId = req.admin!.adminId;
    const body = req.body;

    const updated = await prisma.knowledgeArticle.update({
      where: { id },
      data: body,
    });

    await logActivity({
      adminId,
      action: 'knowledge.update_article',
      targetType: 'knowledge_article',
      targetId: id,
      details: { title: updated.title },
    });

    return res.json({ success: true, article: updated });
  } catch (err: any) {
    next(err);
  }
}

export async function deleteArticleAdminHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const adminId = req.admin!.adminId;

    await prisma.knowledgeArticle.delete({ where: { id } });

    await logActivity({
      adminId,
      action: 'knowledge.delete_article',
      targetType: 'knowledge_article',
      targetId: id,
    });

    return res.json({ success: true, message: 'Article deleted.' });
  } catch (err: any) {
    next(err);
  }
}
