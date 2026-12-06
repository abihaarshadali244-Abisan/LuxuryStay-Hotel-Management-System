import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  api,
  formatDate,
  formatMoney,
  initials,
  pickList,
  pickObject,
} from "../api";
import Tilt from "../components/TiltCard";
import {
  AnimatedNumber,
  Banner,
  BarChart3D,
  Empty,
  KpiCard,
  Loader,
  Modal,
  OccupancyRing,
  StatusPill,
} from "../components/ui";

const FRONT_DESK = ["admin", "manager", "receptionist"];
const MANAGERS = ["admin", "manager"];
const ALL_STAFF = ["admin", "manager", "receptionist", "staff"];

const NAV = [
  { key: "overview", label: "Overview", icon: "◎", roles: ["admin", "manager", "receptionist", "staff", "guest"] },
  { key: "bookings", label: "Reservations", icon: "▤", roles: ["admin", "manager", "receptionist", "staff", "guest"] },
  { key: "rooms", label: "Rooms", icon: "▦", roles: ALL_STAFF },
  { key: "housekeeping", label: "Housekeeping", icon: "✦", roles: ALL_STAFF },
  { key: "maintenance", label: "Maintenance", icon: "⚙", roles: ALL_STAFF },
  { key: "contacts", label: "Contacts", icon: "✉", roles: ALL_STAFF },
  { key: "reviews", label: "Reviews", icon: "★", roles: ["admin"] },
  { key: "invoices", label: "Billing", icon: "₨", roles: ["admin", "manager", "receptionist", "guest"] },
  { key: "guests", label: "Guests", icon: "☺", roles: ["admin", "manager", "receptionist"] },
  { key: "staff", label: "Team", icon: "❖", roles: MANAGERS },
  { key: "reports", label: "Reports", icon: "◈", roles: MANAGERS },
  { key: "profile", label: "My profile", icon: "◉", roles: ["guest"] },
  { key: "settings", label: "Settings", icon: "⚒", roles: ["admin"] },
  { key: "gym", label: "Gym", icon: "◆", roles: ["admin"] },
  { key: "spa", label: "Spa", icon: "◈", roles: ["admin"] },
  { key: "kids", label: "Kids area", icon: "☺", roles: ["admin"] },
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function Table({ columns, rows, empty = "No records yet" }) {
  if (!rows.length) return <Empty title={empty} />;

  return (
    <div className="table-wrap">
      <table className="data">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key}>{column.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key}>
              {columns.map((column) => (
                <td key={column.key} className={column.className}>
                  {column.render ? column.render(row.data) : (row.data[column.key] ?? "—")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const guestName = (booking) =>
  booking?.guest?.fullName || booking?.guestName || "—";
const guestEmail = (booking) => booking?.guest?.email || "";
const roomLabel = (booking) => {
  const room = booking?.room;
  if (!room) return "—";
  return `${room.roomType || "Room"} · ${room.roomNumber || ""}`.trim();
};

export default function Dashboard() {
  const { user, logout } = useAuth();
  const role = user?.role || "guest";
  const isStaff = ALL_STAFF.includes(role);
  const canFrontDesk = FRONT_DESK.includes(role);
  const isManager = MANAGERS.includes(role);
  const isAdmin = role === "admin";

  const [tab, setTab] = useState("overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);

  const [stats, setStats] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [housekeeping, setHousekeeping] = useState([]);
  const [maintenance, setMaintenance] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [guests, setGuests] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [revenue, setRevenue] = useState(null);
  const [occupancy, setOccupancy] = useState(null);
  const [settings, setSettings] = useState(null);

  const [roomModal, setRoomModal] = useState(false);
  const [roomForm, setRoomForm] = useState({
    roomNumber: "",
    roomType: "Deluxe",
    pricePerNight: 20000,
    capacity: 2,
    floor: 1,
    description: "",
    amenities: "WiFi, AC, Mini Bar",
  });
  const [roomFormError, setRoomFormError] = useState("");

  const [staffModal, setStaffModal] = useState(false);
  const [staffForm, setStaffForm] = useState({
    fullName: "",
    email: "",
    password: "",
    phone: "",
    position: "",
    department: "Reception",
    salary: 50000,
    address: "",
    teamName: "",
    availability: "Not Available",
  });
  const [staffFormError, setStaffFormError] = useState("");
  const [settingsForm, setSettingsForm] = useState({ taxRate: 10, currency: "PKR" });
  const [settingsBusy, setSettingsBusy] = useState(false);
  const [busyId, setBusyId] = useState("");

  const load = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      setError("");

      const jobs = {
        bookings: api("/bookings"),
        rooms: api("/rooms?limit=200"),
      };

      if (isStaff) {
        jobs.stats = api("/dashboard/stats");
        jobs.housekeeping = api("/housekeeping");
        jobs.maintenance = api("/maintenance");
        jobs.contacts = api("/contacts");
      }
      if (isAdmin) {
        jobs.reviews = api("/reviews");
      }
      if (canFrontDesk || role === "guest") jobs.invoices = api("/invoices");
      if (isManager) {
        jobs.guests = api("/users/guests");
        jobs.staff = api("/staff");
        jobs.revenue = api("/reports/revenue");
        jobs.occupancy = api("/reports/occupancy");
      }
      if (isAdmin) jobs.settings = api("/settings");

      const keys = Object.keys(jobs);
      const results = await Promise.allSettled(keys.map((key) => jobs[key]));
      const byKey = {};
      keys.forEach((key, index) => {
        byKey[key] = results[index];
      });

      const list = (key, names) =>
        byKey[key]?.status === "fulfilled" ? pickList(byKey[key].value, names) : [];
      const object = (key, names) =>
        byKey[key]?.status === "fulfilled" ? pickObject(byKey[key].value, names) : null;

      setBookings(list("bookings", ["bookings"]));
      setRooms(list("rooms", ["rooms"]));
      setStats(object("stats", ["stats"]));
      setHousekeeping(list("housekeeping", ["tasks", "housekeeping"]));
      setMaintenance(list("maintenance", ["requests", "maintenance"]));
      setContacts(list("contacts", ["contacts"]));
      setReviews(list("reviews", ["reviews"]));
      setInvoices(list("invoices", ["invoices"]));
      setGuests(list("guests", ["guests", "users"]));
      setStaffList(list("staff", ["staff"]));

      const revenueReport = object("revenue", ["report"]);
      setRevenue(revenueReport);
      const occupancyReport = object("occupancy", ["report"]);
      setOccupancy(occupancyReport);

      const settingsPayload = object("settings", ["settings"]);
      setSettings(settingsPayload);
      if (settingsPayload) {
        setSettingsForm({
          taxRate: settingsPayload.taxRate ?? 10,
          currency: settingsPayload.currency ?? "PKR",
        });
      }

      const failed = keys.filter((key) => byKey[key]?.status === "rejected");
      if (failed.length === keys.length) {
        setError(byKey[keys[0]]?.reason?.message || "Backend se data fetch nahi ho paya.");
      }

      setLoading(false);
      setRefreshing(false);
    },
    [isStaff, canFrontDesk, isManager, isAdmin, role],
  );

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(timer);
  }, [toast]);

  const notify = (message, tone = "ok") => setToast({ message, tone });

  const act = async (key, path, options, message) => {
    setBusyId(key);
    try {
      await api(path, options);
      notify(message);
      await load(true);
    } catch (err) {
      notify(err.message, "bad");
    } finally {
      setBusyId("");
    }
  };

  const nav = useMemo(() => NAV.filter((item) => item.roles.includes(role)), [role]);
  const activeNav = nav.find((item) => item.key === tab) || nav[0];

  // ---------- derived numbers ----------
  const myBookings = useMemo(
    () => (role === "guest" ? bookings : bookings),
    [bookings, role],
  );

  const revenueSeries = useMemo(() => {
    const now = new Date();
    const buckets = [];

    for (let offset = 5; offset >= 0; offset -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      buckets.push({ key: `${date.getFullYear()}-${date.getMonth()}`, label: MONTHS[date.getMonth()], value: 0 });
    }

    const index = new Map(buckets.map((bucket) => [bucket.key, bucket]));

    bookings.forEach((booking) => {
      const created = new Date(booking.createdAt || booking.checkInDate || Date.now());
      if (Number.isNaN(created.getTime())) return;
      const bucket = index.get(`${created.getFullYear()}-${created.getMonth()}`);
      if (bucket) bucket.value += Number(booking.totalPrice || 0);
    });

    return buckets.map((bucket, position) => ({ ...bucket, delay: position * 70 }));
  }, [bookings]);

  const guestSpend = useMemo(
    () =>
      bookings
        .filter((booking) => booking.bookingStatus !== "Cancelled")
        .reduce((sum, booking) => sum + Number(booking.totalPrice || 0), 0),
    [bookings],
  );

  const upcoming = useMemo(
    () =>
      bookings.filter(
        (booking) => !["Cancelled", "Checked-Out"].includes(booking.bookingStatus),
      ).length,
    [bookings],
  );

  const staffTotalRevenue = Number(stats?.totalRevenue ?? revenue?.summary?.totalRevenue ?? 0);

  const kpis = isStaff
    ? [
        { label: "Total rooms", value: stats?.totalRooms ?? rooms.length, icon: "▦", note: `${stats?.occupiedRooms ?? 0} occupied now` },
        { label: "Live revenue", value: formatMoney(staffTotalRevenue), icon: "₨", note: revenue?.summary?.totalRevenue ? "From payments report" : "From completed payments" },
        { label: "Bookings", value: stats?.totalBookings ?? bookings.length, icon: "▤", note: `${stats?.pendingBookings ?? 0} awaiting confirmation` },
        { label: "Occupancy", value: `${Number(stats?.occupancyRate ?? 0).toFixed(1)}%`, icon: "◎", note: `${stats?.totalGuests ?? 0} guest profiles` },
      ]
    : [
        { label: "My reservations", value: bookings.length, icon: "▤", note: `${upcoming} upcoming` },
        { label: "Total stay value", value: formatMoney(guestSpend), icon: "₨", note: "Cancelled bookings excluded" },
        { label: "Invoices", value: invoices.length, icon: "◈", note: "Downloadable as PDF" },
        { label: "Membership", value: user?.role || "guest", icon: "◉", note: user?.email || "" },
      ];

  // ---------- overview record book ----------
  // Every dashboard section that holds records, counted straight from the
  // loaded data — so adding or deleting a record moves these numbers with it.
  const recordSections = [
    {
      key: "bookings",
      label: "Reservations",
      short: "Res.",
      icon: "▤",
      value: bookings.length,
      note: `${bookings.filter((booking) => booking.bookingStatus === "Pending").length} pending`,
    },
    {
      key: "rooms",
      label: "Rooms",
      short: "Rooms",
      icon: "▦",
      value: rooms.length,
      note: `${rooms.filter((room) => room.status === "Occupied").length} occupied`,
    },
    {
      key: "housekeeping",
      label: "Housekeeping",
      short: "HK",
      icon: "✦",
      value: housekeeping.length,
      note: `${housekeeping.filter((task) => task.status !== "Completed").length} open`,
    },
    {
      key: "maintenance",
      label: "Maintenance",
      short: "Maint.",
      icon: "⚙",
      value: maintenance.length,
      note: `${maintenance.filter((item) => item.status !== "Resolved").length} open`,
    },
    {
      key: "contacts",
      label: "Contacts",
      short: "Contacts",
      icon: "✉",
      value: contacts.length,
      note: "enquiries in inbox",
    },
    {
      key: "reviews",
      label: "Reviews",
      short: "Reviews",
      icon: "★",
      value: reviews.length,
      note: "guest reviews",
    },
    {
      key: "invoices",
      label: "Billing",
      short: "Billing",
      icon: "₨",
      value: invoices.length,
      note: `${invoices.filter((invoice) => invoice.paymentStatus !== "Paid").length} unpaid`,
    },
    {
      key: "guests",
      label: "Guests",
      short: "Guests",
      icon: "☺",
      value: guests.length,
      note: "guest profiles",
    },
    {
      key: "staff",
      label: "Team",
      short: "Team",
      icon: "❖",
      value: staffList.length,
      note: "team members",
    },
  ].filter((section) => nav.some((item) => item.key === section.key));

  const totalRecords = recordSections.reduce((sum, section) => sum + section.value, 0);
  const sectionChart = recordSections.map((section, index) => ({
    label: section.short,
    value: section.value,
    delay: index * 60,
  }));

  // ---------- views ----------
  const renderOverview = () => (
    <div className="stack" style={{ background: "var(--bg-1)", padding: "16px 0" }}>
      {/* VIP Header */}
      <div style={{
        background: "linear-gradient(180deg, var(--surface-2), var(--surface))",
        borderRadius: "20px", padding: "32px",
        margin: "0 0 24px", border: "1px solid var(--line)",
        boxShadow: "0 12px 40px rgba(0,0,0,0.3)"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div style={{
            width: 48, height: 48,
            background: "linear-gradient(135deg, var(--gold-bright), var(--gold))",
            borderRadius: "14px", display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "1.4rem", color: "var(--text)", boxShadow: "0 4px 15px rgba(252, 148, 88, 0.4)"
          }}>Hôtel</div>
          <div>
            <h1 style={{ margin: 0, fontSize: "2rem", fontWeight: "700", color: "var(--text)", letterSpacing: "-0.02em" }}>Dashboard</h1>
            <p style={{ margin: "4px 0 0", color: "var(--text-soft)", fontSize: "0.9rem" }}>LuxuryStay Hotel Management</p>
          </div>
          <div style={{ marginLeft: "auto", padding: "6px 14px", background: "rgba(252, 250, 246, 0.1)", borderRadius: "16px", border: "1px solid rgba(252, 250, 246, 0.2)", fontSize: "0.7rem", fontWeight: "600", color: "var(--gold)" }}>VIP Dashboard</div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="kpis" style={{ marginBottom: "24px" }}>
        {kpis.map((kpi, index) => (
          <div key={kpi.label} style={{
            background: "var(--surface)", borderRadius: "16px", padding: "24px",
            border: "1px solid var(--line)", transition: "all 0.3s ease", cursor: "pointer",
            position: "relative", overflow: "hidden"
          }} onMouseOver={(e) => { e.currentTarget.style.borderColor = "var(--gold)"; e.currentTarget.style.transform = "translateY(-4px)"; }}
             onMouseOut={(e) => { e.currentTarget.style.borderColor = "var(--line)"; e.currentTarget.style.transform = "translateY(0)"; }}>
            <div style={{ display: "flex", alignItems: "center", gap: "14px", marginBottom: "12px" }}>
              <span style={{ width: 40, height: 40, background: "linear-gradient(135deg, var(--gold-bright), var(--gold))", borderRadius: "12px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.2rem", color: "var(--text)" }}>{kpi.icon}</span>
              <div>
                <h4 style={{ margin: "0 0 4px", fontSize: "0.8rem", fontWeight: "500", color: "var(--text-soft)" }}>{kpi.label}</h4>
                <p style={{ margin: 0, fontSize: "1.4rem", fontWeight: "700", color: "var(--text)" }}>{kpi.value}</p>
              </div>
            </div>
            {kpi.note && <p style={{ margin: 0, fontSize: "0.75rem", color: "var(--text-soft)" }}>{kpi.note}</p>}
          </div>
        ))}
      </div>

      {/* Record Book */}
      <div className="panel" style={{ marginBottom: "24px", borderRadius: "16px", border: "1px solid var(--line)" }}>
        <div className="panel__head">
          <div>
            <h3 style={{ margin: 0, fontSize: "1.1rem", color: "var(--text)" }}>Record book</h3>
            <small style={{ color: "var(--text-soft)" }}>Every dashboard section, counted live</small>
          </div>
          <span className="pill pill--gold">3D · live</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: "12px", marginTop: "16px" }}>
          {recordSections.map((section, index) => (
            <div key={section.key} style={{
              background: "var(--surface-2)", borderRadius: "12px", padding: "16px",
              border: "1px solid var(--line)", transition: "all 0.3s ease", cursor: "pointer"
            }} onMouseOver={(e) => { e.currentTarget.style.borderColor = "var(--gold)"; e.currentTarget.style.transform = "translateY(-2px)"; }}
               onMouseOut={(e) => { e.currentTarget.style.borderColor = "var(--line)"; e.currentTarget.style.transform = "translateY(0)"; }}
               onClick={() => setTab(section.key)}>
              <div style={{ width: 32, height: 32, background: "rgba(186, 148, 88, 0.1)", borderRadius: "8px", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "8px" }}>
                <span style={{ fontSize: "1rem", color: "var(--gold)" }}>{section.icon}</span>
              </div>
              <strong style={{ fontSize: "1.2rem", fontWeight: "700", color: "var(--text)", display: "block" }}>
                <AnimatedNumber value={section.value} duration={900} />
              </strong>
              <span style={{ fontSize: "0.7rem", color: "var(--text-soft)", textTransform: "uppercase", letterSpacing: "0.05em" }}>{section.label}</span>
              {section.note && <p style={{ margin: "4px 0 0", fontSize: "0.6rem", color: "var(--text-soft)" }}>{section.note}</p>}
            </div>
          ))}
        </div>
      </div>

      {/* Revenue & Occupancy */}
      <div className="grid-2" style={{ marginBottom: "24px" }}>
        <div className="panel" style={{ borderRadius: "16px", border: "1px solid var(--line)" }}>
          <div className="panel__head">
            <div>
              <h3 style={{ margin: 0, fontSize: "1.1rem", color: "var(--text)" }}>Revenue rhythm</h3>
              <small style={{ color: "var(--text-soft)" }}>Booking value by month · last 6 months</small>
            </div>
            <span className="pill pill--gold">3D</span>
          </div>
          <BarChart3D items={revenueSeries} formatter={(value) => formatMoney(value)} />
        </div>
        <div className="stack" style={{ gap: "16px" }}>
          {isStaff ? (
            <div className="panel" style={{ borderRadius: "16px", border: "1px solid var(--line)" }}>
              <div className="panel__head">
                <div>
                  <h3 style={{ margin: 0, fontSize: "1.1rem", color: "var(--text)" }}>Occupancy</h3>
                  <small style={{ color: "var(--text-soft)" }}>Live across the property</small>
                </div>
              </div>
              <OccupancyRing pct={Number(stats?.occupancyRate ?? 0)} occupied={Number(stats?.occupiedRooms ?? 0)} total={Number(stats?.totalRooms ?? rooms.length)} />
            </div>
          ) : null}
          <div className="panel" style={{ borderRadius: "16px", border: "1px solid var(--line)" }}>
            <div className="panel__head">
              <div>
                <h3 style={{ margin: 0, fontSize: "1.1rem", color: "var(--text)" }}>Latest reservations</h3>
                <small style={{ color: "var(--text-soft)" }}>{isStaff ? "Newest activity first" : "Your recent bookings"}</small>
              </div>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => setTab("bookings")}>View all</button>
            </div>
            {myBookings.slice(0, 5).length === 0 ? (
              <Empty title="No bookings yet">Rooms page se pehli reservation karein.</Empty>
            ) : (
              <div style={{ display: "grid", gap: "12px" }}>
                {myBookings.slice(0, 5).map((booking) => (
                  <div key={booking._id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: "12px", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                    <div style={{ minWidth: 0 }}>
                      <strong style={{ display: "block", fontSize: "0.9rem", color: "var(--text)" }}>{isStaff ? guestName(booking) : roomLabel(booking)}</strong>
                      <small style={{ color: "var(--text-soft)" }}>{isStaff ? roomLabel(booking) : booking.confirmationCode} · {formatDate(booking.checkInDate)} → {formatDate(booking.checkOutDate)}</small>
                    </div>
                    <StatusPill value={booking.bookingStatus} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Room Status & Operations */}
      <div className="grid-2 grid-2--even" style={{ marginBottom: "24px" }}>
        <div className="panel" style={{ borderRadius: "16px", border: "1px solid var(--line)" }}>
          <div className="panel__head">
            <div>
              <h3 style={{ margin: 0, fontSize: "1.1rem", color: "var(--text)" }}>Room status board</h3>
              <small style={{ color: "var(--text-soft)" }}>Updated by reception & housekeeping</small>
            </div>
          </div>
          <div style={{ display: "grid", gap: "8px", marginTop: "16px" }}>
            {["Available", "Occupied", "Reserved", "Cleaning", "Maintenance"].map((status) => (
              <div key={status} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", background: "var(--surface-2)", borderRadius: "8px", border: "1px solid var(--line)" }}>
                <StatusPill value={status} />
                <span style={{ fontWeight: "600", color: "var(--text)" }}>{rooms.filter((room) => room.status === status).length} rooms</span>
              </div>
            ))}
          </div>
        </div>
        <div className="panel" style={{ borderRadius: "16px", border: "1px solid var(--line)" }}>
          <div className="panel__head">
            <div>
              <h3 style={{ margin: 0, fontSize: "1.1rem", color: "var(--text)" }}>Operations queue</h3>
              <small style={{ color: "var(--text-soft)" }}>Housekeeping & maintenance</small>
            </div>
          </div>
          <div style={{ display: "grid", gap: "8px", marginTop: "16px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", background: "var(--surface-2)", borderRadius: "8px", border: "1px solid var(--line)" }}>
              <span style={{ color: "var(--text-soft)", fontSize: "0.85rem" }}>Open cleaning tasks</span>
              <span style={{ fontWeight: "600", color: "var(--text)" }}>{housekeeping.filter((task) => task.status !== "Completed").length}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", background: "var(--surface-2)", borderRadius: "8px", border: "1px solid var(--line)" }}>
              <span style={{ color: "var(--text-soft)", fontSize: "0.85rem" }}>Maintenance requests</span>
              <span style={{ fontWeight: "600", color: "var(--text)" }}>{maintenance.filter((item) => item.status !== "Resolved").length}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", background: "var(--surface-2)", borderRadius: "8px", border: "1px solid var(--line)" }}>
              <span style={{ color: "var(--text-soft)", fontSize: "0.85rem" }}>Unpaid invoices</span>
              <span style={{ fontWeight: "600", color: "var(--text)" }}>{invoices.filter((invoice) => invoice.paymentStatus !== "Paid").length}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderBookings = () => {
    const rows = bookings.map((booking) => {
      const canManage =
        (canFrontDesk && ["Pending", "Confirmed"].includes(booking.bookingStatus)) ||
        role === "guest";

      const actions = [];

      if (canFrontDesk && booking.bookingStatus === "Pending") {
        actions.push(
          <button
            key="confirm"
            type="button"
            className="btn btn--sm"
            disabled={busyId === `confirm-${booking._id}`}
            onClick={() =>
              act(`confirm-${booking._id}`, `/bookings/${booking._id}/confirm`, { method: "PATCH" }, "Booking confirm ho gayi.")
            }
          >
            Confirm
          </button>,
        );
      }

      if (canFrontDesk && booking.bookingStatus === "Confirmed") {
        actions.push(
          <button
            key="checkin"
            type="button"
            className="btn btn--sm"
            disabled={busyId === `checkin-${booking._id}`}
            onClick={() =>
              act(
                `checkin-${booking._id}`,
                `/bookings/${booking._id}/checkin`,
                { method: "PATCH", body: { issueKey: true, keyType: "Key Card" } },
                "Check-in complete — room key issue ho gayi.",
              )
            }
          >
            Check in
          </button>,
        );
      }

      if (canFrontDesk && booking.bookingStatus === "Checked-In") {
        actions.push(
          <button
            key="checkout"
            type="button"
            className="btn btn--sm"
            disabled={busyId === `checkout-${booking._id}`}
            onClick={() =>
              act(`checkout-${booking._id}`, `/bookings/${booking._id}/checkout`, { method: "PATCH" }, "Check-out complete — bill aur cleaning task ban gaye.")
            }
          >
            Check out
          </button>,
        );
      }

      if (canManage && !["Cancelled", "Checked-Out"].includes(booking.bookingStatus)) {
        actions.push(
          <button
            key="cancel"
            type="button"
            className="btn btn--ghost btn--sm"
            disabled={busyId === `cancel-${booking._id}`}
            onClick={() =>
              act(`cancel-${booking._id}`, `/bookings/${booking._id}/cancel`, { method: "PATCH" }, "Booking cancel ho gayi.")
            }
          >
            Cancel
          </button>,
        );
      }

      return {
        key: booking._id,
        data: { ...booking, actions },
      };
    });

    const columns = [
      { key: "code", label: "Code", render: (row) => <span className="cell-strong">{row.confirmationCode || "—"}</span> },
      { key: "guest", label: "Guest", render: (row) => (isStaff ? guestName(row) : "You") },
      { key: "room", label: "Room", render: (row) => roomLabel(row) },
      { key: "dates", label: "Stay", render: (row) => `${formatDate(row.checkInDate)} → ${formatDate(row.checkOutDate)}` },
      { key: "status", label: "Status", render: (row) => <StatusPill value={row.bookingStatus} /> },
      { key: "payment", label: "Payment", render: (row) => <StatusPill value={row.paymentStatus} /> },
      { key: "total", label: "Total", render: (row) => formatMoney(row.totalPrice) },
    ];

    if (canFrontDesk || role === "guest") columns.push({ key: "actions", label: "Actions", render: (row) => <div className="toolbar">{row.actions}</div> });

    return (
      <div className="panel">
        <div className="panel__head">
          <div>
            <h3>{role === "guest" ? "My reservations" : "Reservation book"}</h3>
            <small>{bookings.length} reservations</small>
          </div>
          <Link to="/rooms" className="btn btn--ghost btn--sm">New reservation</Link>
        </div>
        <Table columns={columns} rows={rows} empty="Koi reservation nahi mili" />
      </div>
    );
  };

  const renderRooms = () => (
    <div className="panel">
      <div className="panel__head">
        <div>
          <h3>Room inventory</h3>
          <small>{rooms.length} rooms · live status</small>
        </div>
        {isManager ? (
          <button type="button" className="btn btn--sm" onClick={() => setRoomModal(true)}>
            Add room
          </button>
        ) : null}
      </div>

      <Table
        columns={[
          { key: "number", label: "Room", render: (row) => <span className="cell-strong">{row.roomNumber}</span> },
          { key: "type", label: "Type", render: (row) => row.roomType },
          { key: "floor", label: "Floor", render: (row) => row.floor ?? "—" },
          { key: "price", label: "Rate / night", render: (row) => formatMoney(row.pricePerNight) },
          { key: "capacity", label: "Sleeps", render: (row) => row.capacity },
          { key: "status", label: "Status", render: (row) => <StatusPill value={row.status} /> },
          {
            key: "update",
            label: "Update status",
            render: (row) => (
              <select
                className="select"
                style={{ padding: "8px 34px 8px 12px", fontSize: "0.82rem" }}
                value={row.status}
                disabled={busyId === `room-${row._id}`}
                aria-label={`Update status for room ${row.roomNumber}`}
                onChange={(event) =>
                  act(
                    `room-${row._id}`,
                    `/rooms/${row._id}/status`,
                    { method: "PATCH", body: { status: event.target.value } },
                    `Room ${row.roomNumber} → ${event.target.value}`,
                  )
                }
              >
                {["Available", "Occupied", "Reserved", "Cleaning", "Maintenance"].map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            ),
          },
        ]}
        rows={rooms.map((room) => ({ key: room._id, data: room }))}
        empty="Abhi koi room inventory me nahi hai"
      />
    </div>
  );

  const renderHousekeeping = () => (
    <div className="panel">
      <div className="panel__head">
        <div>
          <h3>Housekeeping board</h3>
          <small>{housekeeping.filter((task) => task.status !== "Completed").length} open tasks</small>
        </div>
      </div>

      <Table
        columns={[
          { key: "room", label: "Room", render: (row) => <span className="cell-strong">{row.room?.roomNumber || "—"}</span> },
          { key: "task", label: "Task", render: (row) => row.taskType || row.title || "Cleaning" },
          { key: "priority", label: "Priority", render: (row) => <StatusPill value={row.priority || "Normal"} /> },
          { key: "assigned", label: "Assigned", render: (row) => row.assignedTo?.fullName || "Unassigned" },
          { key: "status", label: "Status", render: (row) => <StatusPill value={row.status} /> },
          {
            key: "action",
            label: "",
            render: (row) =>
              row.status === "Completed" ? (
                <span className="cell-muted">Done</span>
              ) : (
                <button
                  type="button"
                  className="btn btn--sm"
                  disabled={busyId === `hk-${row._id}`}
                  onClick={() =>
                    act(`hk-${row._id}`, `/housekeeping/${row._id}/complete`, { method: "PATCH" }, "Task complete — room Available ho gaya.")
                  }
                >
                  Complete
                </button>
              ),
          },
        ]}
        rows={housekeeping.map((task) => ({ key: task._id, data: task }))}
        empty="Koi housekeeping task nahi"
      />
    </div>
  );

  const renderMaintenance = () => (
    <div className="panel">
      <div className="panel__head">
        <div>
          <h3>Maintenance requests</h3>
          <small>{maintenance.filter((item) => item.status !== "Resolved").length} open requests</small>
        </div>
      </div>

      <Table
        columns={[
          { key: "title", label: "Issue", render: (row) => <span className="cell-strong">{row.title || row.category || "—"}</span> },
          { key: "room", label: "Room", render: (row) => row.room?.roomNumber || "—" },
          { key: "priority", label: "Priority", render: (row) => <StatusPill value={row.priority || "Medium"} /> },
          { key: "status", label: "Status", render: (row) => <StatusPill value={row.status} /> },
          { key: "reported", label: "Reported", render: (row) => formatDate(row.createdAt) },
          {
            key: "action",
            label: "",
            render: (row) =>
              row.status === "Resolved" ? (
                <span className="cell-muted">Resolved</span>
              ) : (
                <button
                  type="button"
                  className="btn btn--sm"
                  disabled={busyId === `mt-${row._id}`}
                  onClick={() =>
                    act(
                      `mt-${row._id}`,
                      `/maintenance/${row._id}/status`,
                      { method: "PUT", body: { status: "Resolved", resolutionNotes: "Resolved from the staff dashboard." } },
                      "Maintenance request resolve ho gayi.",
                    )
                  }
                >
                  Resolve
                </button>
              ),
          },
        ]}
        rows={maintenance.map((item) => ({ key: item._id, data: item }))}
        empty="Koi maintenance request nahi"
      />
    </div>
  );

  const renderContacts = () => (
    <div className="panel">
      <div className="panel__head">
        <div>
          <h3>Contact messages</h3>
          <small>{contacts.filter((c) => c.status === "New").length} new · {contacts.length} total</small>
        </div>
      </div>

      <Table
        columns={[
          { key: "name", label: "Name", render: (row) => <span className="cell-strong">{row.name}</span> },
          { key: "email", label: "Email", render: (row) => row.email },
          { key: "subject", label: "Subject", render: (row) => row.subject || "—" },
          { key: "message", label: "Message", render: (row) => <span style={{ maxWidth: 260, display: "inline-block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{row.message}</span> },
          { key: "status", label: "Status", render: (row) => <StatusPill value={row.status} /> },
          { key: "date", label: "Received", render: (row) => formatDate(row.createdAt) },
          {
            key: "action",
            label: "",
            render: (row) =>
              row.status === "Replied" ? (
                <span className="cell-muted">Replied</span>
              ) : (
                <button
                  type="button"
                  className="btn btn--sm"
                  disabled={busyId === `ct-${row._id}`}
                  onClick={() =>
                    act(
                      `ct-${row._id}`,
                      `/contacts/${row._id}/status`,
                      { method: "PATCH", body: { status: "Replied" } },
                      "Contact replied mark ho gaya.",
                    )
                  }
                >
                  Mark replied
                </button>
              ),
          },
        ]}
        rows={contacts.map((item) => ({ key: item._id, data: item }))}
        empty="Koi contact message nahi"
      />
    </div>
  );

  const renderReviews = () => (
    <div className="panel">
      <div className="panel__head">
        <div>
          <h3>Guest reviews</h3>
          <small>{reviews.length} reviews · {reviews.filter((r) => r.rating >= 4).length} positive · {reviews.filter((r) => r.rating <= 2).length} negative</small>
        </div>
      </div>

      <Table
        columns={[
          { key: "guest", label: "Guest", render: (row) => (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              <span className="avatar" style={{ width: 28, height: 28, fontSize: "0.64rem" }}>
                {initials(row.user?.fullName || row.user?.name || "G")}
              </span>
              <span>
                <span className="cell-strong" style={{ display: "block" }}>{row.user?.fullName || "Guest"}</span>
                <small className="cell-muted">{row.user?.email || ""}</small>
              </span>
            </span>
          ) },
          { key: "phone", label: "Phone", render: (row) => row.phone || row.user?.phone || "—" },
          { key: "rating", label: "Rating", render: (row) => (
            <span style={{ color: "var(--gold)", letterSpacing: "0.1em" }}>
              {"★".repeat(row.rating)}{"☆".repeat(5 - row.rating)}
            </span>
          ) },
          { key: "guests", label: "Guests stayed", render: (row) => row.numberOfGuests || row.booking?.adults || "—" },
          { key: "stay", label: "Stay", render: (row) =>
            row.checkInDate && row.checkOutDate
              ? `${formatDate(row.checkInDate)} → ${formatDate(row.checkOutDate)}`
              : row.booking
                ? `${formatDate(row.booking.checkInDate)} → ${formatDate(row.booking.checkOutDate)}`
                : "—" },
          { key: "room", label: "Room", render: (row) => row.room ? `${row.room.roomType} · ${row.room.roomNumber}` : (row.roomType || row.category || "Hotel") },
          { key: "category", label: "About", render: (row) => row.category || "Hotel" },
          { key: "comment", label: "Review", render: (row) => (
            <span style={{ maxWidth: 260, display: "inline-block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }} title={row.comment}>
              {row.comment}
            </span>
          ) },
          { key: "date", label: "Posted", render: (row) => formatDate(row.createdAt) },
        ]}
        rows={reviews.map((item) => ({ key: item._id, data: item }))}
        empty="Koi review nahi"
      />
    </div>
  );

  const renderInvoices = () => (
    <div className="panel">
      <div className="panel__head">
        <div>
          <h3>{role === "guest" ? "My invoices" : "Billing ledger"}</h3>
          <small>{invoices.length} invoices</small>
        </div>
      </div>

      <Table
        columns={[
          { key: "number", label: "Invoice", render: (row) => <span className="cell-strong">{row.invoiceNumber || row._id?.slice(-6)}</span> },
          ...(isStaff
            ? [{ key: "guest", label: "Guest", render: (row) => row.guest?.fullName || row.booking?.guest?.fullName || "—" }]
            : []),
          { key: "total", label: "Total", render: (row) => formatMoney(row.totalAmount) },
          { key: "balance", label: "Balance", render: (row) => formatMoney(row.balanceDue) },
          { key: "status", label: "Payment", render: (row) => <StatusPill value={row.paymentStatus} /> },
          {
            key: "actions",
            label: "",
            render: (row) => (
              <div className="toolbar">
                <a
                  className="btn btn--ghost btn--sm"
                  href={`/api/invoices/${row._id}/print`}
                  target="_blank"
                  rel="noreferrer"
                >
                  PDF
                </a>
                {canFrontDesk ? (
                  <button
                    type="button"
                    className="btn btn--sm"
                    disabled={busyId === `mail-${row._id}`}
                    onClick={() =>
                      act(`mail-${row._id}`, `/invoices/${row._id}/email`, { method: "POST" }, "Invoice guest ko email kar diya.")
                    }
                  >
                    Email
                  </button>
                ) : null}
              </div>
            ),
          },
        ]}
        rows={invoices.map((invoice) => ({ key: invoice._id, data: invoice }))}
        empty="Koi invoice nahi"
      />
    </div>
  );

  const renderGuests = () => (
    <div className="panel">
      <div className="panel__head">
        <div>
          <h3>Guest profiles</h3>
          <small>{guests.length} guests</small>
        </div>
      </div>

      <Table
        columns={[
          {
            key: "name",
            label: "Guest",
            render: (row) => (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
                <span className="avatar" style={{ width: 28, height: 28, fontSize: "0.64rem" }}>
                  {initials(row.fullName)}
                </span>
                <span>
                  <span className="cell-strong" style={{ display: "block" }}>{row.fullName}</span>
                  <small className="cell-muted">{row.email}</small>
                </span>
              </span>
            ),
          },
          { key: "phone", label: "Phone", render: (row) => row.phone || "—" },
          { key: "status", label: "Status", render: (row) => <StatusPill value={row.status} /> },
          { key: "consent", label: "GDPR", render: (row) => (row.gdprConsent ? "Consented" : "—") },
          { key: "joined", label: "Joined", render: (row) => formatDate(row.createdAt) },
        ]}
        rows={guests.map((guest) => ({ key: guest._id, data: guest }))}
        empty="Koi guest profile nahi"
      />
    </div>
  );

  const renderTeam = () => (
    <div className="panel">
      <div className="panel__head">
        <div>
          <h3>Team roster</h3>
          <small>{staffList.length} staff profiles · aaj availability update karein</small>
        </div>
        {isAdmin ? (
          <button type="button" className="btn btn--sm" onClick={() => setStaffModal(true)}>
            Add new team
          </button>
        ) : null}
      </div>

      <Table
        columns={[
          {
            key: "name",
            label: "Name",
            render: (row) => (
              <span className="cell-strong">
                {row.fullName || row.user?.fullName || "—"}
              </span>
            ),
          },
          { key: "email", label: "Email", render: (row) => row.email || row.user?.email || "—" },
          { key: "position", label: "Position", render: (row) => row.position || "—" },
          { key: "teamName", label: "Team", render: (row) => row.teamName || "—" },
          { key: "department", label: "Department", render: (row) => row.department || "—" },
          { key: "role", label: "Role", render: (row) => <StatusPill value={row.user?.role || row.role || "staff"} /> },
          {
            key: "availability",
            label: "Today",
            render: (row) => (
              <select
                className="select"
                style={{ padding: "8px 34px 8px 12px", fontSize: "0.82rem" }}
                value={row.availability || "Not Available"}
                disabled={busyId === `avail-${row._id}`}
                aria-label={`Today availability for ${row.fullName || row.user?.fullName || "staff"}`}
                onChange={(event) =>
                  act(
                    `avail-${row._id}`,
                    `/staff/${row._id}`,
                    { method: "PUT", body: { availability: event.target.value } },
                    `${row.fullName || "Staff"} → ${event.target.value}`,
                  )
                }
              >
                {["Available", "Not Available"].map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            ),
          },
          { key: "status", label: "Status", render: (row) => <StatusPill value={row.status || row.user?.status} /> },
        ]}
        rows={staffList.map((member) => ({ key: member._id, data: member }))}
        empty="Koi staff profile nahi"
      />
    </div>
  );

  const renderReports = () => {
    const revenueSummary = revenue?.summary || revenue || {};
    const occupancySummary = occupancy?.summary || occupancy || {};

    const renderSummary = (summary) => {
      const entries = Object.entries(summary).filter(
        ([, value]) => typeof value === "number" || (typeof value === "string" && value.length < 32),
      );

      if (!entries.length) return <Empty title="Report me abhi numbers nahi" />;

      return (
        <div className="table-wrap">
          <table className="data">
            <tbody>
              {entries.map(([key, value]) => (
                <tr key={key}>
                  <td className="cell-muted">{key}</td>
                  <td className="cell-strong" style={{ textAlign: "right" }}>
                    {typeof value === "number" && key.toLowerCase().includes("revenue")
                      ? formatMoney(value)
                      : String(value)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    };

    return (
      <div className="grid-2 grid-2--even">
        <div className="panel">
          <div className="panel__head">
            <div>
              <h3>Revenue report</h3>
              <small>All-time summary from the API</small>
            </div>
            <span className="pill pill--gold">Live</span>
          </div>
          {renderSummary(revenueSummary)}
        </div>

        <div className="panel">
          <div className="panel__head">
            <div>
              <h3>Occupancy report</h3>
              <small>Property-wide performance</small>
            </div>
            <span className="pill pill--gold">Live</span>
          </div>
          {renderSummary(occupancySummary)}
        </div>

        <div className="panel" style={{ gridColumn: "1 / -1" }}>
          <div className="panel__head">
            <div>
              <h3>Revenue rhythm</h3>
              <small>Booking value by month · last 6 months</small>
            </div>
          </div>
          <BarChart3D items={revenueSeries} formatter={(value) => formatMoney(value)} />
        </div>
      </div>
    );
  };

  const renderProfile = () => (
    <div className="grid-2">
      <div className="panel">
        <div className="panel__head">
          <div>
            <h3>My profile</h3>
            <small>LuxuryStay member</small>
          </div>
          <span className="pill pill--gold">{user?.role}</span>
        </div>

        <div style={{ display: "flex", gap: 16, alignItems: "center", marginBottom: 22 }}>
          <span className="avatar" style={{ width: 62, height: 62, fontSize: "1.1rem" }}>
            {initials(user?.fullName)}
          </span>
          <div>
            <h3 style={{ margin: 0, fontSize: "1.35rem" }}>{user?.fullName}</h3>
            <small className="cell-muted">{user?.email}</small>
          </div>
        </div>

        <table className="data">
          <tbody>
            <tr><td className="cell-muted">Phone</td><td className="cell-strong">{user?.phone || "—"}</td></tr>
            <tr><td className="cell-muted">Nationality</td><td className="cell-strong">{user?.nationality || "—"}</td></tr>
            <tr><td className="cell-muted">Address</td><td className="cell-strong">{user?.address || "—"}</td></tr>
            <tr><td className="cell-muted">GDPR consent</td><td className="cell-strong">{user?.gdprConsent ? "Given" : "Not given"}</td></tr>
            <tr><td className="cell-muted">Bed preference</td><td className="cell-strong">{user?.preferences?.bedType || "No preference"}</td></tr>
          </tbody>
        </table>
      </div>

      <div className="panel">
        <div className="panel__head">
          <div>
            <h3>Your stay preferences</h3>
            <small>Saved to your guest profile</small>
          </div>
        </div>
        <p className="form-note">
          Preferences backend me <code>PUT /api/preferences</code> se update hoti hain. Ye values
          reception desk ko check-in ke waqt dikhti hain.
        </p>
        <div className="toolbar" style={{ marginTop: 14 }}>
          {["bedType", "smokingPreference", "accessibilityRequirements"].map((key) => (
            <span className="pill" key={key}>
              {key}: {user?.preferences?.[key] || "No preference"}
            </span>
          ))}
        </div>
      </div>
    </div>
  );

  const renderSettings = () => (
    <div className="grid-2 grid-2--even">
      <div className="panel">
        <div className="panel__head">
          <div>
            <h3>Hotel settings</h3>
            <small>Taxes and currency used on every invoice</small>
          </div>
        </div>

        <form
          className="auth__form"
          style={{ width: "100%", marginTop: 0 }}
          onSubmit={async (event) => {
            event.preventDefault();
            setSettingsBusy(true);
            try {
              const res = await api("/settings", {
                method: "PUT",
                body: {
                  taxRate: Number(settingsForm.taxRate),
                  currency: settingsForm.currency,
                },
              });
              setSettings(pickObject(res, ["settings"]));
              notify("Settings update ho gayi.");
              await load(true);
            } catch (err) {
              notify(err.message, "bad");
            } finally {
              setSettingsBusy(false);
            }
          }}
        >
          <div className="field">
            <label htmlFor="taxRate">Tax rate (%)</label>
            <input
              id="taxRate"
              className="input"
              type="number"
              min="0"
              max="100"
              step="0.5"
              value={settingsForm.taxRate}
              onChange={(event) => setSettingsForm({ ...settingsForm, taxRate: event.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="currency">Currency</label>
            <input
              id="currency"
              className="input"
              type="text"
              value={settingsForm.currency}
              onChange={(event) => setSettingsForm({ ...settingsForm, currency: event.target.value })}
            />
          </div>
          <button type="submit" className="btn" disabled={settingsBusy}>
            {settingsBusy ? "Saving…" : "Save settings"}
          </button>
        </form>
      </div>

      <div className="panel">
        <div className="panel__head">
          <div>
            <h3>Database backups</h3>
            <small>Automated daily + on-demand</small>
          </div>
        </div>
        <p className="form-note">
          Backups <code>server/backups/</code> me JSON files ke roop me likhe jate hain. Scheduler
          har 24 ghante chalta hai.
        </p>
        <div className="toolbar" style={{ marginTop: 16 }}>
          <button
            type="button"
            className="btn"
            disabled={busyId === "backup"}
            onClick={async () => {
              setBusyId("backup");
              try {
                const res = await api("/settings/backup", { method: "POST" });
                notify(`Backup ban gaya: ${res?.backup?.fileName || "JSON file"}`);
              } catch (err) {
                notify(err.message, "bad");
              } finally {
                setBusyId("");
              }
            }}
          >
            {busyId === "backup" ? "Backing up…" : "Create backup now"}
          </button>
        </div>
        {settings ? (
          <div className="toolbar" style={{ marginTop: 18 }}>
            <span className="pill">Tax {settings.taxRate ?? "—"}%</span>
            <span className="pill">Currency {settings.currency || "—"}</span>
          </div>
        ) : null}
      </div>
    </div>
  );

  const renderGym = () => (
    <div className="panel">
      <div className="panel__head">
        <div>
          <h3>Gym</h3>
          <small>Fitness area management</small>
        </div>
      </div>
      <p className="form-note">
        Gym access is offered as an add-on during reservation and shows up on the invoice. Room
        inventory and capacity are managed from the Rooms tab.
      </p>
      <div className="toolbar" style={{ marginTop: 14 }}>
        <span className="pill">Add-on: Gym</span>
        <span className="pill">Price: per night</span>
      </div>
    </div>
  );

  const renderSpa = () => (
    <div className="panel">
      <div className="panel__head">
        <div>
          <h3>Spa</h3>
          <small>Spa &amp; wellness area</small>
        </div>
      </div>
      <p className="form-note">
        Spa access is offered as an add-on during reservation and shows up on the invoice. Room
        inventory and capacity are managed from the Rooms tab.
      </p>
      <div className="toolbar" style={{ marginTop: 14 }}>
        <span className="pill">Add-on: Spa</span>
        <span className="pill">Price: per night</span>
      </div>
    </div>
  );

  const renderKids = () => (
    <div className="panel">
      <div className="panel__head">
        <div>
          <h3>Kids area</h3>
          <small>Children's play area</small>
        </div>
      </div>
      <p className="form-note">
        Kids area access is offered as an add-on during reservation and shows up on the invoice. Room
        inventory and capacity are managed from the Rooms tab.
      </p>
      <div className="toolbar" style={{ marginTop: 14 }}>
        <span className="pill">Add-on: Kids area</span>
        <span className="pill">Price: per night</span>
      </div>
    </div>
  );

  const views = {
    overview: renderOverview,
    bookings: renderBookings,
    rooms: renderRooms,
    housekeeping: renderHousekeeping,
    maintenance: renderMaintenance,
    contacts: renderContacts,
    reviews: renderReviews,
    invoices: renderInvoices,
    guests: renderGuests,
    staff: renderTeam,
    reports: renderReports,
    profile: renderProfile,
    settings: renderSettings,
    gym: renderGym,
    spa: renderSpa,
    kids: renderKids,
  };

  const renderView = views[tab] || views.overview;

  return (
    <div className="dash">
      <aside className={`dash__side ${menuOpen ? "is-open" : ""}`}>
        <Link to="/" className="brand">
          <span className="brand__mark">LS</span>
          <span>
            LuxuryStay
            <small>Control room</small>
          </span>
        </Link>

        <nav className="dash__nav" aria-label="Dashboard sections">
          {nav.map((item) => (
            <button
              key={item.key}
              type="button"
              className={tab === item.key ? "active" : ""}
              onClick={() => {
                setTab(item.key);
                setMenuOpen(false);
              }}
            >
              <span className="icon" aria-hidden="true">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="dash__user">
          <div className="dash__user-id">
            <span className="avatar" style={{ width: 38, height: 38, fontSize: "0.72rem" }}>
              {initials(user?.fullName)}
            </span>
            <span style={{ minWidth: 0 }}>
              <strong>{user?.fullName}</strong>
              <small>{user?.role}</small>
            </span>
          </div>
          <div className="toolbar">
            <Link to="/" className="btn btn--ghost btn--sm">Site</Link>
            <button type="button" className="btn btn--sm" onClick={logout}>Sign out</button>
          </div>
        </div>
      </aside>

      <main className="dash__main">
        <div className="dash__mobile">
          <button
            type="button"
            className="nav__toggle"
            aria-label="Toggle dashboard menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((value) => !value)}
          >
            ☰
          </button>
          <span className="brand" style={{ fontSize: "1.05rem" }}>
            <span className="brand__mark" style={{ width: 30, height: 30 }}>LS</span>
            Control room
          </span>
        </div>

        <div className="dash__topbar">
          <div>
            <span className="eyebrow">{role === "guest" ? "Guest space" : "Operations"}</span>
            <h1>{activeNav?.label}</h1>
            <p>
              {role === "guest"
                ? "Aapki reservations, invoices aur preferences ek jagah."
                : "Live property data from the LuxuryStay API — bookings, rooms, billing and operations."}
            </p>
          </div>

          <div className="toolbar">
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => load(true)}
              disabled={refreshing}
            >
              {refreshing ? "Refreshing…" : "Refresh"}
            </button>
            <Link to="/rooms" className="btn btn--sm">Book a suite</Link>
          </div>
        </div>

        {error ? <div style={{ marginBottom: 20 }}><Banner tone="bad">{error}</Banner></div> : null}

        {loading ? <Loader label="Loading dashboard" /> : renderView()}
      </main>

      {roomModal ? (
        <Modal
          title="Add a room"
          subtitle="Room inventory backend me turant add ho jayega"
          onClose={() => setRoomModal(false)}
        >
          <form
            className="auth__form"
            style={{ width: "100%", marginTop: 0 }}
            onSubmit={async (event) => {
              event.preventDefault();
              setRoomFormError("");
              try {
                await api("/rooms", {
                  method: "POST",
                  body: {
                    roomNumber: roomForm.roomNumber.trim(),
                    roomType: roomForm.roomType,
                    pricePerNight: Number(roomForm.pricePerNight),
                    capacity: Number(roomForm.capacity),
                    floor: Number(roomForm.floor),
                    description: roomForm.description,
                    amenities: roomForm.amenities
                      .split(",")
                      .map((item) => item.trim())
                      .filter(Boolean),
                  },
                });
                setRoomModal(false);
                notify(`Room ${roomForm.roomNumber} add ho gaya.`);
                setRoomForm({ ...roomForm, roomNumber: "", description: "" });
                await load(true);
              } catch (err) {
                setRoomFormError(err.message);
              }
            }}
          >
            {roomFormError ? <div className="form-error">{roomFormError}</div> : null}

            <div className="field--row">
              <div className="field">
                <label htmlFor="roomNumber">Room number</label>
                <input
                  id="roomNumber"
                  className="input"
                  value={roomForm.roomNumber}
                  onChange={(event) => setRoomForm({ ...roomForm, roomNumber: event.target.value })}
                  placeholder="204"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="roomType">Room type</label>
                <select
                  id="roomType"
                  className="select"
                  value={roomForm.roomType}
                  onChange={(event) => setRoomForm({ ...roomForm, roomType: event.target.value })}
                >
                  {["Standard", "Deluxe", "Suite", "Luxury", "Presidential"].map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="field--row">
              <div className="field">
                <label htmlFor="pricePerNight">Rate per night</label>
                <input
                  id="pricePerNight"
                  className="input"
                  type="number"
                  min="0"
                  value={roomForm.pricePerNight}
                  onChange={(event) => setRoomForm({ ...roomForm, pricePerNight: event.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="capacity">Capacity</label>
                <input
                  id="capacity"
                  className="input"
                  type="number"
                  min="1"
                  value={roomForm.capacity}
                  onChange={(event) => setRoomForm({ ...roomForm, capacity: event.target.value })}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="floor">Floor</label>
              <input
                id="floor"
                className="input"
                type="number"
                min="0"
                value={roomForm.floor}
                onChange={(event) => setRoomForm({ ...roomForm, floor: event.target.value })}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="amenities">Amenities (comma separated)</label>
              <input
                id="amenities"
                className="input"
                value={roomForm.amenities}
                onChange={(event) => setRoomForm({ ...roomForm, amenities: event.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="description">Description</label>
              <textarea
                id="description"
                className="textarea"
                rows="2"
                value={roomForm.description}
                onChange={(event) => setRoomForm({ ...roomForm, description: event.target.value })}
              />
            </div>

            <button type="submit" className="btn">Add room</button>
          </form>
        </Modal>
      ) : null}

      {staffModal ? (
        <Modal
          title="Add team member"
          subtitle="Staff profile + login account backend me turant banega"
          onClose={() => setStaffModal(false)}
        >
          <form
            className="auth__form"
            style={{ width: "100%", marginTop: 0 }}
            onSubmit={async (event) => {
              event.preventDefault();
              setStaffFormError("");
              try {
                await api("/staff", {
                  method: "POST",
                  body: {
                    fullName: staffForm.fullName.trim(),
                    email: staffForm.email.trim(),
                    password: staffForm.password,
                    phone: staffForm.phone.trim(),
                    position: staffForm.position.trim(),
                    department: staffForm.department,
                    salary: Number(staffForm.salary),
                    address: staffForm.address,
                    teamName: staffForm.teamName,
                    availability: staffForm.availability,
                  },
                });
                setStaffModal(false);
                notify(`${staffForm.fullName} team me add ho gaya.`);
                setStaffForm({
                  fullName: "",
                  email: "",
                  password: "",
                  phone: "",
                  position: "",
                  department: "Reception",
                  salary: 50000,
                  address: "",
                  teamName: "",
                  availability: "Not Available",
                });
                await load(true);
              } catch (err) {
                setStaffFormError(err.message);
              }
            }}
          >
            {staffFormError ? <div className="form-error">{staffFormError}</div> : null}

            <div className="field--row">
              <div className="field">
                <label htmlFor="staffName">Full name</label>
                <input
                  id="staffName"
                  className="input"
                  value={staffForm.fullName}
                  onChange={(event) => setStaffForm({ ...staffForm, fullName: event.target.value })}
                  placeholder="Ayesha Khan"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="staffEmail">Email</label>
                <input
                  id="staffEmail"
                  className="input"
                  type="email"
                  value={staffForm.email}
                  onChange={(event) => setStaffForm({ ...staffForm, email: event.target.value })}
                  placeholder="ayesha@luxurystay.com"
                  required
                />
              </div>
            </div>

            <div className="field--row">
              <div className="field">
                <label htmlFor="staffPassword">Password</label>
                <input
                  id="staffPassword"
                  className="input"
                  type="password"
                  value={staffForm.password}
                  onChange={(event) => setStaffForm({ ...staffForm, password: event.target.value })}
                  placeholder="Min 8 characters"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="staffPhone">Phone</label>
                <input
                  id="staffPhone"
                  className="input"
                  value={staffForm.phone}
                  onChange={(event) => setStaffForm({ ...staffForm, phone: event.target.value })}
                  placeholder="03001234567"
                  required
                />
              </div>
            </div>

            <div className="field--row">
              <div className="field">
                <label htmlFor="staffPosition">Position</label>
                <input
                  id="staffPosition"
                  className="input"
                  value={staffForm.position}
                  onChange={(event) => setStaffForm({ ...staffForm, position: event.target.value })}
                  placeholder="Front Desk Officer"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="staffDepartment">Department</label>
                <select
                  id="staffDepartment"
                  className="select"
                  value={staffForm.department}
                  onChange={(event) => setStaffForm({ ...staffForm, department: event.target.value })}
                >
                  {["Reception", "Housekeeping", "Kitchen", "Security", "Management", "Maintenance", "Spa", "Kids Area", "Gym"].map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="field--row">
              <div className="field">
                <label htmlFor="staffSalary">Salary</label>
                <input
                  id="staffSalary"
                  className="input"
                  type="number"
                  min="0"
                  value={staffForm.salary}
                  onChange={(event) => setStaffForm({ ...staffForm, salary: event.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="staffTeam">Team name</label>
                <input
                  id="staffTeam"
                  className="input"
                  value={staffForm.teamName}
                  onChange={(event) => setStaffForm({ ...staffForm, teamName: event.target.value })}
                  placeholder="Front Desk Team"
                />
              </div>
            </div>

            <div className="field--row">
              <div className="field">
                <label htmlFor="staffAvailability">Today availability</label>
                <select
                  id="staffAvailability"
                  className="select"
                  value={staffForm.availability}
                  onChange={(event) => setStaffForm({ ...staffForm, availability: event.target.value })}
                >
                  {["Available", "Not Available"].map((status) => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="field">
              <label htmlFor="staffAddress">Address</label>
              <input
                id="staffAddress"
                className="input"
                value={staffForm.address}
                onChange={(event) => setStaffForm({ ...staffForm, address: event.target.value })}
              />
            </div>

            <button type="submit" className="btn">Add new team</button>
          </form>
        </Modal>
      ) : null}

      {toast ? (
        <div className={`toast ${toast.tone === "bad" ? "toast--bad" : ""}`} role="status">
          {toast.message}
        </div>
      ) : null}
    </div>
  );
}
