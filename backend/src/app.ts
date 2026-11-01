import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import path from 'path';
import fs from 'fs';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';

// Route imports
import authRoutes from './modules/auth/auth.routes';
import ticketsRoutes from './modules/tickets/tickets.routes';
import projectsRoutes from './modules/projects/projects.routes';
import emailRoutes from './modules/email/email.routes';
import analyticsRoutes from './modules/analytics/analytics.routes';
import customersRoutes from './modules/customers/customers.routes';
import automationRoutes from './modules/automation/automation.routes';
import activityRoutes from './modules/activity/activity.routes';
import settingsRoutes from './modules/settings/settings.routes';
import attachmentsRoutes from './modules/attachments/attachments.routes';

export const app = express();

// Security & Parsing
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: false,
}));

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps, curl, or server-to-server)
    if (!origin) return callback(null, true);
    // Allow any localhost or configured domain
    if (
      origin.includes('localhost') ||
      origin.includes('127.0.0.1') ||
      origin.includes('subhanh.com') ||
      origin.includes('lootops.me') ||
      origin.includes('smartfill.app')
    ) {
      return callback(null, true);
    }
    return callback(null, true); // Permissive for API key usage
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Project-Key', 'X-Customer-Token'],
}));

app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));
app.use(cookieParser());

// Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'SupportHub API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// API Documentation / OpenAPI Spec
app.get('/api/v1/docs', (req, res) => {
  res.json({
    openapi: '3.0.0',
    info: {
      title: 'SupportHub REST API',
      version: '1.0.0',
      description: 'SupportHub self-hosted multi-project contact and ticket management API.',
      contact: { name: 'SupportHub', email: 'support@subhanh.com' },
    },
    servers: [{ url: '/api/v1', description: 'Current Server' }],
    paths: {
      '/tickets': {
        post: {
          summary: 'Submit a new support ticket (Public or External Integration)',
          parameters: [{ name: 'X-Project-Key', in: 'header', required: false, schema: { type: 'string' } }],
          requestBody: {
            required: true,
            content: {
              'multipart/form-data': {
                schema: {
                  type: 'object',
                  required: ['name', 'email', 'subject', 'description'],
                  properties: {
                    name: { type: 'string' },
                    email: { type: 'string', format: 'email' },
                    subject: { type: 'string' },
                    description: { type: 'string' },
                    category: { type: 'string' },
                    priority: { type: 'string', enum: ['low', 'normal', 'high', 'urgent'] },
                    projectKey: { type: 'string' },
                    attachments: { type: 'array', items: { type: 'string', format: 'binary' } },
                  },
                },
              },
            },
          },
          responses: {
            201: { description: 'Ticket created successfully, returns reference e.g. TKT-20261031-0001' },
          },
        },
      },
    },
  });
});

// API Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/tickets', ticketsRoutes);
app.use('/api/v1/projects', projectsRoutes);
app.use('/api/v1/email', emailRoutes);
app.use('/api/v1/analytics', analyticsRoutes);
app.use('/api/v1/customers', customersRoutes);
app.use('/api/v1/automation', automationRoutes);
app.use('/api/v1/activity', activityRoutes);
app.use('/api/v1/settings', settingsRoutes);
app.use('/api/v1/attachments', attachmentsRoutes);

// Combined Single Server: Serve Frontend Static Files & SPA Fallback
const candidateDistPaths = [
  path.resolve(__dirname, '../../frontend/dist'),
  path.resolve(process.cwd(), '../frontend/dist'),
  path.resolve(process.cwd(), 'frontend/dist'),
  path.resolve(__dirname, '../public'),
];

const frontendDistPath = candidateDistPaths.find((p) => fs.existsSync(p));

if (frontendDistPath) {
  // Serve static assets (js, css, images, svgs)
  app.use(express.static(frontendDistPath));

  // SPA fallback for all browser navigation routes
  app.get('*', (req, res, next) => {
    if (req.originalUrl.startsWith('/api')) {
      return next();
    }
    res.sendFile(path.join(frontendDistPath, 'index.html'));
  });
}

// 404 Handler for undefined API routes
app.use('/api', (req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'ROUTE_NOT_FOUND',
      message: `The requested endpoint '${req.method} ${req.originalUrl}' does not exist.`,
    },
  });
});

// Generic 404 Handler if frontend dist is not built yet
app.use((req, res) => {
  if (req.originalUrl.startsWith('/api')) {
    return res.status(404).json({
      success: false,
      error: {
        code: 'ROUTE_NOT_FOUND',
        message: `The requested endpoint '${req.method} ${req.originalUrl}' does not exist.`,
      },
    });
  }
  res.status(404).send('SupportHub: Frontend not built yet. Run "npm run build" in frontend directory.');
});

// Central Error Handler
app.use(errorHandler);

