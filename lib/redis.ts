import { Redis } from '@upstash/redis';

/**
 * Redis client for rate limiting & session management
 * Using Upstash Redis (serverless Redis)
 */
const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL || 'https://sincere-snail-253887.upstash.io',
  token: process.env.UPSTASH_REDIS_REST_TOKEN || 'gQAAAAAAA9-_AAIgcDE3YTgzNjMzZmE5MTU0NGM1YTRmNzA0MjQ4MmZmYWI0ZA'
});

export default redis;

/**
 * Test connection
 * Usage: node lib/redis.ts
 */
if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    const result = await redis.ping();
    console.log('✅ Redis connection OK:', result);
  } catch (err) {
    console.error('❌ Redis connection failed:', err.message);
  }
}
