const Redis = require('ioredis');
let redis;

async function initRedis({ host = '127.0.0.1', port = 6379 }) {
  redis = new Redis({ host, port });
  redis.on('connect', () => console.log('Redis connected'));
  redis.on('error', (err) => console.error('Redis error', err));
}

function getRedis() {
  if (!redis) throw new Error('Redis not initialized');
  return redis;
}

async function cacheGet(key) {
  return await getRedis().get(key);
}

async function cacheSet(key, value, ttlSeconds) {
  if (ttlSeconds) {
    return await getRedis().set(key, value, 'EX', ttlSeconds);
  } else {
    return await getRedis().set(key, value);
  }
}

module.exports = { initRedis, cacheGet, cacheSet, getRedis };
