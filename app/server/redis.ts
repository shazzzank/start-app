import Redis from 'ioredis';
import { redisUrl } from '@/app/constants';

const redis = new Redis(redisUrl, {
  maxRetriesPerRequest: 2,
  enableReadyCheck: false,
  ...(redisUrl.startsWith('rediss://') ? { tls: {} } : {}),
});

let hasLoggedRedisError = false;
redis.on('error', (error) => {
  if (hasLoggedRedisError) return;
  hasLoggedRedisError = true;
  console.error('[redis] Connection unavailable; cache operations will be bypassed.', error.message);
});

export async function redisGet(key: string) {
  return redis.get(key);
}

export async function redisCacheGet(key: string) {
  try {
    return await redis.get(key);
  } catch {
    return null;
  }
}

export async function redisSet(key: string, value: string) {
  return redis.set(key, value);
}

export async function redisSetex(key: string, ttlSeconds: number, value: string) {
  return redis.setex(key, ttlSeconds, value);
}

export async function redisIncr(key: string) {
  return redis.incr(key);
}

export async function redisExpire(key: string, ttlSeconds: number) {
  return redis.expire(key, ttlSeconds);
}

async function getJsonCache<T>(key: string): Promise<T | undefined> {
  const cached = await redisCacheGet(key);
  if (cached === null) return undefined;
  try {
    return JSON.parse(cached) as T;
  } catch {
    return undefined;
  }
}

async function setJsonCache(key: string, ttlSeconds: number, value: unknown) {
  try {
    await redisSetex(key, ttlSeconds, JSON.stringify(value));
  } catch {
    // Cache writes are optional; the database remains the source of truth.
  }
}

export async function rememberJsonCache<T>(key: string, ttlSeconds: number, load: () => Promise<T>) {
  const cached = await getJsonCache<T>(key);
  if (cached !== undefined) return cached;
  const value = await load();
  await setJsonCache(key, ttlSeconds, value);
  return value;
}
