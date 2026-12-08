import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Reveal from "../components/Reveal";
import Hero from "../components/Hero";
import Tilt from "../components/TiltCard";
import { Banner, Drawer, Empty, Loader, Modal, StatusPill } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { api, formatMoney, getToken, pickList } from "../api";

const IMAGE_BY_TYPE = {
  Standard: "/images/standard-room.jpg",
  Deluxe: "/images/deluxe-room.jpg",
  Luxury: "/images/luxury-bedroom.jpg",
};

const TYPES = ["All", "Standard", "Deluxe", "Luxury"];

// Older seeded rooms point every type at the same stock photo. Those paths are
// ignored so each type shows its own photography; custom uploads still win.
const LEGACY_IMAGES = new Set(["/images/deluxe.jpg", "/images/suite.jpg", "/images/hero.jpg"]);

const ROOM_PROFILES = {
  Standard: {
    blurb: "Queen bed, marble bath and a quiet writing desk.",
    description:
      "A calm, well-ordered room with a queen bed, a writing desk and a marble bathroom. Blackout drapes, a mini bar and city views make it an easy base for a short stay.",
    gallery: [
      { src: "/images/standard-room.jpg", label: "Bedroom" },
      { src: "/images/marble-bath.jpg", label: "Bathroom" },
    ],
    highlights: ["Queen bed", "Marble bathroom", "City view", "Work desk"],
  },
  Deluxe: {
    blurb: "King bed, private balcony and a deep tub over the skyline.",
    description:
      "More space, a king bed and a balcony over the skyline. The deluxe room adds a bathtub, a lounge chair by the window and a deeper wardrobe for longer stays.",
    gallery: [
      { src: "/images/deluxe-room.jpg", label: "Bedroom" },
      { src: "/images/marble-bath.jpg", label: "Bathroom" },
    ],
    highlights: ["King bed", "Private balcony", "Bathtub", "Skyline view"],
  },
    Luxury: {
    blurb: "Two bedrooms, a private lounge and a mini kitchen with butler service.",
    description:
      "Our largest residence: two bedrooms, a private lounge and a mini kitchen with an espresso machine and wine fridge. Butler service, panoramic views, a jacuzzi and lounge access come with every Luxury stay.",
    gallery: [
      { src: "/images/luxury-bedroom.jpg", label: "Master bedroom" },
      { src: "/images/suite.jpg", label: "Second bedroom" },
      { src: "/images/luxury-living.jpg", label: "Private lounge" },
      { src: "/images/luxury-kitchen.jpg", label: "Mini kitchen" },
      { src: "/images/marble-bath.jpg", label: "Bathroom" },
    ],
    highlights: ["Two bedrooms", "Private lounge", "Mini kitchen", "Jacuzzi & butler", "Panoramic view"],
  },
};

const profileFor = (type) => ROOM_PROFILES[type] || null;

const galleryFor = (room) => {
  if (!room) return [];
  const profile = profileFor(room.roomType);
  const custom = (room.images || []).filter((src) => src && !LEGACY_IMAGES.has(src));
  const typeGallery = profile ? profile.gallery.map((item) => item.src) : [];
  const labels = new Map(profile ? profile.gallery.map((item) => [item.src, item.label]) : []);
  const sources = [...new Set([...custom, ...typeGallery])];
  if (!sources.length) {
    const fallback = room.images?.[0] || IMAGE_BY_TYPE[room.roomType] || "/images/deluxe.jpg";
    return [{ src: fallback, label: "Room" }];
  }
  return sources.map((src) => ({ src, label: labels.get(src) || "Room" }));
};

const cardImage = (room) => {
  const gallery = galleryFor(room);
  if (gallery.length) {
    // Select a different image per room based on room number for variety
    const idx = Math.abs(room.roomNumber?.split('').reduce((sum, ch) => sum + ch.charCodeAt(0), 0) || 0) % gallery.length;
    return gallery[idx].src;
  }
  return "/images/deluxe.jpg";
};

