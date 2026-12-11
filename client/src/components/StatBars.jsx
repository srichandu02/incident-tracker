import { Link } from 'react-router-dom';
import { formatCount } from '../utils/format.js';

// A titled list of clickable rows, each with a CSS bar sized by `row.percent`.
function StatBars({ title, rows, colorClass, emptyText = 'No data yet.' }) {
  return (
    <section className="card stat-section">
      <h2>{title}</h2>
      {rows.length === 0 ? (
        <p className="muted">{emptyText}</p>
      ) : (
        <ul className="stat-bars">
          {rows.map((row) => (
            <li key={row.key}>
              <Link
                to={row.to}
                className="stat-row"
                aria-label={`${row.label}: ${formatCount(row.count, 'incident')}`}
              >
                <span className="stat-label">{row.label}</span>
                <span className="stat-track" aria-hidden="true">
                  <span
                    className={`stat-fill ${colorClass ? colorClass(row) : ''}`}
                    style={{ width: `${row.percent}%` }}
                  />
                </span>
                <span className="stat-count">{row.count}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default StatBars;
