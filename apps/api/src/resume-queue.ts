import { Queue } from 'bullmq';
import { Redis } from 'ioredis';
import { env } from './config/env.js';

let connection: Redis | undefined;
let queue: Queue | undefined;
export function getResumeQueue(): Queue {
  if (!connection) {
    connection = new Redis(env.REDIS_URL, {
      maxRetriesPerRequest: null,
      lazyConnect: true,
      family: 4,
      tls: env.REDIS_URL.startsWith('rediss://') ? {} : undefined,
    });
  }
  if (!queue) queue = new Queue('resume-analysis', { connection });
  return queue;
}
