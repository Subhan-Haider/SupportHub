import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authService } from './auth.service';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address').trim().toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

const forgotPasswordSchema = z.object({
  email: z.string().email('Please enter a valid email address').trim().toLowerCase(),
});

export async function loginHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { email, password } = loginSchema.parse(req.body);
    const clientIp = req.ip || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];

    const result = await authService.login(email, password, clientIp, userAgent);

    // Set secure HttpOnly cookie
    res.cookie('supporthub_token', result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    return res.json({
      success: true,
      token: result.token,
      admin: result.admin,
    });
  } catch (err: any) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'AUTHENTICATION_FAILED',
        message: err.message || 'Invalid credentials',
      },
    });
  }
}

export async function exchangeHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { token } = z.object({ token: z.string().min(10, 'Token is required') }).parse(req.body);
    const clientIp = req.ip || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];

    const result = await authService.exchangeLootOpsToken(token, clientIp, userAgent);

    // Set secure HttpOnly cookie
    res.cookie('supporthub_token', result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    return res.json({
      success: true,
      token: result.token,
      admin: result.admin,
    });
  } catch (err: any) {
    return res.status(403).json({
      success: false,
      error: {
        code: 'AUTHORIZATION_DENIED',
        message: err.message || 'Access denied',
      },
    });
  }
}

export async function forgotPasswordHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { email } = forgotPasswordSchema.parse(req.body);
    const result = await authService.forgotPassword(email);
    return res.json({
      success: result.success,
      message: result.message,
    });
  } catch (err: any) {
    next(err);
  }
}

export async function getMeHandler(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.admin) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Not authenticated' },
      });
    }

    const profile = await authService.getProfile(req.admin.adminId);
    return res.json({
      success: true,
      admin: profile,
    });
  } catch (err: any) {
    next(err);
  }
}

export async function getTeamMembersHandler(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.admin) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Not authenticated' },
      });
    }

    const members = await authService.getTeamMembers(req.admin.role === 'super_admin');
    return res.json({ success: true, members });
  } catch (err: any) {
    next(err);
  }
}

export async function updateTeamMemberHandler(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.admin) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Not authenticated' },
      });
    }

    const updates = z.object({
      role: z.enum(['super_admin', 'admin', 'support_agent', 'read_only']).optional(),
      isActive: z.boolean().optional(),
    }).refine((value) => value.role !== undefined || value.isActive !== undefined, {
      message: 'Choose a role or account status to update.',
    }).parse(req.body);

    const member = await authService.updateTeamMember(req.admin.adminId, req.params.id, updates);
    return res.json({ success: true, member });
  } catch (err: any) {
    next(err);
  }
}

export async function deleteTeamMemberHandler(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.admin) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Not authenticated' },
      });
    }

    await authService.deleteTeamMember(req.admin.adminId, req.params.id);
    return res.json({ success: true });
  } catch (err: any) {
    next(err);
  }
}

export async function updateProfileHandler(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.admin) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Not authenticated' },
      });
    }

    const { name, avatarUrl } = z.object({
      name: z.string().min(1, 'Name cannot be empty').optional(),
      avatarUrl: z.string().nullable().optional(),
    }).parse(req.body);

    const profile = await authService.updateProfile(req.admin.adminId, { name, avatarUrl });
    return res.json({
      success: true,
      message: 'Profile updated successfully',
      admin: profile,
    });
  } catch (err: any) {
    next(err);
  }
}

export async function uploadAvatarHandler(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.admin) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Not authenticated' },
      });
    }

    const file = req.file;
    if (!file) {
      return res.status(400).json({
        success: false,
        error: { code: 'NO_FILE', message: 'Please select an image file to upload.' },
      });
    }

    const avatarUrl = `/api/v1/attachments/avatar/${file.filename}`;
    const profile = await authService.updateProfile(req.admin.adminId, { avatarUrl });

    return res.json({
      success: true,
      message: 'Avatar uploaded successfully',
      avatarUrl,
      admin: profile,
    });
  } catch (err: any) {
    next(err);
  }
}

export async function logoutHandler(req: Request, res: Response) {
  res.clearCookie('supporthub_token');
  return res.json({
    success: true,
    message: 'Logged out successfully',
  });
}

