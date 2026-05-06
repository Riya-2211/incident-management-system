import { z } from 'zod';

export const signalSchema = z.object({
  componentId: z.string().min(2),
  severity: z.enum(['P0', 'P1', 'P2', 'P3']),
  message: z.string().min(3),
  timestamp: z.string().datetime().optional(),
  payload: z.record(z.any()).optional()
});

export const rcaSchema = z.object({
  rootCauseCategory: z.string().min(2),
  fixApplied: z.string().min(5),
  preventionSteps: z.string().min(5),
  incidentStartTime: z.string().datetime(),
  incidentEndTime: z.string().datetime()
});
