import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ThemeToggle } from "../context/ThemeContext";
import { initials } from "../api";

const links = [
  { to: "/", label: "Home", end: true },
  { to: "/rooms", label: "Suites" },
  { to: "/experiences", label: "Experiences" },
  { to: "/about", label: "About Us" },
  { to: "/contact", label: "Contact" },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const [stuck, setStuck] = useState(false);
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setStuck(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.hash]);

  return (
    <header className={`nav ${stuck ? "is-stuck" : ""} ${location.pathname === "/" ? "nav--over-hero" : ""}`}>
      <div className="container nav__inner">
        <Link to="/" className="brand" aria-label="LuxuryStay home">
          <span className="brand__mark">LS</span>
          <span>
            LuxuryStay
            <small>Hospitality</small>
          </span>
        </Link>

        <nav className={`nav__links ${open ? "is-open" : ""}`} aria-label="Primary">
          {links.map((link) =>
            link.to.startsWith("/#") ? (
              <a key={link.label} href={link.to}>
                {link.label}
              </a>
            ) : (
              <NavLink key={link.label} to={link.to} end={link.end}>
                {link.label}
              </NavLink>
            ),
          )}

          <div className="nav__mobile-actions">
            {user ? (
              <>
                <Link to="/rooms" className="btn btn--sm">
                  Book a stay
                </Link>
                <button type="button" className="btn btn--sm" onClick={logout}>
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn--sm btn--signin">
                  Sign in
                </Link>
                <Link to="/rooms" className="btn btn--sm">
                  Book a stay
                </Link>
              </>
            )}
          </div>
        </nav>

        <div className="nav__actions">
          <ThemeToggle compact />
          {user ? (
            <>
              {user.role === "admin" && (
                <Link
                  to="/dashboard"
                  className="btn btn--ghost btn--sm"
                  title={`${user.fullName} · ${user.role}`}
                >
                  <span className="avatar" style={{ width: 26, height: 26, fontSize: "0.62rem" }}>
                    {initials(user.fullName)}
                  </span>
                  Dashboard
                </Link>
              )}
              <Link to="/rooms" className="btn btn--sm">
                Book a stay
              </Link>
              <button type="button" className="btn btn--sm" onClick={logout}>
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn--sm btn--signin">
                Sign in
              </Link>
              <Link to="/rooms" className="btn btn--sm">
                Book a stay
              </Link>
            </>
          )}

          <button
            type="button"
            className="nav__toggle"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? "✕" : "☰"}
          </button>
        </div>
      </div>
    </header>
  );
}
