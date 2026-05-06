import type { IncidentStatus } from '@prisma/client';

const allowedTransitions: Record<IncidentStatus, IncidentStatus[]> = {
  OPEN: ['INVESTIGATING'],
  INVESTIGATING: ['RESOLVED'],
  RESOLVED: ['CLOSED'],
  CLOSED: []
};

export function canTransition(from: IncidentStatus, to: IncidentStatus) {
  return allowedTransitions[from].includes(to);
}
