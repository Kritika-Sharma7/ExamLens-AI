import Redis from 'ioredis';
import { config } from '../config';
import { logger } from '../utils/logger';

let redis: Redis | null = null;

export const connectRedis = async (): Promise<Redis> => {
  if (redis) {
    return redis;
  }

  try {
    redis = new Redis(config.redis.url, {
      maxRetriesPerRequest: 3,
      retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
    });

    redis.on('connect', () => {
      logger.info('Connected to Redis');
    });

    redis.on('error', (error) => {
      logger.error('Redis error:', error);
    });

    redis.on('close', () => {
      logger.warn('Redis connection closed');
    });

    // Test connection
    await redis.ping();
    
    return redis;
  } catch (error) {
    logger.error('Failed to connect to Redis:', error);
    throw error;
  }
};

export const getRedis = (): Redis => {
  if (!redis) {
    throw new Error('Redis not initialized. Call connectRedis first.');
  }
  return redis;
};

// Cache helpers
export const cacheService = {
  async get<T>(key: string): Promise<T | null> {
    try {
      const data = await redis?.get(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      logger.error(`Cache get error for key ${key}:`, error);
      return null;
    }
  },

  async set(key: string, value: any, ttlSeconds: number = config.cache.defaultTTL): Promise<void> {
    try {
      await redis?.setex(key, ttlSeconds, JSON.stringify(value));
    } catch (error) {
      logger.error(`Cache set error for key ${key}:`, error);
    }
  },

  async del(key: string): Promise<void> {
    try {
      await redis?.del(key);
    } catch (error) {
      logger.error(`Cache delete error for key ${key}:`, error);
    }
  },

  async delPattern(pattern: string): Promise<void> {
    try {
      const keys = await redis?.keys(pattern);
      if (keys && keys.length > 0) {
        await redis?.del(...keys);
      }
    } catch (error) {
      logger.error(`Cache delete pattern error for ${pattern}:`, error);
    }
  },

  generateKey(...parts: string[]): string {
    return parts.join(':');
  },
};

// Mock Redis for development when Redis is unavailable
function createMockRedis(): Redis {
  const store = new Map<string, { value: string; expiry: number }>();

  return {
    get: async (key: string) => {
      const item = store.get(key);
      if (!item) return null;
      if (item.expiry && item.expiry < Date.now()) {
        store.delete(key);
        return null;
      }
      return item.value;
    },
    setex: async (key: string, ttl: number, value: string) => {
      store.set(key, { value, expiry: Date.now() + ttl * 1000 });
      return 'OK';
    },
    set: async (key: string, value: string) => {
      store.set(key, { value, expiry: 0 });
      return 'OK';
    },
    del: async (...keys: string[]) => {
      keys.forEach((key) => store.delete(key));
      return keys.length;
    },
    keys: async (pattern: string) => {
      const regex = new RegExp(pattern.replace('*', '.*'));
      return Array.from(store.keys()).filter((key) => regex.test(key));
    },
    ping: async () => 'PONG',
  } as unknown as Redis;
}
