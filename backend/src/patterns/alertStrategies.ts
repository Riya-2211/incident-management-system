import type { WorkItem } from '@prisma/client';

export interface AlertStrategy {
  send(workItem: WorkItem): Promise<void>;
}

class P0AlertStrategy implements AlertStrategy {
  async send(workItem: WorkItem) {
    console.log(`[P0 ALERT] Pager + Email sent for ${workItem.componentId}`);
  }
}

class P1AlertStrategy implements AlertStrategy {
  async send(workItem: WorkItem) {
    console.log(`[P1 ALERT] Slack + Email sent for ${workItem.componentId}`);
  }
}

class P2AlertStrategy implements AlertStrategy {
  async send(workItem: WorkItem) {
    console.log(`[P2 ALERT] Dashboard alert for ${workItem.componentId}`);
  }
}

class P3AlertStrategy implements AlertStrategy {
  async send(workItem: WorkItem) {
    console.log(`[P3 ALERT] Logged low severity incident for ${workItem.componentId}`);
  }
}

export function getAlertStrategy(severity: string): AlertStrategy {
  const strategies: Record<string, AlertStrategy> = {
    P0: new P0AlertStrategy(),
    P1: new P1AlertStrategy(),
    P2: new P2AlertStrategy(),
    P3: new P3AlertStrategy()
  };

  return strategies[severity] || strategies.P3;
}