const ADDONS = [
  { name: "Breakfast", price: 1500, desc: "Daily breakfast for all guests" },
  { name: "Lunch", price: 2500, desc: "Lunch at the restaurant" },
  { name: "Dinner", price: 3500, desc: "Dinner / chef's table" },
  { name: "Spa", price: 4000, desc: "Spa access & one treatment", pass: true },
  { name: "Gym", price: 1000, desc: "Gym & fitness access", pass: true },
  { name: "Kids area", price: 1200, desc: "Kids play area access", pass: true },
];

// Spa / Gym / Kids area ask for the names of the people using the pass and the
// days they will visit; the hotel issues one printed ID per pass.
const PASS_NAME_LABEL = {
  Spa: "Guest names (comma separated)",
  Gym: "Guest names (comma separated)",
  "Kids area": "Kid names (comma separated)",
};

const PASS_NAME_PLACEHOLDER = {
  Spa: "e.g. Ali, Sara",
  Gym: "e.g. Ahmed, Bilal",
  "Kids area": "e.g. Zara, Hamza",
};

const splitNames = (value) =>
  String(value || "")
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);

const todayISO = () => new Date().toISOString().slice(0, 10);
const tomorrowISO = () => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return date.toISOString().slice(0, 10);
};

const POLICIES = [
  ["Check-in", "From 14:00 · passport or ID required"],
  ["Check-out", "Until 12:00 · late check-out on request"],
  ["Cancellation", "Free until 48 hours before arrival"],
  ["Payment", "Card on arrival, or on the invoice for corporate stays"],
  ["Children", "Cots free · extra bed charged per night"],
  ["Smoking", "Non-smoking suites; terrace smoking permitted"],
];

const STEPS = [
  { title: "Choose your suite", copy: "Filter by type, rate or availability. Each card shows live housekeeping status from the hotel system." },
  { title: "Pick your dates", copy: "The reservation dialog estimates the total from the nightly rate before you submit anything." },
  { title: "Receive confirmation", copy: "A confirmation code is generated immediately; reception can adjust the room later if needed." },
  { title: "Check in and collect keys", copy: "At the desk, check-in marks the room occupied, issues a room key and starts the stay." },
];

