import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Hero3D from "../components/Hero3D";
import Reveal from "../components/Reveal";
import Tilt from "../components/TiltCard";
import { AnimatedNumber } from "../components/ui";
import { api, formatMoney, pickList } from "../api";

const FALLBACK_SUITES = [
  {
    _id: "fallback-suite",
    roomType: "Suite",
    roomNumber: "PH-01",
    pricePerNight: 42000,
    capacity: 3,
    image: "/images/suite.jpg",
    blurb: "Skyline suite with a private lounge and marble bath.",
  },
  {
    _id: "fallback-deluxe",
    roomType: "Deluxe",
    roomNumber: "DL-08",
    pricePerNight: 26000,
    capacity: 2,
    image: "/images/deluxe.jpg",
    blurb: "Warm walnut, brass sconces and a bed you will not want to leave.",
  },
  {
    _id: "fallback-luxury",
    roomType: "Luxury",
    roomNumber: "LX-03",
    pricePerNight: 58000,
    capacity: 4,
    image: "/images/hero.jpg",
    blurb: "Corner residence with a plunge pool and butler service.",
  },
];

const IMAGE_BY_TYPE = {
  Standard: "/images/deluxe.jpg",
  Deluxe: "/images/deluxe.jpg",
  Suite: "/images/suite.jpg",
  Luxury: "/images/suite.jpg",
  Presidential: "/images/hero.jpg",
};

const experiences = [
  { icon: "✦", title: "Private dining", copy: "Chef's table for two, plated in your suite at midnight if you wish. Menus change with the morning catch." },
  { icon: "◈", title: "Spa & hammam", copy: "Gold-mosaic pools, candlelit rituals and a resident therapist who keeps your notes between visits." },
  { icon: "❖", title: "Chauffeur fleet", copy: "Airport transfers in a silent electric saloon, waiting curbside before your flight lands." },
  { icon: "✧", title: "Concierge desk", copy: "Tickets, tables, boats and last-minute gifts — one message and it is arranged, day or night." },
  { icon: "◍", title: "Rooftop pool", copy: "Heated water, skyline seating and attendants who remember how you take your coffee." },
  { icon: "✶", title: "Family wing", copy: "Connecting suites, cots and a children's menu the kitchen can serve at any hour." },
];

const standards = [
  { icon: "✓", title: "Three-step inspection", copy: "Every suite is checked three times before arrival: housekeeping, supervisor, front desk." },
  { icon: "⚑", title: "Response in 15 minutes", copy: "Service requests and maintenance tickets are acknowledged by staff within fifteen minutes." },
  { icon: "☾", title: "Night manager on duty", copy: "A duty manager stays on property through the night for late arrivals and urgent requests." },
  { icon: "◈", title: "One system of record", copy: "Bookings, room keys, invoices and housekeeping all live in a single hotel management system." },
];

const locations = [
  { city: "Karachi", area: "Marina Boulevard", rooms: 58, note: "Seafront suites, rooftop bar and the largest spa in the group." },
  { city: "Lahore", area: "Gulberg Gardens", rooms: 64, note: "Garden wings, private courtyards and a members' library." },
  { city: "Islamabad", area: "Blue Area", rooms: 36, note: "Hill-facing residences and a quiet, adults-only floor." },
];

const faqs = [
  {
    q: "How do I make a reservation?",
    a: "Open Suites, pick a room and choose your dates. Guests can book directly from the website; reception can also create a reservation on your behalf. Every booking returns a confirmation code that works across the front desk and your dashboard.",
  },
  {
    q: "What is included in the room rate?",
    a: "Breakfast, Wi-Fi, the spa pool and gym, and one airport transfer each way. Invoices list room charges, requested services and the hotel tax rate separately so the breakdown is always visible.",
  },
  {
    q: "Can I manage my stay online?",
    a: "Yes — create an account and your dashboard shows reservations, invoices and stay preferences. You can request services such as laundry, spa or a wake-up call, and cancel a booking before check-in.",
  },
  {
    q: "How are my details handled?",
    a: "Guest data is processed only for managing your stay. You can export a copy of your data or erase your account at any time from your profile, in line with GDPR.",
  },
  {
    q: "Do staff see the same systems?",
    a: "Staff sign in to the same dashboard with the tools their role allows: reception handles check-in and billing, housekeeping sees cleaning tasks, and managers get reports and analytics.",
  },
];

