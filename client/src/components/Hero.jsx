import { Link } from "react-router-dom";
import Hero3D from "./Hero3D";
import Reveal from "./Reveal";

export default function Hero() {
  return (
    <section className="hero" id="top">
      <Hero3D />

      <div className="container">
        <Reveal className="hero__content">
          <span className="eyebrow">LuxuryStay Hospitality · Est. 2004</span>
          <h1>
            Stay where the <em className="gradient-text">city slows down</em>.
          </h1>
          <p className="lead">
            Twelve addresses, one standard. Suites with skyline windows, a gold-mosaic spa and a
            concierge who already knows your name — book in seconds, arrive to quiet.
          </p>

          <div className="hero__actions">
            <Link to="/rooms" className="btn">
              Explore suites
            </Link>
            <Link to="/register" className="btn btn--ghost">
              Create an account
            </Link>
          </div>

          <div className="hero__stats">
            <div className="hero__stat">
              <b>12</b>
              <span>Destinations</span>
            </div>
            <div className="hero__stat">
              <b>158</b>
              <span>Suites &amp; rooms</span>
            </div>
            <div className="hero__stat">
              <b>4.9</b>
              <span>Guest rating</span>
            </div>
          </div>
        </Reveal>
      </div>

      <div className="hero__scroll" aria-hidden="true">
        Scroll
        <i />
      </div>
    </section>
  );
}