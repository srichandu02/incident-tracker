import { Link, NavLink } from 'react-router-dom';

const linkClass = ({ isActive }) => (isActive ? 'nav-link active' : 'nav-link');

function Navbar() {
  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">
          Incident Tracker
        </Link>
        <nav className="nav-links">
          <NavLink to="/" end className={linkClass}>
            Incidents
          </NavLink>
          <NavLink to="/new" className={linkClass}>
            Report Incident
          </NavLink>
          <NavLink to="/dashboard" className={linkClass}>
            Dashboard
          </NavLink>
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
