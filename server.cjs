// SupportHub - Custom Server Script (CommonJS)
// Complies with Cloud-Backend / PaaS port requirements to avoid 502 Bad Gateway

const path = require('path');
const fs = require('fs');

// Must listen on process.env.PORT to avoid 502 Bad Gateway error
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 4000;
const HOST = process.env.HOST || '0.0.0.0';

// Check if compiled backend dist exists
const distServerPath = path.resolve(__dirname, 'backend/dist/server.js');
const distAppPath = path.resolve(__dirname, 'backend/dist/app.js');

if (fs.existsSync(distAppPath)) {
  const { app } = require(distAppPath);
  const server = app.listen(PORT, HOST, () => {
    console.log(`[Cloud-Backend] SupportHub running on http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`);
  });

  const shutdown = () => {
    server.close(() => process.exit(0));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
} else {
  // If running directly via ts-node / node without build
  try {
    process.env.PORT = String(PORT);
    process.env.HOST = HOST;
    require('./backend/dist/server.js');
  } catch {
    console.error('SupportHub: backend/dist not found. Please run "npm run build" first.');
    process.exit(1);
  }
}

