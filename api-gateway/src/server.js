require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const axios = require('axios');
const redis = require('./config/redis');

const authRoutes = require('./routes/authRoutes');
const proxyRoutes = require('./routes/proxyRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const goalRoutes = require('./routes/goalRoutes');
const errorHandler = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 5050;
if (process.env.TRUST_PROXY_HOPS) {
  app.set('trust proxy', Number(process.env.TRUST_PROXY_HOPS));
}

if (process.env.NODE_ENV === 'production') {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be configured with at least 32 characters in production');
  }
  if (!process.env.INTERNAL_SERVICE_TOKEN || process.env.INTERNAL_SERVICE_TOKEN.length < 32) {
    throw new Error('INTERNAL_SERVICE_TOKEN must be configured with at least 32 characters in production');
  }
}

// Security and standard middlewares
app.use(helmet());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  })
);
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health Check
app.get('/health', async (req, res) => {
  const coreUrl = process.env.CORE_SERVICE_URL || 'http://localhost:5002';
  const aiUrl = process.env.AI_SERVICE_URL || 'http://localhost:5001';
  const [core, ai, redisResult] = await Promise.allSettled([
    axios.get(`${coreUrl}/health`, { timeout: 2000 }),
    axios.get(`${aiUrl}/health`, { timeout: 2000 }),
    redis.ping(),
  ]);
  const dependencies = {
    core: core.status === 'fulfilled' && core.value.status === 200 ? 'HEALTHY' : 'UNAVAILABLE',
    ai: ai.status === 'fulfilled' && ai.value.status === 200 ? 'HEALTHY' : 'UNAVAILABLE',
    redis: redisResult.status === 'fulfilled' ? 'HEALTHY' : 'UNAVAILABLE',
  };
  const healthy = Object.values(dependencies).every((value) => value === 'HEALTHY');
  res.status(healthy ? 200 : 503).json({
    status: healthy ? 'HEALTHY' : 'DEGRADED',
    service: 'api-gateway',
    port: PORT,
    timestamp: new Date().toISOString(),
    dependencies,
    routes: {
      auth: '/api/v1/auth',
      core: '/api/v1/core',
      ai: '/api/v1/ai',
      notifications: '/api/v1/notifications',
    },
  });
});

// Mount Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/goals', goalRoutes);
app.use('/api/v1', proxyRoutes);

// Catch-all 404 Handler
app.use((req, res) => {
  res.status(404).json({
    status: 'ERROR',
    error: 'Not Found',
    message: `Cannot ${req.method} ${req.originalUrl}`,
  });
});

// Centralized Error Handler
app.use(errorHandler);

// Start Server
const server = app.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(`🚀 [API Gateway] Running at http://localhost:${PORT}`);
  console.log(`📡 Core Service Proxy -> ${process.env.CORE_SERVICE_URL || 'http://localhost:5002'}`);
  console.log(`🧠 AI Service Proxy   -> ${process.env.AI_SERVICE_URL || 'http://localhost:5001'}`);
  console.log(`====================================================`);
});

// Graceful Shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
    process.exit(0);
  });
});

module.exports = app;
