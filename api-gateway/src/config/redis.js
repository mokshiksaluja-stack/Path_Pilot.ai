const Redis = require('ioredis');

const redisUrl = process.env.REDIS_URL ||
  `redis://${process.env.REDIS_HOST || 'localhost'}:${process.env.REDIS_PORT || '6379'}`;

const redis = new Redis(redisUrl, {
  maxRetriesPerRequest: 3,
  commandTimeout: 2000,
  retryStrategy(times) {
    const delay = Math.min(times * 200, 2000);
    return delay;
  },
  reconnectOnError(err) {
    const targetError = 'READONLY';
    if (err.message.includes(targetError)) {
      return true;
    }
    return false;
  },
});

redis.on('connect', () => {
  console.log('[API Gateway] Connected to Redis');
});

redis.on('error', (err) => {
  console.warn(`⚠️ [API Gateway] Redis error (${err.message}). Rate limiting may degrade gracefully.`);
});

module.exports = redis;

