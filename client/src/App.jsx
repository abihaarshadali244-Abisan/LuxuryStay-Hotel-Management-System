import { Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import Rooms from "./pages/Rooms";
import Experiences from "./pages/Experiences";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Reviews from "./pages/Reviews";
import InfoPage from "./pages/InfoPage";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import { Loader } from "./components/ui";
import { useAuth } from "./context/AuthContext";

function SiteLayout() {
  return (
    <>
      <Navbar />
      <Outlet />
      <Footer />
    </>
  );
}

function RequireAdmin({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <Loader label="Checking your session" />;
  if (!user) {
    const next = encodeURIComponent(location.pathname);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  if (user.role !== "admin") return <Navigate to="/" replace />;

  return children;
}

function NotFound() {
  return (
    <section className="section" style={{ paddingTop: 180, textAlign: "center", minHeight: "70svh" }}>
      <div className="container">
        <span className="eyebrow" style={{ justifyContent: "center" }}>404</span>
        <h1 className="display">This corridor does not exist.</h1>
        <p className="lead" style={{ margin: "0 auto 26px" }}>
          Page jo aap dhoond rahe hain wo nahi mila. Home par wapas chalein ya suites dekhein.
        </p>
        <div className="hero__actions" style={{ justifyContent: "center" }}>
          <a className="btn" href="/">Back home</a>
          <a className="btn btn--ghost" href="/rooms">View suites</a>
        </div>
      </div>
    </section>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/rooms" element={<Rooms />} />
        <Route path="/experiences" element={<Experiences />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/reviews" element={<Reviews />} />
        <Route path="/privacy" element={<InfoPage kind="privacy" />} />
        <Route path="/terms" element={<InfoPage kind="terms" />} />
        <Route path="/careers" element={<InfoPage kind="careers" />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route path="/login" element={<Auth mode="login" />} />
      <Route path="/register" element={<Auth mode="register" />} />

      <Route
        path="/dashboard"
        element={
          <RequireAdmin>
            <Dashboard />
          </RequireAdmin>
        }
      />
    </Routes>
  );
}
