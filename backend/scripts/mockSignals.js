const signals = [
  { componentId: 'RDBMS_PRIMARY_01', severity: 'P0', message: 'Database outage' },
  { componentId: 'RDBMS_PRIMARY_01', severity: 'P0', message: 'Database outage duplicate 1' },
  { componentId: 'RDBMS_PRIMARY_01', severity: 'P0', message: 'Database outage duplicate 2' },
  { componentId: 'CACHE_CLUSTER_01', severity: 'P2', message: 'Cache timeout' },
  { componentId: 'MCP_HOST_02', severity: 'P1', message: 'MCP host failed' }
];

async function main() {
  for (const signal of signals) {
    await fetch('http://localhost:5002/api/signals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...signal,
        timestamp: new Date().toISOString(),
        payload: { latencyMs: 2500, errorCode: 'TIMEOUT' }
      })
    });
  }

  console.log('Mock signals sent');
}

main().catch(console.error);