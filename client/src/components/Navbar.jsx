import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Menu, X, LogOut } from "lucide-react";
import api from "../api/axios.js";
import { useAuth } from "../context/AuthContext.jsx";

// desktop links: the current page gets a darker colour and a brand underline
const desktopLink = ({ isActive }) =>
  `flex h-full items-center border-b-2 text-[0.9375rem] font-medium transition-colors ${
    isActive
      ? "border-brand text-ink"
      : "border-transparent text-muted hover:text-ink"
  }`;

// mobile links: big tap targets
const mobileLink = ({ isActive }) =>
  `flex min-h-12 items-center rounded-xl px-3 text-base font-medium ${
    isActive ? "bg-mist text-brand" : "text-ink hover:bg-surface"
  }`;

function Navbar() {
  const { user, setUser, loading } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);
  const firstName = user?.name?.split(" ")[0];
  const initial = user?.name?.charAt(0).toUpperCase();

  async function handleLogout() {
    try {
      await api.post("/api/auth/logout", {});
      setUser(null);
      navigate("/");
    } catch (err) {
      console.error("Logout failed:", err);
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-white/85 backdrop-blur-md">
      <div className="container-page flex h-[68px] items-center justify-between">
        <Link to="/" onClick={closeMenu} className="flex items-center">
          <img src="/logo.svg" alt="NearAIIMS" className="h-9 w-auto" />
        </Link>

        {/* ---------- desktop ---------- */}
        <nav
          aria-label="Main"
          className="ml-10 hidden h-full flex-1 items-center gap-8 md:flex"
        >
          <NavLink to="/properties" className={desktopLink}>
            Browse stays
          </NavLink>
          <NavLink to="/add-property" className={desktopLink}>
            List your place
          </NavLink>
          {user && (
            <NavLink to="/dashboard" className={desktopLink}>
              Dashboard
            </NavLink>
          )}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {loading ? (
            <span className="skeleton h-9 w-36" aria-hidden="true" />
          ) : user ? (
            <>
              <span className="mr-1 flex items-center gap-2.5">
                <span
                  className="grid h-9 w-9 place-items-center rounded-full bg-mist font-display text-sm font-semibold text-brand"
                  aria-hidden="true"
                >
                  {initial}
                </span>
                <span className="text-sm font-medium text-ink">
                  {firstName}
                </span>
              </span>
              <button onClick={handleLogout} className="btn btn-ghost btn-sm">
                <LogOut size={16} />
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">
                Log in
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Sign up
              </Link>
            </>
          )}
        </div>

        {/* ---------- mobile toggle ---------- */}
        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className="-mr-2 grid h-11 w-11 place-items-center rounded-xl text-ink hover:bg-surface md:hidden"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
        >
          {menuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* ---------- mobile panel: floats over the page instead of pushing it ---------- */}
      {menuOpen && (
        <div
          id="mobile-menu"
          className="absolute inset-x-0 top-full border-b border-line bg-white shadow-float md:hidden"
        >
          <nav
            aria-label="Mobile"
            className="container-page flex flex-col gap-1 py-3"
          >
            <NavLink
              to="/properties"
              onClick={closeMenu}
              className={mobileLink}
            >
              Browse stays
            </NavLink>
            <NavLink
              to="/add-property"
              onClick={closeMenu}
              className={mobileLink}
            >
              List your place
            </NavLink>
            {user && (
              <NavLink
                to="/dashboard"
                onClick={closeMenu}
                className={mobileLink}
              >
                Dashboard
              </NavLink>
            )}

            <div className="mt-2 flex flex-col gap-2 border-t border-line pt-4 pb-1">
              {loading ? null : user ? (
                <>
                  <p className="px-3 text-sm text-muted">
                    Signed in as{" "}
                    <span className="font-medium text-ink">{user.name}</span>
                  </p>
                  <button
                    onClick={() => {
                      closeMenu();
                      handleLogout();
                    }}
                    className="btn btn-outline"
                  >
                    <LogOut size={16} />
                    Log out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={closeMenu}
                    className="btn btn-outline"
                  >
                    Log in
                  </Link>
                  <Link
                    to="/register"
                    onClick={closeMenu}
                    className="btn btn-primary"
                  >
                    Sign up
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

export default Navbar;
