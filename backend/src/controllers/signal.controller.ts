import type { Request, Response } from 'express';
import { signalSchema } from '../utils/validation.js';
import { signalQueue } from '../services/signalQueue.js';

export async function ingestSignal(req: Request, res: Response) {
  const parsed = signalSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid signal payload', details: parsed.error.flatten() });
  }

  await signalQueue.add('process-signal', {
    ...parsed.data,
    timestamp: parsed.data.timestamp || new Date().toISOString()
  }, {
    attempts: 3,
    backoff: { type: 'exponential', delay: 1000 },
    removeOnComplete: true,
    removeOnFail: false
  });

  return res.status(202).json({ message: 'Signal accepted for async processing' });
}
