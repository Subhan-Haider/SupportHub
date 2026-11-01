import { Request, Response } from 'express';
import { authService } from './auth.service';

export async function loginHandler(_req: Request, res: Response) {
  const result = await authService.login();
  res.cookie('supporthub_token', result.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 365 * 24 * 60 * 60 * 1000,
  });
  return res.json({
    success: true,
    token: result.token,
    admin: result.admin,
  });
}

export async function exchangeHandler(_req: Request, res: Response) {
  const result = await authService.login();
  res.cookie('supporthub_token', result.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 365 * 24 * 60 * 60 * 1000,
  });
  return res.json({
    success: true,
    token: result.token,
    admin: result.admin,
  });
}

export async function forgotPasswordHandler(_req: Request, res: Response) {
  return res.json({
    success: true,
    message: 'Password reset is not required as the login system is removed.',
  });
}

export async function getMeHandler(req: Request, res: Response) {
  const adminId = req.admin?.adminId;
  const profile = await authService.getProfile(adminId);
  return res.json({
    success: true,
    admin: profile,
  });
}

export async function logoutHandler(_req: Request, res: Response) {
  res.clearCookie('supporthub_token');
  return res.json({
    success: true,
    message: 'Session cleared',
  });
}
