import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getIncidents } from '../api/incidentApi.js';
import FilterBar from '../components/FilterBar.jsx';
import IncidentCard from '../components/IncidentCard.jsx';
import useDebouncedValue from '../hooks/useDebouncedValue.js';
import { hasActiveFilters, readFilters, writeFilters } from '../utils/filters.js';
import { formatCount } from '../utils/format.js';

const SEARCH_DEBOUNCE_MS = 300;

function IncidentList() {
  // The URL query string is the source of truth for the filters.
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = useMemo(() => readFilters(searchParams), [searchParams]);
  const filterKey = writeFilters(filters).toString();
  const filtersActive = hasActiveFilters(filters);

  // The search box has its own state so typing feels instant; the URL is
  // updated once typing pauses.
  const [searchInput, setSearchInput] = useState(filters.search);
  const debouncedSearch = useDebouncedValue(searchInput, SEARCH_DEBOUNCE_MS);
  const lastWrittenSearch = useRef(null);

  // Debounced search -> URL. `replace` keeps Back from stepping through keystrokes.
  useEffect(() => {
    const search = debouncedSearch.trim();
    if (search === filters.search.trim()) return;
    lastWrittenSearch.current = search;
    setSearchParams(writeFilters({ ...filters, search }), { replace: true });
    // Runs only when the debounced text changes; `filters` is read at that moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  // URL -> search box, when the URL changes from outside the box (Back/Forward).
  useEffect(() => {
    if (lastWrittenSearch.current === filters.search) {
      lastWrittenSearch.current = null; // our own write; the box already shows it
      return;
    }
    setSearchInput(filters.search);
  }, [filters.search]);

  const [state, setState] = useState({ status: 'loading', incidents: [], error: '' });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let current = true; // ignore responses from superseded requests
    setState((prev) => ({ ...prev, status: 'loading', error: '' }));

    getIncidents(filters)
      .then((incidents) => {
        if (current) setState({ status: 'success', incidents, error: '' });
      })
      .catch((err) => {
        if (current) setState({ status: 'error', incidents: [], error: err.message });
      });

    return () => {
      current = false;
    };
    // filterKey captures every filter value; reloadKey drives Retry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey, reloadKey]);

  const handleFilterChange = (key, value) => {
    setSearchParams(writeFilters({ ...filters, [key]: value, search: searchInput }));
  };

  const clearFilters = () => {
    lastWrittenSearch.current = null;
    setSearchInput('');
    setSearchParams(new URLSearchParams());
  };

  const { status, incidents, error } = state;

  return (
    <section>
      <div className="page-header">
        <div>
          <h1>Incidents</h1>
          {status === 'success' && (
            <p className="muted page-subtitle">{formatCount(incidents.length, 'incident')}</p>
          )}
        </div>
        <Link to="/new" className="btn">
          Report Incident
        </Link>
      </div>

      <FilterBar
        filters={filters}
        searchValue={searchInput}
        onFilterChange={handleFilterChange}
        onSearchChange={setSearchInput}
        onClear={clearFilters}
        showClear={filtersActive || searchInput.trim() !== ''}
      />

      {status === 'loading' && <p className="state-message muted">Loading incidents…</p>}

      {status === 'error' && (
        <div className="error state-error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-secondary" onClick={() => setReloadKey((k) => k + 1)}>
            Retry
          </button>
        </div>
      )}

      {status === 'success' && incidents.length === 0 && (
        <div className="card empty-state">
          {filtersActive ? (
            <>
              <p>No incidents match your filters.</p>
              <button type="button" className="btn btn-secondary" onClick={clearFilters}>
                Clear filters
              </button>
            </>
          ) : (
            <>
              <p>No incidents found.</p>
              <Link to="/new" className="btn">
                Report the first incident
              </Link>
            </>
          )}
        </div>
      )}

      {status === 'success' && incidents.length > 0 && (
        <ul className="incident-list">
          {incidents.map((incident) => (
            <li key={incident._id}>
              <IncidentCard incident={incident} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default IncidentList;
