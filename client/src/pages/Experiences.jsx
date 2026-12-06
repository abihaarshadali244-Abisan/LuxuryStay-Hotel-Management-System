import { Link } from "react-router-dom";
import Reveal from "../components/Reveal";
import Hero from "../components/Hero";
import Tilt from "../components/TiltCard";
import { Banner } from "../components/ui";

const experiences = [
  { icon: "✦", title: "Private dining", copy: "Chef's table for two, plated in your suite at midnight if you wish. Menus change with the morning catch.", detail: "In-suite or at the chef's counter. Reservations open 48 hours ahead, wine pairing optional." },
  { icon: "◈", title: "Spa & hammam", copy: "Gold-mosaic pools, candlelit rituals and a resident therapist who keeps your notes between visits.", detail: "Six treatment rooms, hammam, sauna and a couples suite. Open 09:00–22:00 daily." },
  { icon: "❖", title: "Chauffeur fleet", copy: "Airport transfers in a silent electric saloon, waiting curbside before your flight lands.", detail: "Complimentary one-way transfer per stay; additional trips on request." },
  { icon: "✧", title: "Concierge desk", copy: "Tickets, tables, boats and last-minute gifts — one message and it is arranged, day or night.", detail: "Reachable by WhatsApp, in-app chat or the room phone, 24 hours." },
  { icon: "◍", title: "Rooftop pool", copy: "Heated water, skyline seating and attendants who remember how you take your coffee.", detail: "Heated to 30°C year-round; poolside service until sunset." },
  { icon: "✶", title: "Family wing", copy: "Connecting suites, cots and a children's menu the kitchen can serve at any hour.", detail: "Cots and high chairs complimentary; kids club open 10:00–18:00." },
  { icon: "₫", title: "Rooftop bar", copy: "Skyline seating, a short cocktail list and a view that earns its keep at sunset.", detail: "Open 17:00–01:00; reservations recommended on weekends." },
  { icon: "Hôtel", title: "In-suite breakfast", copy: "Breakfast when you wake, not when the buffet opens — plated in your suite.", detail: "Included with every rate; choose from the full menu or the signature tray." },
];

export default function Experiences() {
  return (
    <>
      <Hero />

      <section className="section" style={{ paddingTop: 0, paddingBottom: 40 }}>
        <div className="container">
          <Reveal>
            <span className="eyebrow">Experiences</span>
            <h1 className="display" style={{ maxWidth: "20ch" }}>
              Everything, arranged <em className="gradient-text">before you ask</em>.
            </h1>
            <p className="lead" style={{ marginTop: 16, maxWidth: "62ch" }}>
              Request any of these from your dashboard — the concierge desk confirms in minutes and the
              charge lands on your room account. No queues, no forms, just a message.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="section section--tight" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="tiles">
            {experiences.map((item, index) => (
              <Reveal key={item.title} delay={(index % 4) * 70}>
                <Tilt max={6} lift={6} className="tile">
                  <div className="tile__icon" aria-hidden="true">{item.icon}</div>
                  <h3>{item.title}</h3>
                  <p>{item.copy}</p>
                  <p style={{ marginTop: 10, fontSize: "0.86rem", color: "var(--muted)" }}>{item.detail}</p>
                </Tilt>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container grid-2 grid-2--even">
          <Reveal>
            <div className="panel">
              <div className="panel__head">
                <div>
                  <h3>How to book an experience</h3>
                  <small>Three steps, no paperwork</small>
                </div>
              </div>
              <ul className="detail-list">
                <li><span>1. Sign in</span><span style={{ fontWeight: 400 }}>Create an account or sign in to your guest dashboard.</span></li>
                <li><span>2. Request</span><span style={{ fontWeight: 400 }}>Pick the experience, time and party size from the dashboard.</span></li>
                <li><span>3. Confirm</span><span style={{ fontWeight: 400 }}>Concierge confirms within 15 minutes; the charge lands on your room account.</span></li>
              </ul>
            </div>
          </Reveal>

          <Reveal delay={90}>
            <div className="panel">
              <div className="panel__head">
                <div>
                  <h3>Good to know</h3>
                  <small>Applied to every request</small>
                </div>
              </div>
              <ul className="feature-list" style={{ margin: 0 }}>
                <li>Most experiences can be arranged same-day with 2 hours' notice.</li>
                <li>Charges are added to your room invoice and settled at check-out.</li>
                <li>Cancellations are free up to 2 hours before the booking.</li>
                <li>Children are welcome on most experiences; ask the concierge.</li>
              </ul>
              <div style={{ marginTop: 18 }}>
                <Link to="/rooms" className="btn">Reserve a suite</Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container">
          <Reveal>
            <div className="cta-band">
              <span className="eyebrow" style={{ justifyContent: "center" }}>Your next stay</span>
              <h2>Arrive as a guest. Leave as a regular.</h2>
              <p>
                Create an account to book suites, request experiences and keep every invoice in one
                place.
              </p>
              <div className="hero__actions" style={{ justifyContent: "center", marginTop: 24 }}>
                <Link to="/register" className="btn">Create your account</Link>
                <Link to="/login" className="btn btn--ghost">Sign in</Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
