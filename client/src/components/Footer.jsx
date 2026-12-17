import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const linkClass = "text-sm text-muted transition-colors hover:text-ink";

function Footer() {
  const { user } = useAuth();

  return (
    <footer className="mt-20 border-t border-line bg-surface">
      <div className="container-page grid grid-cols-1 gap-10 py-12 md:grid-cols-[1.6fr_1fr_1fr]">
        <div>
          <img src="/logo.svg" alt="NearAIIMS" className="h-8 w-auto" />
          <p className="mt-4 max-w-xs text-sm text-muted">
            Short stays for patients and families visiting AIIMS Raipur, from
            owners who live nearby.
          </p>
        </div>

        <nav aria-label="Explore">
          <h2 className="font-display text-base">Explore</h2>
          <ul className="mt-3 flex flex-col gap-2">
            <li>
              <Link to="/properties" className={linkClass}>
                Browse stays
              </Link>
            </li>
            <li>
              <Link to="/add-property" className={linkClass}>
                List your place
              </Link>
            </li>
          </ul>
        </nav>

        <nav aria-label="Account">
          <h2 className="font-display text-base">Account</h2>
          <ul className="mt-3 flex flex-col gap-2">
            {user ? (
              <li>
                <Link to="/dashboard" className={linkClass}>
                  My dashboard
                </Link>
              </li>
            ) : (
              <>
                <li>
                  <Link to="/login" className={linkClass}>
                    Log in
                  </Link>
                </li>
                <li>
                  <Link to="/register" className={linkClass}>
                    Sign up
                  </Link>
                </li>
              </>
            )}
          </ul>
        </nav>
      </div>

      <div className="border-t border-line">
        <div className="container-page flex flex-col gap-1 py-5 text-[0.8125rem] text-muted sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} NearAIIMS</p>
          <p>An independent service, not affiliated with AIIMS Raipur.</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
