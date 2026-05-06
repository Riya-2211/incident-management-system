import { Queue } from 'bullmq';
import { redis } from '../config/redis.js';

export const signalQueue = new Queue('signal-processing', {
  connection: redis
});
