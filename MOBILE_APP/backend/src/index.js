import dotenv from 'dotenv';
import cors from 'cors';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dns from 'dns';

dotenv.config();

try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (dnsError) {
  console.warn('Could not set public DNS servers, relying on system defaults:', dnsError.message);
}

import { setupRoutes } from './routes/index.js';
import { authMiddleware } from './middleware/auth.js';
import { getUser } from './config/db.js';
import { connectMongo } from './config/mongo.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const PORT = process.env.PORT || 3002;
const publicDir = path.join(__dirname, '..', 'public');
// Mobile backend doesn't serve the web frontend
// const frontendDistDir = path.join(__dirname, '..', '..', 'frontend', 'dist');

// Middleware
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(express.static(publicDir));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'farmfura-api' });
});

// Setup all routes
setupRoutes(app);

// Admin page
app.get('/admin', (_req, res) => {
  res.sendFile(path.join(publicDir, 'admin.html'));
});

// User profile endpoint

// Start server
connectMongo().catch((error) => {
  console.error('MongoDB connection failed:', error.message);
}).finally(() => {
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Farmfura API running at http://0.0.0.0:${PORT}`);
  });
  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already in use. Stop the other Farmfura process or set PORT to a different value.`);
      process.exit(1);
    }
    console.error('Server failed to start:', error.message);
    process.exit(1);
  });
});
