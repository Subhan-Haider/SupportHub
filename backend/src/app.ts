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

// Trust reverse proxy (Cloudflare, Nginx, PaaS) so req.ip and rate-limiter work correctly
app.set('trust proxy', 1);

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

// API Documentation (Interactive Swagger UI & OpenAPI Specification)
const openApiSpec = {
  openapi: '3.0.0',
  info: {
    title: 'SupportHub REST API',
    version: '1.0.0',
    description: 'SupportHub enterprise multi-project customer contact, ticketing, and automation REST API. Single-domain unified at https://support.subhanh.com.',
    contact: { name: 'SupportHub', email: 'support@subhan.tech', url: 'https://support.subhanh.com' },
  },
  servers: [
    { url: '/api/v1', description: 'Production / Local Unified API Endpoint' },
  ],
  paths: {
    '/tickets': {
      post: {
        tags: ['Public Tickets'],
        summary: 'Submit a new support ticket (Contact Form & Integration API)',
        parameters: [{ name: 'X-Project-Key', in: 'header', required: false, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'subject', 'message'],
                properties: {
                  name: { type: 'string', example: 'Jane Doe' },
                  email: { type: 'string', format: 'email', example: 'jane@example.com' },
                  subject: { type: 'string', example: 'Assistance with integration' },
                  message: { type: 'string', example: 'Detailed description of the request...' },
                  category: { type: 'string', example: 'General Support' },
                  priority: { type: 'string', enum: ['low', 'normal', 'high', 'urgent'], default: 'normal' },
                  projectKey: { type: 'string' },
                  attachments: { type: 'array', items: { type: 'string', format: 'binary' } },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Ticket created. Returns ticket reference and 3-day access token.' },
          400: { description: 'Validation error.' },
        },
      },
    },
    '/tickets/{reference}/verify-request': {
      post: {
        tags: ['Customer Verification'],
        summary: 'Request single-use 6-digit email OTP verification code',
        parameters: [{ name: 'reference', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email'],
                properties: { email: { type: 'string', format: 'email' } },
              },
            },
          },
        },
        responses: {
          200: { description: '6-digit verification code sent to customer email.' },
          400: { description: 'Email mismatch or ticket not found.' },
        },
      },
    },
    '/tickets/{reference}/verify-code': {
      post: {
        tags: ['Customer Verification'],
        summary: 'Submit 6-digit code and receive 3-day persistent session cookie & token',
        parameters: [{ name: 'reference', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['code'],
                properties: { code: { type: 'string', example: '123456' } },
              },
            },
          },
        },
        responses: {
          200: { description: 'Verification successful. Sets 3-day cookie and returns access token.' },
          400: { description: 'Invalid or expired code.' },
        },
      },
    },
    '/tickets/{reference}/public': {
      get: {
        tags: ['Public Tickets'],
        summary: 'Get ticket timeline and messages for verified customer (Internal notes filtered)',
        parameters: [
          { name: 'reference', in: 'path', required: true, schema: { type: 'string' } },
          { name: 'token', in: 'query', required: false, schema: { type: 'string' } },
          { name: 'X-Customer-Token', in: 'header', required: false, schema: { type: 'string' } },
        ],
        responses: {
          200: { description: 'Ticket and public conversation history.' },
          401: { description: 'Verification required or 3-day session expired.' },
        },
      },
    },
    '/tickets/{reference}/messages': {
      post: {
        tags: ['Public Tickets'],
        summary: 'Customer posts a reply to an existing ticket',
        parameters: [{ name: 'reference', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['message'],
                properties: {
                  token: { type: 'string' },
                  message: { type: 'string' },
                  attachments: { type: 'array', items: { type: 'string', format: 'binary' } },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Reply posted.' },
          401: { description: 'Unauthorized or session expired.' },
        },
      },
    },
    '/attachments/{id}': {
      get: {
        tags: ['Attachments'],
        summary: 'Securely download or view ticket attachment',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { name: 'token', in: 'query', required: false, schema: { type: 'string' } },
        ],
        responses: {
          200: { description: 'Binary file payload.' },
          401: { description: 'Unauthorized.' },
          404: { description: 'File not found.' },
        },
      },
    },
    '/projects/public': {
      get: {
        tags: ['Projects'],
        summary: 'Get list of active public projects and contact categories',
        responses: {
          200: { description: 'Array of active projects.' },
        },
      },
    },
  },
};

// JSON OpenAPI Spec Endpoint
app.get(['/api/v1/docs', '/api/v1/openapi.json'], (req, res) => {
  res.json(openApiSpec);
});

// Interactive Swagger UI Documentation Endpoint
app.get(['/api/docs', '/api/docs/'], (req, res) => {
  if (req.headers.accept?.includes('application/json')) {
    return res.json(openApiSpec);
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>SupportHub REST API Documentation</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="icon" type="image/png" href="/logo.png?v=4">
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5.18.2/swagger-ui.css">
  <style>
    body { margin: 0; background: #f8fafc; font-family: system-ui, -apple-system, sans-serif; }
    .topbar { display: none !important; }
    .swagger-ui .info { margin: 30px 0; }
    .swagger-ui .info .title { font-size: 28px; color: #0f172a; font-weight: 700; }
    .swagger-ui .scheme-container { background: #fff; box-shadow: none; border-bottom: 1px solid #e2e8f0; }
  </style>
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5.18.2/swagger-ui-bundle.js"></script>
  <script>
    window.onload = function() {
      SwaggerUIBundle({
        url: '/api/v1/docs',
        dom_id: '#swagger-ui',
        deepLinking: true,
        presets: [SwaggerUIBundle.presets.apis],
        layout: "BaseLayout"
      });
    };
  </script>
</body>
</html>`);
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

