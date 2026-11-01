import { prisma } from '../../database/client';
import { logger } from '../../utils/logger';
import { emailService } from '../email/email.service';

export interface TicketEventPayload {
  ticketId: string;
  projectId: string;
  subject: string;
  description: string;
  category: string;
  priority: string;
  status: string;
}

export class AutomationService {
  /**
   * Executes active automation rules when a ticket event triggers
   */
  async processTicketEvent(trigger: 'ticket_created' | 'status_changed', payload: TicketEventPayload) {
    try {
      const rules = await prisma.automationRule.findMany({
        where: {
          trigger,
          isEnabled: true,
          OR: [
            { projectId: payload.projectId },
            { projectId: null },
          ],
        },
      });

      for (const rule of rules) {
        try {
          const conditions = rule.conditions ? JSON.parse(rule.conditions) : {};
          const actions = rule.actions ? JSON.parse(rule.actions) : {};

          // Check condition matches
          let matches = true;

          if (conditions.category && conditions.category !== payload.category) {
            matches = false;
          }
          if (conditions.priority && conditions.priority !== payload.priority) {
            matches = false;
          }
          if (conditions.status && conditions.status !== payload.status) {
            matches = false;
          }
          if (conditions.subjectContains) {
            if (!payload.subject.toLowerCase().includes(conditions.subjectContains.toLowerCase())) {
              matches = false;
            }
          }

          if (!matches) continue;

          // Apply actions
          const updates: any = {};

          if (actions.setPriority) {
            updates.priority = actions.setPriority;
          }
          if (actions.setStatus) {
            updates.status = actions.setStatus;
          }
          if (actions.assignToAdminId) {
            updates.assignedAdminId = actions.assignToAdminId;
          }

          if (Object.keys(updates).length > 0) {
            await prisma.ticket.update({
              where: { id: payload.ticketId },
              data: updates,
            });
          }

          // Add tag action
          if (actions.addTag) {
            await prisma.ticketTag.upsert({
              where: {
                ticketId_name: { ticketId: payload.ticketId, name: actions.addTag },
              },
              update: {},
              create: {
                ticketId: payload.ticketId,
                name: actions.addTag,
              },
            });
          }

          // Urgent email alert action
          if (actions.notifyAdmins) {
            const project = await prisma.project.findUnique({
              where: { id: payload.projectId },
            });
            const adminEmails: string[] = project?.notificationEmails
              ? JSON.parse(project.notificationEmails)
              : [];

            for (const email of adminEmails) {
              await emailService.sendTemplateEmail({
                eventKey: 'admin_ticket_notification',
                recipient: email,
                variables: {
                  ticket_id: payload.ticketId,
                  ticket_subject: `[URGENT RULE] ${payload.subject}`,
                  ticket_priority: payload.priority,
                  project_name: project?.name || 'SupportHub',
                  message: payload.description,
                },
                projectId: payload.projectId,
                ticketId: payload.ticketId,
              });
            }
          }

          // Increment rule execution counter
          await prisma.automationRule.update({
            where: { id: rule.id },
            data: {
              executionCount: { increment: 1 },
              lastExecutedAt: new Date(),
            },
          });

          logger.info(`Automation rule executed: "${rule.name}" for ticket ${payload.ticketId}`);
        } catch (ruleErr: any) {
          logger.error(`Error executing rule ${rule.id}:`, ruleErr.message);
        }
      }
    } catch (err: any) {
      logger.error('Automation engine processing error:', err.message);
    }
  }
}

export const automationService = new AutomationService();

