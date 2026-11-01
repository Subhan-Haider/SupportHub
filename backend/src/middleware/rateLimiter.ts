import rateLimit from 'express-rate-limit';
import { Request, Response, NextFunction } from 'express';

// Public ticket submission limiter
export const ticketSubmissionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // max 20 requests per IP per window
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests submitted from this IP address. Please wait a few minutes before trying again.',
    },
  },
});

// Admin login rate limiter to protect against brute force
export const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many login attempts. Please wait 15 minutes before retrying.',
    },
  },
});

// Verification code request limiter
export const verificationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many verification code requests. Please wait a few minutes.',
    },
  },
});

/**
 * Honeypot spam check middleware
 * If the hidden bot field 'hp_company_field' or 'website_url_check' is populated,
 * it indicates an automated crawler.
 */
export function checkHoneypot(req: Request, res: Response, next: NextFunction) {
  const honeypot = req.body?.hp_company_field || req.body?.website_url_check;
  if (honeypot && String(honeypot).trim() !== '') {
    // Return fake success or artificial delay so spam bots don't adapt
    return res.status(200).json({
      success: true,
      reference: 'TKT-PENDING-REVIEW',
      message: 'Request received.',
    });
  }
  next();
}

