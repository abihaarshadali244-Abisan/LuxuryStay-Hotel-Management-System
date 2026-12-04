import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="footer" id="contact">
      <div className="container">
        <div className="footer__grid">
          <div>
            <Link to="/" className="brand" style={{ marginBottom: 16 }}>
              <span className="brand__mark">LS</span>
              <span>
                LuxuryStay
                <small>Hospitality</small>
              </span>
            </Link>
            <p style={{ maxWidth: "32ch", fontSize: "0.9rem", color: "var(--muted)" }}>
              A high-end hotel chain built on quiet luxury — suites, signature dining and service
              that remembers your name.
            </p>
            <div className="toolbar" style={{ marginTop: 18 }}>
              <span className="pill pill--gold">Est. 2004</span>
              <span className="pill">12 destinations</span>
            </div>
          </div>

          <div>
            <h4>Stay</h4>
            <ul>
              <li><Link to="/rooms">Suites &amp; rooms</Link></li>
              <li><a href="/#experiences">Experiences</a></li>
              <li><a href="/#dining">Dining</a></li>
              <li><Link to="/dashboard">Guest dashboard</Link></li>
            </ul>
          </div>

          <div>
            <h4>Resort</h4>
            <ul>
              <li><a href="/#about">Our story</a></li>
              <li><a href="/#contact">Contact</a></li>
              <li><a href="/#contact">Careers</a></li>
              <li><a href="/#contact">Accessibility</a></li>
            </ul>
          </div>

          <div>
            <h4>Reservations</h4>
            <ul>
              <li>+92 21 5555 0100</li>
              <li>stay@luxurystay.com</li>
              <li>1 Marina Boulevard, Karachi</li>
              <li>Concierge · 24 hours</li>
            </ul>
          </div>
        </div>

        <div className="footer__bottom">
          <span>© {new Date().getFullYear()} LuxuryStay Hospitality. All rights reserved.</span>
          <span>Crafted with care · Privacy · Terms</span>
        </div>
      </div>
    </footer>
  );
}
