import { Link } from "react-router-dom";

function NotFound() {
  return (
    <div className="container-page py-24 text-center md:py-32">
      <p
        className="font-display text-6xl font-semibold text-brand md:text-7xl"
        aria-hidden="true"
      >
        404
      </p>
      <h1 className="mt-4 text-3xl sm:text-4xl">Page not found</h1>
      <p className="mx-auto mt-3 max-w-md text-muted">
        The page you are looking for does not exist or has moved.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/" className="btn btn-primary">
          Go home
        </Link>
        <Link to="/properties" className="btn btn-outline">
          Browse stays
        </Link>
      </div>
    </div>
  );
}

export default NotFound;
