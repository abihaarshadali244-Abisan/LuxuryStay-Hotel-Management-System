import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import Hero from "../components/Hero";
import Reveal from "../components/Reveal";
import { useAuth } from "../context/AuthContext";
import { Modal } from "../components/ui";
import { api, pickList } from "../api";

const ROOM_TYPES = ["Standard", "Deluxe", "Suite", "Luxury", "Presidential"];

const IMAGE_BY_TYPE = {
  Standard: "/images/deluxe.jpg",
  Deluxe: "/images/deluxe.jpg",
  Suite: "/images/suite.jpg",
  Luxury: "/images/suite.jpg",
  Presidential: "/images/hero.jpg",
};

const NAMES = [
  "Amelia Hart", "Daniyal Rehman", "Sofia Marchetti", "James Whitfield", "Ayesha Siddiqui",
  "Lucas Brennan", "Olivia Chen", "Hassan Ali", "Emma Richardson", "Noah Patel",
  "Fatima Khan", "William Brooks", "Zara Ahmed", "Daniel Cooper", "Priya Sharma",
  "Michael Torres", "Sara Malik", "Benjamin Clark", "Nadia Hussain", "Christopher Lee",
  "Amina Farooq", "Matthew Johnson", "Hira Sheikh", "Andrew Wilson", "Maryam Iqbal",
  "Robert Taylor", "Sana Tariq", "David Anderson", "Rabia Noor", "Thomas Martinez",
  "Kiran Bashir", "Richard Garcia", "Nadia Javed", "Joseph Brown", "Saima Riaz",
  "Charles Davis", "Hina Qureshi", "Daniel Miller", "Amna Yousaf", "Mark Thompson",
  "Bilal Chaudhry", "Steven White", "Sadia Imran", "Paul Harris", "Mahnoor Asif",
  "George Martin", "Rida Fatima", "Edward Jackson", "Usman Ghani", "Laura Scott",
];

const CITIES = [
  "London", "Karachi", "Milan", "Dubai", "Lahore", "Sydney", "Singapore", "New York",
  "Toronto", "Istanbul", "Paris", "Tokyo", "Doha", "Berlin", "Amsterdam", "Bangkok",
];

const COMMENTS = [
  "The quietest luxury I have felt in years. The suite felt like a private apartment, the staff remembered how I take my coffee, and the spa was an absolute sanctuary after a long flight.",
  "Check-in took ninety seconds, keys were already in my hand and dinner was waiting. This is exactly how hospitality should feel — effortless, warm and genuinely attentive.",
  "The spa alone is worth the trip. Gold mosaic, still water, and not a single sound out of place. I have already booked my return visit.",
  "From the chauffeur pickup to the turndown service, every detail was handled before I even thought to ask. A truly five-star experience from start to finish.",
  "The family wing was perfect for our children — connecting suites, a thoughtful kids menu, and staff who genuinely cared. We will be back every year.",
  "Rooftop pool at sunset, a cocktail in hand, and the city lights below. The concierge arranged everything flawlessly. Highly recommended to everyone.",
  "Breakfast arrived exactly when I woke, not when the buffet opened. Small touches like that made the whole stay feel personal and unhurried.",
  "The marble bath, blackout drapes and linen bedding made it impossible to leave the room. Housekeeping was invisible yet impeccable.",
  "Concierge secured last-minute tickets and a table at a fully booked restaurant within the hour. Service like this is rare and deeply appreciated.",
  "The dining experience was outstanding — candlelight, brass pendants, and a menu that changed with the morning catch. In-suite dining at midnight was a treat.",
  "Arrived as a guest and left feeling like a regular. The night manager personally checked on us, and the chauffeur remembered our return flight.",
  "Spotless rooms, silent corridors, and a spa pool that felt like a private retreat. Every promise on the website was delivered on.",
  "The kids club kept our children happy for hours while we enjoyed the spa. Thoughtful touches everywhere, from cots to high chairs.",
  "Airport transfer in a silent electric saloon, waiting curbside before our flight even landed. Arrival could not have been smoother.",
  "The suite's skyline windows framed the city perfectly. Woke up to a stunning view and a breakfast tray at the door. Pure bliss.",
  "Staff anticipated every need without being intrusive. The duty manager's weekly standards review clearly shows in the consistency of service.",
  "Gold-mosaic hammam, candlelit rituals, and a therapist who remembered my preferences from last year. The spa is world-class.",
  "Late check-out granted without hesitation, luggage stored, and a final coffee on the terrace. They made leaving as pleasant as arriving.",
  "The room rate included breakfast, Wi-Fi, spa access and airport transfers — exceptional value for the level of luxury delivered.",
  "Every suite inspected three times before arrival, and it shows. Not a single detail out of place throughout our entire stay.",
];

