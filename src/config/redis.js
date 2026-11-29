const Redis = require('ioredis');

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

const redis = new Redis(redisUrl, {
  maxRetriesPerRequest: 3,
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
  console.log(`⚡ [API Gateway] Connected successfully to Redis broker at ${redisUrl}`);
});

redis.on('error', (err) => {
  console.warn(`⚠️ [API Gateway] Redis error (${err.message}). Rate limiting may degrade gracefully.`);
});

module.exports = redis;

