import { environment } from '@/app/constants';
import { redisCacheGet, redisIncr } from '@/app/server/redis';

export async function productsCacheVer() {
  return (await redisCacheGet(`${environment}:products:ver`)) ?? '0';
}

export async function invalidateProductsCache() {
  await redisIncr(`${environment}:products:ver`);
}
