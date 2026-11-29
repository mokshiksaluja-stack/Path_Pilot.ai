const Redis = require('ioredis');

const REDIS_HOST = process.env.REDIS_HOST || 'localhost';
const REDIS_PORT = parseInt(process.env.REDIS_PORT || '6379', 10);

/**
 * BullMQ Connection Configuration.
 * Note: BullMQ requires maxRetriesPerRequest to be null for queue workers.
 */
const connectionConfig = {
  host: REDIS_HOST,
  port: REDIS_PORT,
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
};
if (process.env.REDIS_URL) {
  const url = new URL(process.env.REDIS_URL);
  if (!['redis:', 'rediss:'].includes(url.protocol)) throw new Error('Invalid Redis URL scheme');
  Object.assign(connectionConfig, {
    host: url.hostname.replace(/^\[|\]$/g, ''),
    port: Number(url.port || 6379),
    username: decodeURIComponent(url.username) || undefined,
    password: decodeURIComponent(url.password) || undefined,
    db: Number(url.pathname.slice(1) || 0),
    ...(url.protocol === 'rediss:' ? { tls: {} } : {}),
  });
}

/**
 * Standalone Redis Client for health checks and ad-hoc operations.
 */
const redisClient = new Redis({
  ...connectionConfig,
  lazyConnect: true,
  maxRetriesPerRequest: 3,
});

redisClient.on('connect', () => {
  console.log('[Notification Worker] Connected to Redis');
});

redisClient.on('error', (err) => {
  console.error(`⚠️ [Notification Worker] Redis connection error: ${err.message}`);
});

module.exports = {
  connectionConfig,
  redisClient,
};

