import { useRef } from 'react';
import { SERVICES, SEVERITIES, STATUSES } from '../utils/constants.js';
import { MAX_SEARCH_LENGTH } from '../utils/filters.js';

const DROPDOWNS = [
  { key: 'severity', label: 'Severity', options: SEVERITIES },
  { key: 'status', label: 'Status', options: STATUSES },
  { key: 'service', label: 'Service', options: SERVICES },
];

function FilterBar({ filters, searchValue, onFilterChange, onSearchChange, onClear, showClear }) {
  const searchRef = useRef(null);

  // The Clear button hides itself once clicked, so move focus to the search box
  // instead of letting it fall back to the top of the page.
  const handleClear = () => {
    onClear();
    searchRef.current?.focus();
  };

  return (
    <div className="filter-bar">
      <div className="form-group filter-search">
        <label htmlFor="filter-search">Search</label>
        <input
          id="filter-search"
          ref={searchRef}
          type="search"
          placeholder="Search title or description"
          value={searchValue}
          maxLength={MAX_SEARCH_LENGTH}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

      {DROPDOWNS.map(({ key, label, options }) => (
        <div className="form-group" key={key}>
          <label htmlFor={`filter-${key}`}>{label}</label>
          <select
            id={`filter-${key}`}
            value={filters[key]}
            onChange={(e) => onFilterChange(key, e.target.value)}
          >
            <option value="">All</option>
            {options.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
      ))}

      <div className="filter-checkbox">
        <input
          id="filter-unresolved"
          type="checkbox"
          checked={filters.unresolved === true}
          onChange={(e) => onFilterChange('unresolved', e.target.checked)}
        />
        <label htmlFor="filter-unresolved">Unresolved only</label>
      </div>

      {showClear && (
        <button type="button" className="btn btn-secondary filter-clear" onClick={handleClear}>
          Clear filters
        </button>
      )}
    </div>
  );
}

export default FilterBar;
