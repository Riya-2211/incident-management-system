import { Worker } from 'bullmq';
import { redis } from '../config/redis.js';
import { prisma } from '../config/prisma.js';
import { RawSignal } from '../services/rawSignal.model.js';
import { getAlertStrategy } from '../patterns/alertStrategies.js';

const DEBOUNCE_WINDOW_SECONDS = 10;

export function startSignalWorker() {
  new Worker(
    'signal-processing',
    async (job) => {
      const signal = job.data;
      const componentKey = `debounce:${signal.componentId}`;
      const lockKey = `lock:${signal.componentId}`;
      const now = new Date(signal.timestamp || new Date().toISOString());

      let workItemId = await redis.get(componentKey);
      let isNewWorkItem = false;

      if (!workItemId) {
        const lock = await redis.set(lockKey, '1', 'NX', 'EX', 2);

        if (lock) {
          const recheckWorkItemId = await redis.get(componentKey);

          if (!recheckWorkItemId) {
            const workItem = await prisma.workItem.create({
              data: {
                componentId: signal.componentId,
                severity: signal.severity,
                firstSignalTime: now,
                lastSignalTime: now,
                signalCount: 1
              }
            });

            workItemId = workItem.id;
            isNewWorkItem = true;

            await redis.set(componentKey, workItem.id, 'EX', DEBOUNCE_WINDOW_SECONDS);
            await getAlertStrategy(signal.severity).send(workItem);
          } else {
            workItemId = recheckWorkItemId;

            await prisma.workItem.update({
              where: { id: workItemId },
              data: {
                lastSignalTime: now,
                signalCount: { increment: 1 }
              }
            });
          }

          await redis.del(lockKey);
        } else {
          await new Promise((resolve) => setTimeout(resolve, 100));
          workItemId = await redis.get(componentKey);

          if (workItemId) {
            await prisma.workItem.update({
              where: { id: workItemId },
              data: {
                lastSignalTime: now,
                signalCount: { increment: 1 }
              }
            });
          }
        }
      } else {
        await prisma.workItem.update({
          where: { id: workItemId },
          data: {
            lastSignalTime: now,
            signalCount: { increment: 1 }
          }
        });
      }

      await RawSignal.create({
        workItemId,
        componentId: signal.componentId,
        severity: signal.severity,
        message: signal.message,
        timestamp: now,
        payload: signal.payload || {}
      });

      const activeIncidents = await prisma.workItem.findMany({
        where: { status: { not: 'CLOSED' } },
        orderBy: [{ severity: 'asc' }, { updatedAt: 'desc' }]
      });

      await redis.set('dashboard:active_incidents', JSON.stringify(activeIncidents));
      await redis.incr('metrics:signals_processed');

      return { workItemId, created: isNewWorkItem };
    },
    { connection: redis, concurrency: 50 }
  );

  console.log('Signal worker started');
}