function generateSampleReviews() {
  const out = [];
  let counter = 0;
  for (const type of ROOM_TYPES) {
    for (let i = 0; i < 50; i++) {
      const name = NAMES[(counter + i) % NAMES.length];
      const city = CITIES[(counter * 3 + i) % CITIES.length];
      const comment = COMMENTS[(counter + i * 2) % COMMENTS.length];
      const r = (i + counter) % 10;
      const rating = r === 0 ? 1 : r === 1 ? 2 : r === 2 ? 3 : r < 6 ? 4 : 5;
      // spread review dates from 2015 up to now (not a single year)
      const daysAgo = (i * 37 + (counter * 13) + (type.charCodeAt(0) * 11)) % 4200;
      const phone = `+92 3${(10 + ((counter + i) % 9))} ${String(1000000 + ((counter * 7 + i * 13) % 9000000)).padStart(7, "0")}`;
      const numberOfGuests = ((i + counter) % 4) + 1;
      const createdAt = new Date(Date.now() - daysAgo * 86400000).toISOString();
      out.push({
        _id: `sample-${type}-${i}`,
        user: { fullName: name, email: `${name.toLowerCase().replace(/\s+/g, ".")}@example.com`, phone, avatar: `https://i.pravatar.cc/80?u=${encodeURIComponent(name)}` },
        room: {
          roomType: type,
          roomNumber: `${type[0]}${100 + i}`,
          images: [IMAGE_BY_TYPE[type]],
        },
        rating,
        comment,
        category: "Room",
        phone,
        numberOfGuests,
        checkInDate: new Date(Date.now() - (daysAgo + 3) * 86400000).toISOString(),
        checkOutDate: new Date(Date.now() - daysAgo * 86400000).toISOString(),
        createdAt,
      });
      counter++;
    }
  }
  return out;
}

const SAMPLE_REVIEWS = generateSampleReviews();

