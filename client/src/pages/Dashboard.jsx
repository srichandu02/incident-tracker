import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getStats } from '../api/incidentApi.js';
import StatBars from '../components/StatBars.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import { serviceRows, severityRows, statusRows, summaryCards } from '../utils/stats.js';

const formatTime = (date) => date.toLocaleTimeString(undefined, { timeStyle: 'short' });

function Dashboard() {
  useDocumentTitle('Dashboard');
  // `stats` is kept while refreshing, so the numbers don't flash away.
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let current = true; // ignore responses from superseded requests
    setLoading(true);
    setError('');

    getStats()
      .then((data) => {
        if (!current) return;
        setStats(data);
        setUpdatedAt(new Date());
        setLoading(false);
      })
      .catch((err) => {
        if (!current) return;
        setError(err.message);
        setLoading(false);
      });

    return () => {
      current = false;
    };
  }, [reloadKey]);

  const reload = () => setReloadKey((k) => k + 1);

  const errorBox = error && (
    <div className="error state-error form-error" role="alert">
      <span>{error}</span>
      <button type="button" className="btn btn-secondary" onClick={reload} disabled={loading}>
        Retry
      </button>
    </div>
  );

  return (
    <section>
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          {updatedAt && <p className="muted page-subtitle">Updated {formatTime(updatedAt)}</p>}
        </div>
        <button type="button" className="btn btn-secondary" onClick={reload} disabled={loading}>
          {loading && stats ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      {errorBox}

      {!stats && loading && <p className="state-message muted">Loading dashboard…</p>}

      {stats && stats.total === 0 && (
        <div className="card empty-state">
          <p>No incidents yet.</p>
          <Link to="/new" className="btn">
            Report the first incident
          </Link>
        </div>
      )}

      {stats && stats.total > 0 && (
        <>
          <div className="summary-cards">
            {summaryCards(stats).map((card) => {
              const className = `card summary-card summary-${card.key}`;
              const content = (
                <>
                  <span className="summary-label">{card.label}</span>
                  <span className="summary-value">{card.value}</span>
                  {card.hint && <span className="summary-hint muted">{card.hint}</span>}
                </>
              );
              return card.to ? (
                <Link key={card.key} to={card.to} className={`${className} summary-card-link`}>
                  {content}
                </Link>
              ) : (
                <div key={card.key} className={className}>
                  {content}
                </div>
              );
            })}
          </div>

          <div className="stat-grid">
            <StatBars
              title="Unresolved by severity"
              rows={severityRows(stats.bySeverity)}
              colorClass={(row) => `bar-${row.key}`}
            />
            <StatBars
              title="By status"
              rows={statusRows(stats.byStatus)}
              colorClass={(row) => `bar-${row.key}`}
            />
            <StatBars
              title="Incidents by service"
              rows={serviceRows(stats.byService)}
              colorClass={() => 'bar-service'}
            />
          </div>
        </>
      )}
    </section>
  );
}

export default Dashboard;
