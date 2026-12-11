import { Link } from 'react-router-dom';

function NotFound() {
  return (
    <section className="not-found">
      <h1>404</h1>
      <p className="muted">The page you are looking for does not exist.</p>
      <Link to="/" className="btn">
        Back to Incidents
      </Link>
    </section>
  );
}

export default NotFound;
