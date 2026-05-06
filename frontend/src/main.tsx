import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api } from './services/api';
import './style.css';

type Incident = {
  id: string;
  componentId: string;
  severity: 'P0' | 'P1' | 'P2' | 'P3';
  status: string;
  signalCount: number;
  firstSignalTime: string;
  lastSignalTime: string;
};

type RawSignal = {
  _id: string;
  message: string;
  severity: string;
  timestamp: string;
  payload: Record<string, unknown>;
};

const severityRank = { P0: 1, P1: 2, P2: 3, P3: 4 };

function App() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [query, setQuery] = useState('');

  const [rca, setRca] = useState({
    rootCauseCategory: 'Infrastructure',
    fixApplied: '',
    preventionSteps: '',
    incidentStartTime: '',
    incidentEndTime: ''
  });

  async function loadIncidents() {
    const res = await api.get('/incidents');
    const sorted = res.data.sort(
      (a: Incident, b: Incident) =>
        severityRank[a.severity] - severityRank[b.severity]
    );
    setIncidents(sorted);
  }

  async function openIncident(id: string) {
    const res = await api.get(`/incidents/${id}`);
    setSelected(res.data);
    setError('');
    setSuccess('');
  }

  async function submitRCA() {
    try {
      setError('');
      setSuccess('');
      await api.post(`/incidents/${selected.incident.id}/rca`, rca);
      setSuccess('RCA submitted successfully. Incident is now ready to close.');
      await openIncident(selected.incident.id);
      await loadIncidents();
    } catch (err: any) {
      setError(err.response?.data?.error || err.response?.data?.message || 'RCA submission failed.');
    }
  }

  async function changeStatus(status: string) {
    try {
      setError('');
      setSuccess('');
      await api.patch(`/incidents/${selected.incident.id}/status`, { status });
      setSuccess(`Incident moved to ${status}.`);
      await openIncident(selected.incident.id);
      await loadIncidents();
    } catch (err: any) {
      setError(err.response?.data?.error || err.response?.data?.message || 'Status update failed.');
    }
  }

  useEffect(() => {
    loadIncidents();
    const timer = setInterval(loadIncidents, 5000);
    return () => clearInterval(timer);
  }, []);

  const selectedIncident: Incident | undefined = selected?.incident;
  const rawSignals: RawSignal[] = selected?.signals || [];

  const filteredIncidents = useMemo(() => {
    return incidents.filter((incident) =>
      incident.componentId.toLowerCase().includes(query.toLowerCase()) ||
      incident.severity.toLowerCase().includes(query.toLowerCase()) ||
      incident.status.toLowerCase().includes(query.toLowerCase())
    );
  }, [incidents, query]);

  const counts = {
    total: incidents.length,
    p0: incidents.filter((i) => i.severity === 'P0').length,
    open: incidents.filter((i) => i.status === 'OPEN').length,
    signals: incidents.reduce((sum, i) => sum + i.signalCount, 0)
  };

  return (
    <main className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="logo">
            <span className="pulse-dot"></span>
            IMS
          </div>
          <div>
            <h1>Ops Sentinel</h1>
            <p>Live incident command center</p>
          </div>
        </div>

        <div className="search-box">
          <span>⌕</span>
          <input
            placeholder="Search incident, severity, status..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="mini-stats">
          <div className="stat-card critical">
            <span>P0 Critical</span>
            <strong>{counts.p0}</strong>
          </div>
          <div className="stat-card">
            <span>Open</span>
            <strong>{counts.open}</strong>
          </div>
          <div className="stat-card">
            <span>Total Signals</span>
            <strong>{counts.signals}</strong>
          </div>
        </div>

        <div className="section-row">
          <h3>Active Incidents</h3>
          <small>{filteredIncidents.length} live</small>
        </div>

        <div className="incident-list">
          {filteredIncidents.map((incident) => (
            <button
              key={incident.id}
              className={`incident-card ${incident.severity.toLowerCase()} ${
                selectedIncident?.id === incident.id ? 'active' : ''
              }`}
              onClick={() => openIncident(incident.id)}
            >
              <div className="incident-topline">
                <span className={`severity ${incident.severity.toLowerCase()}`}>
                  {incident.severity}
                </span>
                <span className={`status ${incident.status.toLowerCase()}`}>
                  {incident.status}
                </span>
              </div>

              <strong>{incident.componentId}</strong>

              <div className="incident-meta">
                <span>{incident.signalCount} linked signals</span>
                <span>{new Date(incident.lastSignalTime).toLocaleTimeString()}</span>
              </div>
            </button>
          ))}
        </div>
      </aside>

      <section className="main-area">
        <header className="hero">
          <div>
            <p className="eyebrow">Mission Critical IMS</p>
            <h2>Incident Response Dashboard</h2>
            <p className="hero-subtitle">
              Async ingestion, debounced work items, RCA-driven closure and raw signal audit trail.
            </p>
          </div>

          <div className="hero-metrics">
            <div>
              <span>Total Incidents</span>
              <strong>{counts.total}</strong>
            </div>
            <div>
              <span>Signal Volume</span>
              <strong>{counts.signals}</strong>
            </div>
            <div>
              <span>Refresh</span>
              <strong>5s</strong>
            </div>
          </div>
        </header>

        {!selectedIncident ? (
          <div className="empty-state">
            <div className="radar"></div>
            <h3>No incident selected</h3>
            <p>Select a live incident from the command queue.</p>
          </div>
        ) : (
          <>
            <section className={`incident-hero ${selectedIncident.severity.toLowerCase()}`}>
              <div>
                <span className={`severity big ${selectedIncident.severity.toLowerCase()}`}>
                  {selectedIncident.severity}
                </span>
                <h2>{selectedIncident.componentId}</h2>
                <p>
                  Current status <b>{selectedIncident.status}</b> · {selectedIncident.signalCount} linked signals
                </p>
              </div>

              <div className="action-stack">
                <button onClick={() => changeStatus('INVESTIGATING')}>Investigate</button>
                <button onClick={() => changeStatus('RESOLVED')}>Resolve</button>
                <button className="close-btn" onClick={() => changeStatus('CLOSED')}>Close</button>
              </div>
            </section>

            {error && <div className="toast error">⚠ {error}</div>}
            {success && <div className="toast success">✓ {success}</div>}

            <div className="grid-two">
              <section className="glass-card">
                <div className="card-head">
                  <div>
                    <p className="eyebrow">Workflow</p>
                    <h3>RCA Submission</h3>
                  </div>
                  <span className="chip">Required before closure</span>
                </div>

                <div className="form-grid">
                  <select
                    value={rca.rootCauseCategory}
                    onChange={(e) => setRca({ ...rca, rootCauseCategory: e.target.value })}
                  >
                    <option>Infrastructure</option>
                    <option>Database</option>
                    <option>Application Bug</option>
                    <option>Network</option>
                    <option>Third-party Dependency</option>
                  </select>

                  <input
                    type="datetime-local"
                    onChange={(e) =>
                      setRca({ ...rca, incidentStartTime: new Date(e.target.value).toISOString() })
                    }
                  />

                  <input
                    type="datetime-local"
                    onChange={(e) =>
                      setRca({ ...rca, incidentEndTime: new Date(e.target.value).toISOString() })
                    }
                  />

                  <textarea
                    placeholder="Fix applied..."
                    value={rca.fixApplied}
                    onChange={(e) => setRca({ ...rca, fixApplied: e.target.value })}
                  />

                  <textarea
                    placeholder="Prevention steps..."
                    value={rca.preventionSteps}
                    onChange={(e) => setRca({ ...rca, preventionSteps: e.target.value })}
                  />
                </div>

                <button className="primary-btn" onClick={submitRCA}>
                  Submit RCA
                </button>
              </section>

              <section className="glass-card timeline-card">
                <div className="card-head">
                  <div>
                    <p className="eyebrow">State Machine</p>
                    <h3>Lifecycle</h3>
                  </div>
                </div>

                {['OPEN', 'INVESTIGATING', 'RESOLVED', 'CLOSED'].map((state) => (
                  <div
                    key={state}
                    className={`timeline-step ${selectedIncident.status === state ? 'current' : ''}`}
                  >
                    <span></span>
                    <div>
                      <strong>{state}</strong>
                      <p>
                        {state === 'OPEN' && 'Incident created from signal burst'}
                        {state === 'INVESTIGATING' && 'Responder actively debugging'}
                        {state === 'RESOLVED' && 'Fix applied, awaiting RCA'}
                        {state === 'CLOSED' && 'RCA completed and archived'}
                      </p>
                    </div>
                  </div>
                ))}
              </section>
            </div>

            <section className="glass-card">
              <div className="card-head">
                <div>
                  <p className="eyebrow">NoSQL Audit Sink</p>
                  <h3>Raw Signals</h3>
                </div>
                <span className="chip">{rawSignals.length} records loaded</span>
              </div>

              <div className="signal-grid">
                {rawSignals.map((signal) => (
                  <div className="signal-card" key={signal._id}>
                    <div className="signal-head">
                      <span className={`severity ${signal.severity.toLowerCase()}`}>
                        {signal.severity}
                      </span>
                      <small>{new Date(signal.timestamp).toLocaleString()}</small>
                    </div>
                    <strong>{signal.message}</strong>
                    <code>{JSON.stringify(signal.payload)}</code>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<App />);