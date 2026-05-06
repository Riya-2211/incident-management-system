import { describe, expect, it } from 'vitest';
import { rcaSchema } from '../utils/validation.js';

describe('RCA validation', () => {
  it('rejects incomplete RCA', () => {
    const result = rcaSchema.safeParse({ rootCauseCategory: 'DB' });
    expect(result.success).toBe(false);
  });

  it('accepts complete RCA', () => {
    const result = rcaSchema.safeParse({
      rootCauseCategory: 'Database',
      fixApplied: 'Restarted primary DB and restored connection pool',
      preventionSteps: 'Added DB failover alerting and connection timeout monitoring',
      incidentStartTime: new Date('2026-05-04T10:00:00Z').toISOString(),
      incidentEndTime: new Date('2026-05-04T10:30:00Z').toISOString()
    });
    expect(result.success).toBe(true);
  });
});