export default function Reviews() {
  const { user } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formMsg, setFormMsg] = useState("");
  const [form, setForm] = useState({
    roomType: "",
    rating: 5,
    comment: "",
    category: "Room",
    phone: "",
    numberOfGuests: 1,
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api("/reviews");
        const list = pickList(res, ["reviews"]);
        if (!cancelled) setReviews(list.length ? list : []);
      } catch {
        /* fall back to samples */
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Merge real reviews with sample reviews, ensuring at least 50 per room type.
  const merged = useMemo(() => {
    const real = reviews || [];
    const byType = {};
    for (const r of real) {
      const t = r.room?.roomType || r.roomType || r.category || "Hotel";
      byType[t] = byType[t] || [];
      byType[t].push(r);
    }
    const samplesByType = {};
    for (const s of SAMPLE_REVIEWS) {
      const t = s.room?.roomType || "Hotel";
      samplesByType[t] = samplesByType[t] || [];
      samplesByType[t].push(s);
    }
    const result = [...real];
    for (const type of ROOM_TYPES) {
      const have = (byType[type] || []).length;
      const need = Math.max(0, 50 - have);
      if (need > 0) {
        const pool = samplesByType[type] || [];
        // avoid duplicate sample ids already present
        const existingIds = new Set(result.map((r) => r._id));
        let added = 0;
        for (const s of pool) {
          if (added >= need) break;
          if (existingIds.has(s._id)) continue;
          result.push(s);
          existingIds.add(s._id);
          added++;
        }
      }
    }
    // sort newest first
    result.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    return result;
  }, [reviews]);

  const filtered = useMemo(() => {
    if (filter === "All") return merged;
    return merged.filter((r) => (r.room?.roomType || r.roomType || r.category) === filter);
  }, [merged, filter]);

  // counts per type
  const counts = useMemo(() => {
    const c = { All: merged.length };
    for (const t of ROOM_TYPES) c[t] = merged.filter((r) => (r.room?.roomType || r.roomType || r.category) === t).length;
    return c;
  }, [merged]);

  const submitReview = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormMsg("");
    try {
      await api("/reviews", {
        method: "POST",
        body: {
          roomType: form.roomType,
          rating: Number(form.rating),
          comment: form.comment,
          category: form.category,
          phone: form.phone,
          numberOfGuests: Number(form.numberOfGuests) || 1,
        },
      });
      setFormMsg("Thank you! Your review has been submitted.");
      setForm({ roomType: "", rating: 5, comment: "", category: "Room", phone: "", numberOfGuests: 1 });
      // reload reviews
      const res = await api("/reviews");
      const list = pickList(res, ["reviews"]);
      setReviews(list.length ? list : []);
    } catch (err) {
      setFormMsg(err.message || "Failed to submit review.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Hero />

      <section className="section" style={{ paddingTop: 0, paddingBottom: 40 }}>
        <div className="container">
          <Reveal className="section-head">
            <div>
              <span className="eyebrow">Guest words</span>
              <h2>All notes from recent stays</h2>
            </div>
            <p>
              Every review left by our guests — across rooms, service and staff. Each card shows the
              guest's name, photo, rating, room type and the year of their stay.
            </p>

          </Reveal>

          {/* filter pills */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 24 }}>
            {["All", ...ROOM_TYPES].map((t) => (
              <button
                key={t}
                onClick={() => setFilter(t)}
                className={filter === t ? "btn btn--sm" : "btn btn--ghost btn--sm"}
                style={{ textTransform: "none", letterSpacing: "0.04em" }}
              >
                {t} ({counts[t] || 0})
              </button>
            ))}
          </div>

          <div
            className="panel"
            style={{ marginBottom: 24, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}
          >
            <div>
              <h3 style={{ margin: 0, fontSize: "1.1rem" }}>Share your experience</h3>
              <p style={{ margin: "4px 0 0", color: "var(--muted)", fontSize: "0.85rem" }}>
                Choose the room you stayed in, rate your stay and tell other guests how it went.
              </p>
            </div>
            {user ? (
              <button
                type="button"
                className="btn btn--sm"
                onClick={() => {
                  setFormMsg("");
                  setShowForm(true);
                }}
              >
                Write a review
              </button>
            ) : (
              <Link to="/login" className="btn btn--ghost btn--sm">Sign in to review</Link>
            )}
          </div>

          {user && showForm && (
            <Modal
              title="Write a review"
              subtitle={user.fullName ? `${user.fullName}${user.email ? ` · ${user.email}` : ""}` : "Your stay with us"}
              onClose={() => setShowForm(false)}
            >
              <form onSubmit={submitReview} style={{ display: "grid", gap: 12 }}>
                <label className="field">
                  <span>Room type you stayed in</span>
                  <select
                    className="select"
                    value={form.roomType}
                    onChange={(e) => setForm((f) => ({ ...f, roomType: e.target.value }))}
                    required
                  >
                    <option value="">Select a room type…</option>
                    {ROOM_TYPES.map((type) => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </label>

                <div className="field--row">
                  <label className="field">
                    <span>How was your stay?</span>
                    <select
                      className="select"
                      value={form.rating}
                      onChange={(e) => setForm((f) => ({ ...f, rating: e.target.value }))}
                    >
                      <option value={5}>5 — Excellent</option>
                      <option value={4}>4 — Good</option>
                      <option value={3}>3 — Average</option>
                      <option value={2}>2 — Poor</option>
                      <option value={1}>1 — Bad</option>
                    </select>
                  </label>
                  <label className="field">
                    <span>Review about</span>
                    <select
                      className="select"
                      value={form.category}
                      onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                    >
                      {["Room", "Hotel", "Service", "Staff"].map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="field">
                  <span>Your review</span>
                  <textarea
                    className="textarea"
                    rows={4}
                    value={form.comment}
                    onChange={(e) => setForm((f) => ({ ...f, comment: e.target.value }))}
                    placeholder="Tell us what you loved and what could be better…"
                    required
                  />
                </label>

                <div className="field--row">
                  <label className="field">
                    <span>Phone</span>
                    <input
                      className="input"
                      value={form.phone}
                      onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                      placeholder="+92 300 1234567"
                    />
                  </label>
                  <label className="field">
                    <span>How many people stayed?</span>
                    <div className="number-stepper">
                      <input
                        type="number"
                        min={1}
                        max={20}
                        className="input number-stepper__input"
                        value={form.numberOfGuests}
                        onChange={(e) => setForm((f) => ({ ...f, numberOfGuests: e.target.value }))}
                        required
                      />
                      <div className="number-stepper__buttons" aria-hidden="true">
                        <button
                          type="button"
                          className="number-stepper__btn"
                          style={{ color: "var(--text)" }}
                          onClick={() =>
                            setForm((f) => ({
                              ...f,
                              numberOfGuests: Math.min(20, (Number(f.numberOfGuests) || 1) + 1),
                            }))
                          }
                        >
                          ▲
                        </button>
                        <button
                          type="button"
                          className="number-stepper__btn"
                          style={{ color: "var(--text)" }}
                          onClick={() =>
                            setForm((f) => ({
                              ...f,
                              numberOfGuests: Math.max(1, (Number(f.numberOfGuests) || 1) - 1),
                            }))
                          }
                        >
                          ▼
                        </button>
                      </div>
                    </div>
                  </label>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                  <button type="submit" className="btn btn--sm" disabled={submitting}>
                    {submitting ? "Submitting…" : "Submit review"}
                  </button>
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => setShowForm(false)}>
                    Cancel
                  </button>
                  {formMsg && <p style={{ color: "var(--muted)", fontSize: "0.85rem", margin: 0 }}>{formMsg}</p>}
                </div>
              </form>
            </Modal>
          )}

          {loading && reviews.length === 0 ? (
            <p style={{ color: "var(--muted)" }}>Loading reviews…</p>
          ) : filtered.length === 0 ? (
            <p style={{ color: "var(--muted)" }}>No reviews yet. Be the first to leave one.</p>
          ) : (
            <div className="quotes">
              {filtered.map((review, index) => {
                const roomType = review.room?.roomType || review.roomType || review.category || "Hotel";
                const year = review.createdAt ? new Date(review.createdAt).getFullYear() : "";
                const name = review.user?.fullName || "Guest";
                const avatar = review.user?.avatar || "";
                const initials = name.split(" ").map((p) => p[0]).join("").slice(0, 2);
                return (
                  <Reveal key={review._id} delay={(index % 3) * 90}>
                    <div className="quote">
                      <div className="quote__stars" aria-label={`${review.rating} out of 5`}>
                        {"★".repeat(review.rating)}
                        {"☆".repeat(5 - review.rating)}
                      </div>
                      <blockquote>“{review.comment}”</blockquote>
                      <div className="quote__who">
                        <span className="avatar" style={{ overflow: "hidden", padding: 0 }}>
                          {avatar ? (
                            <img
                              src={avatar}
                              alt={name}
                              style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }}
                              onError={(e) => { e.currentTarget.style.display = "none"; }}
                            />
                          ) : (
                            initials
                          )}
                        </span>
                        <span style={{ minWidth: 0 }}>
                          <strong style={{ color: "var(--text)", display: "block" }}>{name}</strong>
                          <span style={{ display: "block", fontSize: "0.72rem", color: "var(--gold)" }}>
                            {"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}
                          </span>
                          <span style={{ display: "block", fontSize: "0.72rem", color: "var(--muted)" }}>
                            {roomType}{year ? ` · ${year}` : ""}
                          </span>
                        </span>
                      </div>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </>
  );
}