import { Link } from "react-router-dom";
import Reveal from "../components/Reveal";
import Hero from "../components/Hero";
import Tilt from "../components/TiltCard";

const values = [
  { icon: "✓", title: "Three-step inspection", copy: "Every suite is checked three times before arrival: housekeeping, supervisor, front desk." },
  { icon: "⚑", title: "Response in 15 minutes", copy: "Service requests and maintenance tickets are acknowledged by staff within fifteen minutes." },
  { icon: "☾", title: "Night manager on duty", copy: "A duty manager stays on property through the night for late arrivals and urgent requests." },
  { icon: "◈", title: "One system of record", copy: "Bookings, room keys, invoices and housekeeping all live in a single hotel management system." },
];

const team = [
  { name: "Aisha Khan", role: "General Manager", bio: "Fifteen years across Karachi and Dubai properties; believes the best service is invisible." },
  { name: "Omar Farooq", role: "Executive Chef", bio: "Coastal menus that change with the morning catch; one Michelin star, zero ego." },
  { name: "Sara Malik", role: "Head of Housekeeping", bio: "Runs the three-step inspection that every suite passes before a guest arrives." },
  { name: "Bilal Ahmed", role: "Concierge Lead", bio: "Tickets, tables, boats and last-minute gifts — arranged before you ask." },
];

export default function About() {
  return (
    <>
      <Hero />

      <section className="section" style={{ paddingTop: 0, paddingBottom: 40 }}>
        <div className="container">
          <Reveal>
            <span className="eyebrow">Our story</span>
            <h1 className="display" style={{ maxWidth: "22ch" }}>
              Quiet luxury, <em className="gradient-text">measured in details</em>.
            </h1>
            <p className="lead" style={{ marginTop: 16, maxWidth: "62ch" }}>
              We built LuxuryStay around a simple idea: the best service is the kind you never have to
              ask for. Rooms are dressed in stone, linen and brass. Breakfast arrives when you wake,
              not when the buffet opens.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="section section--tight" style={{ paddingTop: 0 }}>
        <div className="container split">
          <Reveal>
            <p className="lead">
              Behind the scenes the property runs on one hotel management system — reservations, room
              keys, housekeeping and invoices all speak to each other, so the front desk never has to
              ask you twice.
            </p>
            <ul className="feature-list">
              <li>Every suite inspected three times before you arrive.</li>
              <li>One team across reception, housekeeping and dining.</li>
              <li>Bookings, keys and billing handled on a single system.</li>
              <li>Night manager on property until breakfast service.</li>
            </ul>
            <Link to="/rooms" className="btn btn--ghost">See availability</Link>
          </Reveal>

          <Reveal delay={130}>
            <div className="split__media">
              <img src="/images/spa.jpg" alt="LuxuryStay spa pool" loading="lazy" />
              <div className="split__badge">
                <b>4.9</b>
                <span>Guest rating</span>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <Reveal className="section-head">
            <div>
              <span className="eyebrow">Our standards</span>
              <h2>The promises behind every stay</h2>
            </div>
            <p>
              Service standards are published, tracked and reviewed by the duty manager every week.
            </p>
          </Reveal>

          <div className="tiles">
            {values.map((item, index) => (
              <Reveal key={item.title} delay={(index % 4) * 70}>
                <div className="tile">
                  <div className="tile__icon" aria-hidden="true">{item.icon}</div>
                  <h3>{item.title}</h3>
                  <p>{item.copy}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container">
          <Reveal className="section-head">
            <div>
              <span className="eyebrow">The team</span>
              <h2>People who make it happen</h2>
            </div>
          </Reveal>

          <div className="tiles">
            {team.map((member, index) => (
              <Reveal key={member.name} delay={(index % 4) * 70}>
                <Tilt max={6} lift={6} className="tile">
                  <div className="tile__icon" aria-hidden="true">👤</div>
                  <h3>{member.name}</h3>
                  <p style={{ fontWeight: 600, color: "var(--gold, #c9a227)", marginBottom: 6 }}>{member.role}</p>
                  <p>{member.bio}</p>
                </Tilt>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container">
          <Reveal>
            <div className="cta-band">
              <span className="eyebrow" style={{ justifyContent: "center" }}>Your next stay</span>
              <h2>Arrive as a guest. Leave as a regular.</h2>
              <p>
                Create an account to book suites, request services and keep every invoice in one place.
              </p>
              <div className="hero__actions" style={{ justifyContent: "center", marginTop: 24 }}>
                <Link to="/rooms" className="btn">View suites</Link>
                <Link to="/contact" className="btn btn--ghost">Get in touch</Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
