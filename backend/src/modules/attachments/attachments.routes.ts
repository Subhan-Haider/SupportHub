import { Router, Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import jwt from 'jsonwebtoken';
import { prisma } from '../../database/client';
import { env } from '../../config/env';

const router = Router();

/**
 * GET /api/v1/attachments/avatar/:filename
 * Public avatar image streaming endpoint
 */
router.get('/avatar/:filename', (req: Request, res: Response) => {
  const filename = path.basename(req.params.filename);
  const filePath = path.join(env.UPLOAD_DIR, filename);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ success: false, message: 'Avatar image not found' });
  }
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.sendFile(filePath);
});

/**
 * GET /api/v1/attachments/:id
 * Secure download endpoint.
 * Requires either:
 * 1. Admin session token (Bearer or cookie)
 * 2. Customer ticket access token via query param (?token=...)
 */
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const attachmentId = req.params.id;

    const attachment = await prisma.ticketAttachment.findUnique({
      where: { id: attachmentId },
      include: { ticket: true },
    });

    if (!attachment) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Attachment not found' },
      });
    }

    // Check authorization:
    // Admin check:
    let isAuthorized = false;
    const authHeader = req.headers.authorization;
    const adminToken = authHeader?.startsWith('Bearer ')
      ? authHeader.substring(7)
      : req.cookies?.supporthub_token;

    if (adminToken) {
      try {
        jwt.verify(adminToken, env.SESSION_SECRET);
        isAuthorized = true;
      } catch (e) {
        // Not a valid admin token
      }
    }

    // Customer token check (passed as ?token=..., header, or 3-day cookie)
    if (!isAuthorized) {
      const ticketRef = attachment.ticket?.reference;
      const cookieToken = ticketRef ? req.cookies?.[`supporthub_tkt_${ticketRef}`] : undefined;
      const customerToken = (req.query.token as string) || req.headers['x-customer-token'] || cookieToken;
      if (customerToken) {
        const verification = await prisma.customerVerification.findUnique({
          where: { token: String(customerToken) },
        });

        if (verification && verification.ticketId === attachment.ticketId && verification.expiresAt > new Date()) {
          isAuthorized = true;
        }
      }
    }

    if (!isAuthorized) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Access denied. You do not have permission to view this attachment.' },
      });
    }

    // Resolve file path
    const filePath = path.resolve(attachment.filePath);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        error: { code: 'FILE_NOT_FOUND', message: 'File is no longer stored on the server.' },
      });
    }

    // Stream the file with proper headers
    res.setHeader('Content-Type', attachment.mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(attachment.originalName)}"`);
    res.setHeader('Content-Length', attachment.fileSize);
    res.setHeader('Cache-Control', 'private, max-age=86400');

    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);
  } catch (err: any) {
    next(err);
  }
});

export default router;

