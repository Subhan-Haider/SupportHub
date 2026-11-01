import { Request, Response, NextFunction } from 'express';
import { prisma } from '../../database/client';
import { logActivity } from '../../middleware/auditLog';

export async function getSettingsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const settings = await prisma.systemSetting.findMany({
      orderBy: { key: 'asc' },
    });

    const settingsMap: Record<string, string> = {};
    settings.forEach((s) => {
      settingsMap[s.key] = s.value;
    });

    return res.json({
      success: true,
      settings: settingsMap,
      raw: settings,
    });
  } catch (err: any) {
    next(err);
  }
}

export async function updateSettingsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const updates: Record<string, string> = req.body;
    const adminId = req.admin!.adminId;

    for (const [key, value] of Object.entries(updates)) {
      await prisma.systemSetting.upsert({
        where: { key },
        update: { value: String(value) },
        create: {
          key,
          value: String(value),
          type: 'string',
        },
      });
    }

    await logActivity({
      adminId,
      action: 'settings.update',
      targetType: 'system_setting',
      details: { updatedKeys: Object.keys(updates) },
    });

    return res.json({
      success: true,
      message: 'System settings saved successfully.',
    });
  } catch (err: any) {
    next(err);
  }
}