export default function Rooms() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [type, setType] = useState("All");
  const [sort, setSort] = useState("price-asc");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [detailRoom, setDetailRoom] = useState(null);
  const [detailPhoto, setDetailPhoto] = useState(0);

  const [bookingRoom, setBookingRoom] = useState(null);
  const [selectedAddons, setSelectedAddons] = useState([]);
  const [passDetails, setPassDetails] = useState({});
  const [form, setForm] = useState({
    checkInDate: todayISO(),
    checkOutDate: tomorrowISO(),
    adults: 2,
    children: 0,
    specialRequests: "",
  });
  const [bookingError, setBookingError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [bookingConfirm, setBookingConfirm] = useState(null);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api("/rooms?limit=60");
      setRooms(pickList(res, ["rooms"]));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(
    () =>
      rooms
        .filter((room) => {
          if (type !== "All" && room.roomType !== type) return false;
          if (availableOnly && room.status !== "Available") return false;
          // Filter out Suite type entirely
          if (room.roomType === "Suite") return false;
          return true;
        })
        .sort((a, b) => {
          if (sort === "price-asc") return Number(a.pricePerNight) - Number(b.pricePerNight);
          if (sort === "price-desc") return Number(b.pricePerNight) - Number(a.pricePerNight);
          if (sort === "floor") return Number(a.floor) - Number(b.floor);
          if (sort === "capacity") return Number(b.capacity) - Number(a.capacity);
          return 0;
        }),
    [rooms, type, sort, availableOnly],
  );

  const openDetails = (room) => {
    setDetailPhoto(0);
    setDetailRoom(room);
  };

  const openBooking = (room) => {
    if (!user) {
      navigate(`/login?next=${encodeURIComponent("/rooms")}`);
      return;
    }
    setDetailRoom(null);
    setBookingError("");
    setBookingConfirm(null);
    setSelectedAddons([]);
    setPassDetails({});
    setBookingRoom(room);
  };

  const nights = useMemo(() => {
    const start = new Date(form.checkInDate);
    const end = new Date(form.checkOutDate);
    const diff = Math.round((end - start) / 86400000);
    return Number.isFinite(diff) && diff > 0 ? diff : 0;
  }, [form.checkInDate, form.checkOutDate]);

  // Every date inside the stay, offered as visit days for Spa / Gym / Kids area.
  const stayDays = useMemo(() => {
    if (!form.checkInDate || !form.checkOutDate) return [];
    const start = new Date(form.checkInDate);
    const end = new Date(form.checkOutDate);
    const days = [];
    for (let day = new Date(start); day < end; day.setDate(day.getDate() + 1)) {
      const copy = new Date(day);
      days.push({
        iso: copy.toISOString().slice(0, 10),
        label: copy.toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short" }),
      });
    }
    return days;
  }, [form.checkInDate, form.checkOutDate]);

  const toggleAddon = (addon) => {
    const active = selectedAddons.some((item) => item.name === addon.name);

    if (active) {
      setSelectedAddons((prev) => prev.filter((item) => item.name !== addon.name));
      setPassDetails((prev) => {
        const next = { ...prev };
        delete next[addon.name];
        return next;
      });
      return;
    }

    setSelectedAddons((prev) => [...prev, addon]);
    if (addon.pass) {
      setPassDetails((prev) => ({
        ...prev,
        [addon.name]: prev[addon.name] || {
          names: "",
          days: form.checkInDate ? [form.checkInDate] : [],
        },
      }));
    }
  };

  const updatePass = (name, patch) =>
    setPassDetails((prev) => ({ ...prev, [name]: { ...(prev[name] || {}), ...patch } }));

  const togglePassDay = (name, iso) =>
    setPassDetails((prev) => {
      const current = prev[name] || { names: "", days: [] };
      const days = current.days.includes(iso)
        ? current.days.filter((day) => day !== iso)
        : [...current.days, iso].sort();
      return { ...prev, [name]: { ...current, days } };
    });

  const maxAdults = 2;
  const maxChildren = bookingRoom?.roomType === "Luxury" ? 2 : 3;
  const addonsPerNight = selectedAddons.reduce((sum, item) => sum + Number(item.price || 0), 0);
  const addonsTotal = addonsPerNight * (nights > 0 ? nights : 0);
  const estimate = bookingRoom ? nights * Number(bookingRoom.pricePerNight || 0) + addonsTotal : 0;
  const tax = Math.round(estimate * 0.1);

  const submitBooking = async (event) => {
    event.preventDefault();
    if (!bookingRoom) return;

    if (nights <= 0) {
      setBookingError("Check-out date check-in ke baad honi chahiye.");
      return;
    }

    const adultsNum = Number(form.adults) || 1;
    const childrenNum = Number(form.children) || 0;
    if (adultsNum > maxAdults) {
      setBookingError(`Maximum ${maxAdults} adults allowed in a ${bookingRoom.roomType} room.`);
      return;
    }
    if (childrenNum > maxChildren) {
      setBookingError(`Maximum ${maxChildren} children allowed in a ${bookingRoom.roomType} room.`);
      return;
    }

    const passAddons = selectedAddons.filter((item) => item.pass);
    for (const addon of passAddons) {
      const details = passDetails[addon.name] || { names: "", days: [] };
      if (!splitNames(details.names).length) {
        setBookingError(`${addon.name}: please enter the name(s) of the people using the pass.`);
        return;
      }
      if (!details.days?.length) {
        setBookingError(`${addon.name}: please select at least one visit day.`);
        return;
      }
    }

    setSubmitting(true);
    setBookingError("");
    try {
      const res = await api("/bookings", {
        method: "POST",
        body: {
          room: bookingRoom._id,
          checkInDate: form.checkInDate,
          checkOutDate: form.checkOutDate,
          adults: Number(form.adults) || 1,
          children: Number(form.children) || 0,
          specialRequests: form.specialRequests,
          addons: selectedAddons.map((item) => ({ name: item.name, price: item.price })),
          experiences: passAddons.map((item) => ({
            type: item.name,
            names: splitNames(passDetails[item.name]?.names),
            days: passDetails[item.name]?.days || [],
          })),
        },
      });
      setBookingConfirm({
        bookingId: res?.booking?._id || res?._id || "",
        code: res?.confirmationCode || res?.booking?.confirmationCode || "",
        room: `${bookingRoom.roomType} · ${bookingRoom.roomNumber}`,
        nights,
        total: Number(res?.booking?.totalPrice) || estimate + tax,
        invoice: res?.invoice || null,
        passes: res?.booking?.experiences || [],
      });
      setBookingError("");
      load();
    } catch (err) {
      setBookingError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const downloadInvoicePdf = async () => {
    const invoice = bookingConfirm?.invoice;
    if (!invoice?._id) return;
    try {
      const res = await fetch(`/api/invoices/${invoice._id}/print`, {
        headers: { Authorization: `Bearer ${getToken()}` },
        credentials: "include",
      });
      if (!res.ok) throw new Error("The booking PDF could not be generated.");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${invoice.invoiceNumber || "booking"}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setBookingError(err.message);
    }
  };

  const detailGallery = galleryFor(detailRoom);
  const detailProfile = detailRoom ? profileFor(detailRoom.roomType) : null;
  const activePhoto =
    detailGallery[Math.min(detailPhoto, Math.max(detailGallery.length - 1, 0))] || null;

  return (
    <>
      <Hero />

      <section className="section" style={{ paddingTop: 0, paddingBottom: 40 }}>
        <div className="container">
          <Reveal>
            <span className="eyebrow">Suites &amp; rooms</span>
            <h1 className="display" style={{ maxWidth: "20ch" }}>
              Choose the room you will <em className="gradient-text">remember</em>.
            </h1>
            <p className="lead" style={{ marginTop: 16 }}>
              Live inventory from the LuxuryStay hotel management system — nightly rates, capacity,
              floor and housekeeping status update as reception and housekeeping work.
            </p>
          </Reveal>

        </div>
      </section>

      <section className="section section--tight" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="panel" style={{ marginBottom: 24 }}>
            <div className="toolbar" role="search" aria-label="Filter rooms">
              <select className="select" value={type} onChange={(event) => setType(event.target.value)} aria-label="Room type">
                {TYPES.map((item) => (
                  <option key={item} value={item}>{item === "All" ? "All room types" : item}</option>
                ))}
              </select>

              <select className="select" value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort rooms">
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
                <option value="floor">Floor: low to high</option>
                <option value="capacity">Capacity: high to low</option>
              </select>

              <label className="check" style={{ alignItems: "center" }}>
                <input
                  type="checkbox"
                  checked={availableOnly}
                  onChange={(event) => setAvailableOnly(event.target.checked)}
                />
                Available only
              </label>

              <button type="button" className="btn btn--ghost btn--sm" onClick={load}>
                Refresh
              </button>

              <span style={{ marginLeft: "auto", color: "var(--muted)", fontSize: "0.82rem" }}>
                {filtered.length} of {rooms.length} rooms shown
              </span>
            </div>
          </div>

          {error ? <div style={{ marginBottom: 18 }}><Banner tone="bad">{error}</Banner></div> : null}

          {loading ? (
            <Loader label="Loading suites" />
          ) : filtered.length === 0 ? (
            <Empty title="No rooms match these filters">
              Filters change karein, ya backend me rooms add karein (admin → dashboard → Rooms).
            </Empty>
          ) : (
            <div className="rooms-grid">
              {filtered.map((room, index) => (
                <Reveal key={room._id} delay={(index % 6) * 60}>
                  <Tilt className="room-card">
                    <div className="room-card__media">
                      <img
                        src={galleryFor(room)[index % galleryFor(room).length]?.src || IMAGE_BY_TYPE[room.roomType] || "/images/deluxe.jpg"}
                        alt={`${room.roomType} room ${room.roomNumber}`}
                        loading="lazy"
                      />
                      <span className="room-card__price">{formatMoney(room.pricePerNight)} / night</span>
                      <span className="room-card__status">
                        <StatusPill value={room.status} />
                      </span>
                    </div>
                    <div className="room-card__body">
                      <h3>
                        {room.roomType} <span className="gold">· {room.roomNumber}</span>
                      </h3>
                      <div className="room-card__meta">
                        <span>Sleeps {room.capacity}</span>
                        <span>Floor {room.floor}</span>
                        <span>{room.amenities?.length || 0} amenities</span>
                      </div>
                      <p style={{ fontSize: "0.9rem", color: "var(--muted)", marginBottom: 14 }}>
                        {profileFor(room.roomType)?.blurb ||
                          room.description ||
                          (room.amenities?.length
                            ? room.amenities.slice(0, 4).join(" · ")
                            : "Marble bath, blackout drapes and a bed dressed in linen.")}
                      </p>
                      <div className="room-card__actions">
                        <button
                          type="button"
                          className="btn btn--sm"
                          onClick={() => openBooking(room)}
                          disabled={room.status !== "Available"}
                        >
                          {room.status === "Available" ? "Reserve" : `Unavailable · ${room.status}`}
                        </button>
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          onClick={() => openDetails(room)}
                        >
                          Details
                        </button>
                      </div>
                    </div>
                  </Tilt>
                </Reveal>
              ))}
            </div>
          )}

          {!user ? (
            <p className="form-note" style={{ marginTop: 24, textAlign: "center" }}>
              <Link to="/login?next=%2Frooms">Sign in</Link> to make a reservation or{" "}
              <Link to="/register">create an account</Link>.
            </p>
          ) : null}
        </div>
      </section>

      <section className="section section--tight">
        <div className="container">
          <Reveal className="section-head">
            <div>
              <span className="eyebrow">How it works</span>
              <h2>Four steps from browsing to keys</h2>
            </div>
            <p>
              The same flow applies whether you book online or reception books on your behalf — the
              confirmation code, invoice and room key all come from one system.
            </p>
          </Reveal>

          <div className="steps">
            {STEPS.map((step) => (
              <Reveal key={step.title}>
                <div className="step">
                  <h3>{step.title}</h3>
                  <p>{step.copy}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--tight" style={{ paddingTop: 0 }}>
        <div className="container grid-2 grid-2--even">
          <Reveal>
            <div className="panel">
              <div className="panel__head">
                <div>
                  <h3>Stay policies</h3>
                  <small>Applied to every reservation</small>
                </div>
              </div>
              <ul className="detail-list">
                {POLICIES.map(([label, value]) => (
                  <li key={label}>
                    <span>{label}</span>
                    <span style={{ fontWeight: 400 }}>{value}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>

          <Reveal delay={90}>
            <div className="panel">
              <div className="panel__head">
                <div>
                  <h3>What the rate includes</h3>
                  <small>Every suite, every rate</small>
                </div>
              </div>
              <ul className="feature-list" style={{ margin: 0 }}>
                <li>Breakfast for the number of guests on the booking.</li>
                <li>Wi-Fi, spa pool, gym and one airport transfer each way.</li>
                <li>Daily housekeeping and turndown on request.</li>
                <li>Invoice with itemised room charges, services and tax.</li>
              </ul>
            </div>
          </Reveal>
        </div>
      </section>

      {detailRoom ? (
        <Drawer
          title={`${detailRoom.roomType} · ${detailRoom.roomNumber}`}
          subtitle={`${formatMoney(detailRoom.pricePerNight)} per night · sleeps ${detailRoom.capacity}`}
          onClose={() => setDetailRoom(null)}
        >
          <div className="room-gallery">
            <div className="room-gallery__stage">
              {activePhoto ? (
                <img
                  className="room-gallery__main"
                  src={activePhoto.src}
                  alt={`${detailRoom.roomType} ${activePhoto.label}`}
                />
              ) : null}
              {activePhoto ? <span className="room-gallery__label">{activePhoto.label}</span> : null}
            </div>
            {detailGallery.length > 1 ? (
              <div className="room-gallery__thumbs">
                {detailGallery.map((photo, index) => (
                  <button
                    key={photo.src}
                    type="button"
                    className={`room-gallery__thumb${index === detailPhoto ? " is-active" : ""}`}
                    onClick={() => setDetailPhoto(index)}
                    aria-label={`Show ${photo.label}`}
                  >
                    <img src={photo.src} alt={photo.label} loading="lazy" />
                    <span>{photo.label}</span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="toolbar" style={{ marginBottom: 18 }}>
            <StatusPill value={detailRoom.status} />
            <span className="pill">Floor {detailRoom.floor}</span>
            <span className="pill">Sleeps {detailRoom.capacity}</span>
          </div>

          <p style={{ color: "var(--muted)", fontSize: "0.92rem" }}>
            {detailProfile?.description ||
              detailRoom.description ||
              "Marble bath, blackout drapes, a writing desk and a bed dressed in linen. Housekeeping refreshes the room twice a day and turndown is available on request."}
          </p>

          {detailProfile?.highlights?.length ? (
            <div className="chip-group" style={{ marginTop: 14 }}>
              {detailProfile.highlights.map((item) => (
                <span className="pill" key={item}>{item}</span>
              ))}
            </div>
          ) : null}

          <h3 style={{ fontSize: "1.05rem", marginTop: 20 }}>Amenities</h3>
          <div className="chip-group" style={{ marginBottom: 18 }}>
            {(detailRoom.amenities?.length
              ? detailRoom.amenities
              : ["Wi-Fi", "Air conditioning", "Mini bar", "City view", "Safe", "Turndown"]
            ).map((amenity) => (
              <span className="pill" key={amenity}>{amenity}</span>
            ))}
          </div>

          <h3 style={{ fontSize: "1.05rem" }}>Room details</h3>
          <ul className="detail-list" style={{ marginBottom: 16 }}>
            <li><span>Room number</span><span>{detailRoom.roomNumber}</span></li>
            <li><span>Type</span><span>{detailRoom.roomType}</span></li>
            <li><span>Floor</span><span>{detailRoom.floor}</span></li>
            <li><span>Capacity</span><span>{detailRoom.capacity} guests</span></li>
            <li><span>Nightly rate</span><span>{formatMoney(detailRoom.pricePerNight)}</span></li>
            <li><span>Housekeeping status</span><span>{detailRoom.status}</span></li>
          </ul>

          <h3 style={{ fontSize: "1.05rem" }}>Policies</h3>
          <ul className="detail-list" style={{ marginBottom: 20 }}>
            {POLICIES.slice(0, 4).map(([label, value]) => (
              <li key={label}>
                <span>{label}</span>
                <span style={{ fontWeight: 400 }}>{value}</span>
              </li>
            ))}
          </ul>

          <button
            type="button"
            className="btn"
            style={{ width: "100%" }}
            disabled={detailRoom.status !== "Available"}
            onClick={() => openBooking(detailRoom)}
          >
            {detailRoom.status === "Available" ? "Reserve this suite" : `Currently ${detailRoom.status}`}
          </button>
        </Drawer>
      ) : null}

      {bookingRoom ? (
        <Modal
          title={bookingConfirm ? "Booking confirmed" : `Reserve ${bookingRoom.roomType} · ${bookingRoom.roomNumber}`}
          subtitle={
            bookingConfirm
              ? "Your reservation is saved in the hotel system"
              : `${formatMoney(bookingRoom.pricePerNight)} per night · sleeps ${bookingRoom.capacity} · floor ${bookingRoom.floor}`
          }
          onClose={() => {
            setBookingRoom(null);
            setBookingConfirm(null);
          }}
        >
          {bookingConfirm ? (
            <div style={{ display: "grid", gap: 12, padding: "4px 0" }}>
              <div style={{ display: "grid", gap: 8, justifyItems: "center", textAlign: "center" }}>
                <span
                  aria-hidden="true"
                  style={{
                    width: 54,
                    height: 54,
                    borderRadius: "50%",
                    border: "1px solid var(--line)",
                    display: "grid",
                    placeItems: "center",
                    fontSize: "1.4rem",
                    color: "var(--gold, #c9a227)",
                  }}
                >
                  ✓
                </span>
                <h3 style={{ margin: 0 }}>Your booking is confirmed</h3>
                <p className="form-note" style={{ margin: 0 }}>
                  {bookingConfirm.room} · {bookingConfirm.nights} night{bookingConfirm.nights === 1 ? "" : "s"}
                  {bookingConfirm.total ? ` · ${formatMoney(bookingConfirm.total)} due` : ""}
                </p>
                {bookingConfirm.code ? (
                  <p style={{ margin: 0 }}>
                    Confirmation code: <strong>{bookingConfirm.code}</strong>
                  </p>
                ) : null}
              </div>

              {bookingConfirm.passes?.length ? (
                <div
                  style={{
                    border: "1px solid var(--line)",
                    borderRadius: 12,
                    padding: "12px 14px",
                    display: "grid",
                    gap: 8,
                  }}
                >
                  <strong style={{ fontSize: "0.9rem" }}>Your Spa / Gym / Kids area pass IDs</strong>
                  {bookingConfirm.passes.map((pass) => (
                    <div key={pass.experienceId} style={{ fontSize: "0.85rem" }}>
                      <div>
                        <strong>{pass.type} pass</strong> · <span className="gold">{pass.experienceId}</span>
                      </div>
                      <small className="cell-muted">
                        {(pass.names || []).join(", ")} ·{" "}
                        {(pass.days || [])
                          .map((day) => new Date(day).toLocaleDateString("en-GB"))
                          .join(", ")}
                      </small>
                    </div>
                  ))}
                  <small className="cell-muted">
                    These IDs are printed on your booking PDF (paid and unpaid).
                  </small>
                </div>
              ) : null}

              <p className="form-note" style={{ margin: 0, textAlign: "center" }}>
                {bookingConfirm.invoice ? (
                  <>
                    Booking PDF <strong>{bookingConfirm.invoice.invoiceNumber}</strong> is saved in Billing and
                    has been sent to <strong>{user?.email || "your email address"}</strong>.
                  </>
                ) : (
                  <>Your booking PDF is available in Billing.</>
                )}
              </p>
              <p className="form-note" style={{ margin: 0, textAlign: "center" }}>
                You will pay in cash at the hotel. When you arrive, show this PDF at the reception desk —
                after the cash payment is received, you will be given your room keys.
              </p>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={downloadInvoicePdf}
                disabled={!bookingConfirm.invoice}
              >
                Download booking PDF
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setBookingRoom(null);
                  setBookingConfirm(null);
                }}
              >
                Done
              </button>
            </div>
          ) : (
          <form className="auth__form" style={{ width: "100%", marginTop: 0 }} onSubmit={submitBooking}>
            {bookingError ? <div className="form-error">{bookingError}</div> : null}

            <div className="field--row">
              <div className="field">
                <label htmlFor="checkInDate">Check-in</label>
                <input
                  id="checkInDate"
                  className="input"
                  type="date"
                  value={form.checkInDate}
                  min={todayISO()}
                  onChange={(event) => setForm({ ...form, checkInDate: event.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="checkOutDate">Check-out</label>
                <input
                  id="checkOutDate"
                  className="input"
                  type="date"
                  value={form.checkOutDate}
                  min={form.checkInDate}
                  onChange={(event) => setForm({ ...form, checkOutDate: event.target.value })}
                  required
                />
              </div>
            </div>

            <div className="field--row">
              <div className="field">
                <label htmlFor="adults">Adults</label>
                <input
                  id="adults"
                  className="input"
                  type="number"
                  min="1"
                  max={maxAdults}
                  value={form.adults}
                  onChange={(event) => setForm({ ...form, adults: event.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="children">Children</label>
                <input
                  id="children"
                  className="input"
                  type="number"
                  min="0"
                  max={maxChildren}
                  value={form.children}
                  onChange={(event) => setForm({ ...form, children: event.target.value })}
                />
              </div>
            </div>

            <div className="field">
              <label>Add-ons (optional, per night)</label>
              <div className="addon-grid" style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 10, marginTop: 6 }}>
                {ADDONS.map((addon) => {
                  const active = selectedAddons.some((item) => item.name === addon.name);
                  return (
                    <button
                      key={addon.name}
                      type="button"
                      onClick={() => toggleAddon(addon)}
                      style={{
                        textAlign: "left",
                        padding: "10px 12px",
                        borderRadius: 12,
                        border: active ? "1px solid var(--gold, #c9a227)" : "1px solid var(--line)",
                        background: active ? "rgba(201,162,39,0.12)" : "transparent",
                        cursor: "pointer",
                      }}
                    >
                      <strong style={{ display: "block", fontSize: "0.9rem" }}>{addon.name}</strong>
                      <small style={{ color: "var(--muted)" }}>{addon.desc}</small>
                      <div style={{ marginTop: 4, fontSize: "0.85rem", fontWeight: 600 }}>
                        +{formatMoney(addon.price)} / night
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedAddons.some((item) => item.pass) ? (
              <div className="field">
                <label>Pass details (names &amp; visit days)</label>
                <div style={{ display: "grid", gap: 12, marginTop: 6 }}>
                  {selectedAddons
                    .filter((item) => item.pass)
                    .map((addon) => {
                      const details = passDetails[addon.name] || { names: "", days: [] };
                      return (
                        <div
                          key={addon.name}
                          style={{
                            border: "1px solid var(--line)",
                            borderRadius: 12,
                            padding: "12px 14px",
                            display: "grid",
                            gap: 8,
                          }}
                        >
                          <strong style={{ fontSize: "0.9rem" }}>{addon.name} pass</strong>
                          <input
                            className="input"
                            type="text"
                            aria-label={`${addon.name} pass names`}
                            placeholder={PASS_NAME_PLACEHOLDER[addon.name] || "Names"}
                            value={details.names}
                            onChange={(event) => updatePass(addon.name, { names: event.target.value })}
                            required
                          />
                          <small style={{ color: "var(--muted)" }}>
                            {PASS_NAME_LABEL[addon.name] || "Names"}
                          </small>
                          <div>
                            <small style={{ color: "var(--muted)", display: "block", marginBottom: 6 }}>
                              Visit days
                            </small>
                            <div className="chip-group">
                              {stayDays.length ? (
                                stayDays.map((day) => {
                                  const checked = details.days.includes(day.iso);
                                  return (
                                    <button
                                      key={day.iso}
                                      type="button"
                                      className={`pill ${checked ? "pill--gold" : ""}`}
                                      style={{ cursor: "pointer" }}
                                      aria-pressed={checked}
                                      onClick={() => togglePassDay(addon.name, day.iso)}
                                    >
                                      {day.label}
                                    </button>
                                  );
                                })
                              ) : (
                                <span className="form-note" style={{ margin: 0 }}>
                                  Select valid dates first.
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            ) : null}

            <div className="field">
              <label htmlFor="specialRequests">Special requests</label>
              <textarea
                id="specialRequests"
                className="textarea"
                rows="2"
                placeholder="High floor, late check-in, airport pickup…"
                value={form.specialRequests}
                onChange={(event) => setForm({ ...form, specialRequests: event.target.value })}
              />
            </div>

            <div style={{ borderTop: "1px solid var(--line)", paddingTop: 14 }}>
              <ul className="detail-list">
                <li>
                  <span>Nights</span>
                  <span>{nights > 0 ? nights : "—"}</span>
                </li>
                <li>
                  <span>Room · {nights > 0 ? nights : 0} night{nights === 1 ? "" : "s"}</span>
                  <span>{bookingRoom ? formatMoney(nights * Number(bookingRoom.pricePerNight || 0)) : "—"}</span>
                </li>
                {selectedAddons.map((addon) => (
                  <li key={addon.name}>
                    <span>
                      {addon.name} · {formatMoney(addon.price)} x {nights > 0 ? nights : 0} night{nights === 1 ? "" : "s"}
                    </span>
                    <span>{formatMoney(Number(addon.price) * (nights > 0 ? nights : 0))}</span>
                  </li>
                ))}
                <li>
                  <span>Add-ons subtotal</span>
                  <span>{addonsTotal ? formatMoney(addonsTotal) : "—"}</span>
                </li>
                <li>
                  <span>Estimated tax (10%)</span>
                  <span>{tax ? formatMoney(tax) : "—"}</span>
                </li>
                <li>
                  <span>Estimated total</span>
                  <span>{estimate ? formatMoney(estimate + tax) : "—"}</span>
                </li>
              </ul>
              <p className="form-note" style={{ marginTop: 10 }}>
                Final invoice is generated at check-out from the actual stay and any services
                requested.
              </p>
            </div>

            <button type="submit" className="btn" disabled={submitting}>
              {submitting ? "Sending request…" : "Request reservation"}
            </button>
          </form>
          )}
        </Modal>
      ) : null}
    </>
  );
}
