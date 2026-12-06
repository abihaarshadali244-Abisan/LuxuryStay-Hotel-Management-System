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
            <p style={{ maxWidth: "32ch", fontSize: "0.9rem", color: "#fcfaf6" }}>
              A high-end hotel chain built on quiet luxury — suites, signature dining and service
              that remembers your name.
            </p>
            <div className="toolbar" style={{ marginTop: 18 }}>
              <span className="pill pill--gold">Est. 2004</span>
              <span className="pill">12 destinations</span>
            </div>
          </div>

          <div>
            <h4 style={{ fontWeight: 700, fontSize: "14px" }}>Stay</h4>
            <ul>
              <li><Link to="/rooms">Suites &amp; rooms</Link></li>
              <li><Link to="/experiences">Experiences</Link></li>
              <li><Link to="/about">About Us</Link></li>
              <li><Link to="/contact">Contact</Link></li>
            </ul>
          </div>

          <div>
            <h4 style={{ fontWeight: 700, fontSize: "14px" }}>Resort</h4>
            <ul>
              <li><Link to="/reviews">Reviews</Link></li>
              <li><Link to="/careers">Careers</Link></li>
              <li><Link to="/privacy">Privacy policy</Link></li>
              <li><Link to="/terms">Terms &amp; conditions</Link></li>
            </ul>
          </div>

          <div>
            <h4 style={{ fontWeight: 700, fontSize: "14px" }}>Reservations</h4>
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
          <span>
            Crafted with care · <Link to="/privacy">Privacy</Link> · <Link to="/terms">Terms</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