export default function Home() {
  const [suites, setSuites] = useState([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api("/rooms?limit=3");
        const list = pickList(res, ["rooms"]);
        if (!cancelled && list.length) setSuites(list.slice(0, 3));
      } catch {
        /* the curated selection below carries the page */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const cards = suites.length ? suites : FALLBACK_SUITES;
  const isLive = suites.length > 0;

  return (
    <>
      <section className="hero" id="top">
        <div className="hero__bg" aria-hidden="true">
          <img src="/images/hero.jpg" alt="" />
        </div>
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

      <div className="marquee" aria-hidden="true">
        <div className="marquee__track">
          {[0, 1].map((copy) => (
            <span key={copy} style={{ display: "inline-flex", gap: 54 }}>
              {["Private suites", "Signature dining", "Gold-mosaic spa", "24h concierge", "Chauffeur fleet", "Rooftop pool"].map(
                (item) => (
                  <span key={`${copy}-${item}`}>{item}</span>
                ),
              )}
            </span>
          ))}
        </div>
      </div>

      <section className="section" id="signature">
        <div className="container">
          <Reveal className="section-head">
            <div>
              <span className="eyebrow">Signature collection</span>
              <h2>Rooms with a point of view</h2>
            </div>
            <p>
              {isLive
                ? "These three are live from the hotel's room inventory right now — availability and rates update as the front desk works."
                : "A short selection from the collection. Live inventory, availability and rates sit behind each room."}
            </p>
            <Link to="/rooms" className="btn btn--ghost btn--sm">
              View all suites
            </Link>
          </Reveal>

          <div className="rooms-grid">
            {cards.map((room, index) => (
              <Reveal key={room._id} delay={index * 100}>
                <Tilt className="room-card">
                  <div className="room-card__media">
                    <img
                      src={room.image || IMAGE_BY_TYPE[room.roomType] || "/images/deluxe.jpg"}
                      alt={`${room.roomType} room`}
                      loading="lazy"
                    />
                    <span className="room-card__price">
                      {room.pricePerNight ? `${formatMoney(room.pricePerNight)} / night` : "On request"}
                    </span>
                    {room.status ? (
                      <span className="room-card__status">
                        <span className={`pill ${room.status === "Available" ? "pill--ok" : "pill--warn"}`}>
                          {room.status}
                        </span>
                      </span>
                    ) : null}
                  </div>
                  <div className="room-card__body">
                    <h3>
                      {room.roomType} {room.roomNumber ? <span className="gold">· {room.roomNumber}</span> : null}
                    </h3>
                    <div className="room-card__meta">
                      <span>Sleeps {room.capacity || 2}</span>
                      <span>Floor {room.floor || 1}</span>
                      <span>{isLive ? "Live inventory" : "Signature stay"}</span>
                    </div>
                    <p style={{ fontSize: "0.9rem", color: "var(--muted)", marginBottom: 14 }}>
                      {room.blurb ||
                        (room.amenities?.length
                          ? room.amenities.slice(0, 4).join(" · ")
                          : "Marble bath, blackout drapes and a bed dressed in linen.")}
                    </p>
                    <div className="room-card__actions">
                      <Link to="/rooms" className="btn btn--sm">
                        Reserve
                      </Link>
                      <Link to="/rooms" className="btn btn--ghost btn--sm">
                        Details
                      </Link>
                    </div>
                  </div>
                </Tilt>
              </Reveal>
            ))}
          </div>

          <Reveal delay={120}>
            <div className="stat-strip" style={{ marginTop: 34 }}>
              <div>
                <b><AnimatedNumber value={158} /></b>
                <span>Rooms &amp; suites</span>
              </div>
              <div>
                <b><AnimatedNumber value={12} /></b>
                <span>Destinations</span>
              </div>
              <div>
                <b><AnimatedNumber value={4.9} decimals={1} /></b>
                <span>Guest rating</span>
              </div>
              <div>
                <b><AnimatedNumber value={24} suffix="h" /></b>
                <span>Concierge</span>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section section--tight" id="about">
        <div className="container split">
          <Reveal>
            <span className="eyebrow">Our story</span>
            <h2 className="display">Quiet luxury, measured in details.</h2>
            <p className="lead" style={{ marginTop: 16 }}>
              We built LuxuryStay around a simple idea: the best service is the kind you never have to
              ask for. Rooms are dressed in stone, linen and brass. Breakfast arrives when you wake,
              not when the buffet opens.
            </p>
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

      <section className="section" id="experiences">
        <div className="container">
          <Reveal className="section-head">
            <div>
              <span className="eyebrow">Experiences</span>
              <h2>Everything, arranged before you ask</h2>
            </div>
            <p>
              Request any of these from your dashboard — the concierge desk confirms in minutes and the
              charge lands on your room account.
            </p>
          </Reveal>

          <div className="tiles">
            {experiences.map((item, index) => (
              <Reveal key={item.title} delay={(index % 3) * 80}>
                <Tilt max={6} lift={6} className="tile">
                  <div className="tile__icon" aria-hidden="true">{item.icon}</div>
                  <h3>{item.title}</h3>
                  <p>{item.copy}</p>
                </Tilt>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--tight" id="dining">
        <div className="container split split--reverse">
          <Reveal delay={110}>
            <div className="split__media">
              <img src="/images/dining.jpg" alt="LuxuryStay restaurant" loading="lazy" />
              <div className="split__badge">
                <b>1</b>
                <span>Michelin star</span>
              </div>
            </div>
          </Reveal>
          <Reveal>
            <span className="eyebrow">Dining</span>
            <h2 className="display">Candlelight, brass and a menu that changes weekly.</h2>
            <p className="lead" style={{ marginTop: 16 }}>
              Our kitchen works with what the coast delivers each morning. Sit under brass pendants
              with a glass of something cold, or have the same plates sent to your suite.
            </p>
            <ul className="feature-list">
              <li>Chef's table for six, Thursday through Sunday.</li>
              <li>In-suite dining, twenty-four hours a day.</li>
              <li>Rooftop bar with skyline seating and a short cocktail list.</li>
              <li>Children's menu and high chairs in every outlet.</li>
            </ul>
            <Link to="/rooms" className="btn btn--ghost">Reserve with your stay</Link>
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
            {standards.map((item, index) => (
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

      <section className="section section--tight" id="destinations">
        <div className="container">
          <Reveal className="section-head">
            <div>
              <span className="eyebrow">Destinations</span>
              <h2>Three addresses to begin with</h2>
            </div>
            <Link to="/rooms" className="btn btn--ghost btn--sm">Check availability</Link>
          </Reveal>

          <div className="tiles">
            {locations.map((location, index) => (
              <Reveal key={location.city} delay={index * 90}>
                <div className="tile">
                  <div className="tile__icon" aria-hidden="true">◈</div>
                  <h3>{location.city}</h3>
                  <p>{location.area}</p>
                  <div className="detail-list" style={{ marginTop: 14 }}>
                    <li>
                      <span>Rooms</span>
                      <span>{location.rooms}</span>
                    </li>
                    <li>
                      <span>Note</span>
                      <span style={{ fontWeight: 400 }}>{location.note}</span>
                    </li>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <Reveal className="section-head">
            <div>
              <span className="eyebrow">Guest words</span>
              <h2>Notes from recent stays</h2>
            </div>
          </Reveal>

          <div className="quotes">
            {[
              { name: "Amelia Hart", city: "London", quote: "The quietest luxury I have felt in years. The suite felt like a private apartment, and the staff remembered how I take my coffee.", stars: 5 },
              { name: "Daniyal Rehman", city: "Karachi", quote: "Check-in took ninety seconds, keys were already in my hand and dinner was waiting. This is how hospitality should feel.", stars: 5 },
              { name: "Sofia Marchetti", city: "Milan", quote: "The spa alone is worth the trip. Gold mosaic, still water, and not a single sound out of place.", stars: 5 },
            ].map((review, index) => (
              <Reveal key={review.name} delay={index * 90}>
                <div className="quote">
                  <div className="quote__stars" aria-label={`${review.stars} out of 5`}>
                    {"★".repeat(review.stars)}
                  </div>
                  <blockquote>“{review.quote}”</blockquote>
                  <div className="quote__who">
                    <span className="avatar">{review.name.split(" ").map((part) => part[0]).join("")}</span>
                    <span>
                      <strong style={{ color: "var(--text)", display: "block" }}>{review.name}</strong>
                      {review.city}
                    </span>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--tight" id="faq">
        <div className="container split">
          <Reveal>
            <span className="eyebrow">Good to know</span>
            <h2 className="display">Questions, answered.</h2>
            <p className="lead" style={{ marginTop: 14 }}>
              Still unsure about something? The concierge desk replies within one working hour, day or
              night.
            </p>
            <div className="note-grid" style={{ marginTop: 22 }}>
              <div className="note">
                <strong>Reservations</strong>
                +92 21 5555 0100 · daily, 24 hours
              </div>
              <div className="note">
                <strong>Concierge</strong>
                stay@luxurystay.com · replies in 1 hour
              </div>
            </div>
          </Reveal>

          <Reveal delay={110}>
            <div className="faq">
              {faqs.map((item) => (
                <details key={item.q}>
                  <summary>{item.q}</summary>
                  <p>{item.a}</p>
                </details>
              ))}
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
                Create an account to book suites, request services and keep every invoice in one place
                — or sign in to the staff dashboard if you are part of the team.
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
