import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ThemeToggle } from "../context/ThemeContext";
import { Banner } from "../components/ui";

const BENEFITS = [
  ["Reservations", "Book suites, see confirmation codes and cancel before arrival."],
  ["One invoice trail", "Every stay, service and payment itemised in one place."],
  ["Requests", "Room service, laundry, spa, transfers and wake-up calls."],
  ["Preferences", "Bed, floor, temperature and dietary notes saved to your profile."],
];

const GUEST_LIST = [
  "Guests managing stays and invoices.",
  "Staff handling reception, keys and billing.",
  "Housekeeping and maintenance teams.",
  "Managers reviewing reports and analytics.",
];

export default function Auth({ mode = "login" }) {
  const isLogin = mode === "login";
  const { login, register, user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get("next") || "/dashboard";

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    gdprConsent: false,
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [registered, setRegistered] = useState(false);

  useEffect(() => {
    if (user && !registered) navigate(next, { replace: true });
  }, [user, navigate, next, registered]);

  const update = (key) => (event) =>
    setForm((prev) => ({
      ...prev,
      [key]: event.target.type === "checkbox" ? event.target.checked : event.target.value,
    }));

  const onSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setBusy(true);

    try {
      if (isLogin) {
        await login(form.email.trim(), form.password);
        navigate(next, { replace: true });
      } else {
        if (!form.gdprConsent) {
          throw new Error("Data processing consent zaroori hai — checkbox tick karein.");
        }
        await register({
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          password: form.password,
          gdprConsent: true,
          dataProcessingPurposes: { marketing: false, analytics: true, thirdPartySharing: false },
        });
        setRegistered(true);
        await login(form.email.trim(), form.password);
        // Give the user a moment to read the "remember your credentials" notice.
        setTimeout(() => navigate(next, { replace: true }), 2600);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <div className="auth__art" aria-hidden="true">
        <img src="/images/suite.jpg" alt="" />
        <div className="auth__art-inner">
          <Link to="/" className="brand">
            <span className="brand__mark">LS</span>
            <span>
              LuxuryStay
              <small>Hospitality</small>
            </span>
          </Link>

          <div>
            <span className="eyebrow">Member access</span>
            <h2 style={{ fontSize: "clamp(2rem, 3.2vw, 2.9rem)", maxWidth: "18ch" }}>
              One login for stays, keys and billing.
            </h2>
            <p style={{ color: "#c8c2b5", maxWidth: "40ch" }}>
              Guests manage reservations and invoices. Staff land on the same dashboard with the tools
              their role allows — reception, housekeeping, management.
            </p>

            <ul className="detail-list" style={{ marginTop: 10, maxWidth: 420 }}>
              {GUEST_LIST.map((item) => (
                <li key={item} style={{ borderColor: "rgba(255,255,255,0.16)" }}>
                  <span style={{ color: "#b8b2a5", letterSpacing: 0, textTransform: "none", fontSize: "0.85rem" }}>
                    {item}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="toolbar">
            <span className="pill pill--gold">Secure · JWT sessions</span>
            <span className="pill" style={{ color: "#d8d2c5" }}>GDPR ready</span>
          </div>
        </div>
      </div>

      <div className="auth__panel">
        <div className="toolbar" style={{ justifyContent: "space-between", marginBottom: 18 }}>
          <Link to="/" className="eyebrow" style={{ textDecoration: "none", margin: 0 }}>
            ← Back to LuxuryStay
          </Link>
          <ThemeToggle />
        </div>

        <h1 style={{ fontSize: "clamp(1.9rem, 3.2vw, 2.7rem)", marginBottom: 8 }}>
          {isLogin ? "Welcome back" : "Create your account"}
        </h1>
        <p className="form-note">
          {isLogin
            ? "Apne credentials daalein — guest aur staff dono yahin se sign in karte hain."
            : "Guest account banayein, phir suites book karein aur services request karein."}
        </p>

        <form className="auth__form" onSubmit={onSubmit}>
          {registered ? (
            <div className="form-success" style={{ marginBottom: 12 }}>
              Account created successfully. Please remember your email and password for future
              sign-ins: <strong>{form.email}</strong>.
            </div>
          ) : null}
          {error ? <div className="form-error">{error}</div> : null}

          {!isLogin ? (
            <>
              <div className="field">
                <label htmlFor="fullName">Full name</label>
                <input
                  id="fullName"
                  className="input"
                  type="text"
                  autoComplete="name"
                  placeholder="Ayesha Khan"
                  value={form.fullName}
                  onChange={update("fullName")}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="phone">Phone (optional)</label>
                <input
                  id="phone"
                  className="input"
                  type="tel"
                  autoComplete="tel"
                  placeholder="0300 1234567"
                  value={form.phone}
                  onChange={update("phone")}
                />
              </div>
            </>
          ) : null}

          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              className="input"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={update("email")}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              className="input"
              type="password"
              autoComplete={isLogin ? "current-password" : "new-password"}
              placeholder="At least 8 characters"
              minLength={8}
              value={form.password}
              onChange={update("password")}
              required
            />
          </div>

          {!isLogin ? (
            <label className="check">
              <input type="checkbox" checked={form.gdprConsent} onChange={update("gdprConsent")} />
              <span>
                I consent to LuxuryStay processing my data to manage my stay, in line with GDPR. I can
                export or erase my data anytime from my profile.
              </span>
            </label>
          ) : null}

          <button type="submit" className="btn" disabled={busy}>
            {busy ? "Please wait…" : isLogin ? "Sign in" : "Create account"}
          </button>

          <p className="form-note" style={{ margin: 0 }}>
            {isLogin ? (
              <>
                Naya account? <Link to="/register">Register karein</Link>
              </>
            ) : (
              <>
                Pehle se account hai? <Link to="/login">Sign in</Link>
              </>
            )}
          </p>
        </form>

        <div className="auth__aside">
          <h3 style={{ fontSize: "1rem", marginBottom: 4 }}>What the account unlocks</h3>
          <ul className="detail-list">
            {BENEFITS.map(([label, copy]) => (
              <li key={label}>
                <span>{label}</span>
                <span style={{ fontWeight: 400, maxWidth: "26ch" }}>{copy}</span>
              </li>
            ))}
          </ul>
        </div>

        {isLogin ? (
          <div style={{ marginTop: 20 }}>
            <Banner>
              Staff login: admin seed ke liye backend me <code>server/scripts/createAdmin.js</code>{" "}
              chalayein, phir wahi email/password yahan use karein.
            </Banner>
          </div>
        ) : null}
      </div>
    </div>
  );
}
