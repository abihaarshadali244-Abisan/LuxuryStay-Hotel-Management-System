import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  api,
  formatDate,
  formatMoney,
  getToken,
  initials,
  pickList,
  pickObject,
} from "../api";
import Tilt from "../components/TiltCard";
import {
  AnimatedNumber,
  Banner,
  BarChart3D,
  Donut3D,
  Empty,
  KpiCard,
  Loader,
  LineChart,
  LineChart2,
  Modal,
  OccupancyRing,
  ProgressBars,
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
              <th key={column.key} className={column.className}>{column.label}</th>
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
  const [maintenanceRoom, setMaintenanceRoom] = useState(null);
  const [maintenanceForm, setMaintenanceForm] = useState({
    title: "",
    description: "",
    category: "Other",
    priority: "Medium",
  });
  const [maintenanceError, setMaintenanceError] = useState("");
  const [maintenanceBusy, setMaintenanceBusy] = useState(false);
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

  // Fetch the invoice PDF with the auth header, then save it via a blob URL
  // (a plain <a href> cannot send the bearer token).
  const downloadInvoice = async (row) => {
    const docKey = row.docKey || row._id;
    const variant = row.printVariant || "";
    setBusyId(`pdf-${docKey}`);
    try {
      const res = await fetch(`/api/invoices/${row._id}/print${variant ? `?variant=${variant}` : ""}`, {
        headers: { Authorization: `Bearer ${getToken()}` },
        credentials: "include",
      });
      if (!res.ok) throw new Error("Invoice PDF generate nahi ho saka.");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${row.invoiceNumber || "invoice"}${variant ? `-${variant}` : ""}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      notify(err.message || "Invoice PDF download failed.", "bad");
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
    <div className="stack" style={{ background: "var(--bg-1)", padding: "32px 0" }}>
      {/* Hero Banner - Enhanced */}
      <div style={{
        background: "linear-gradient(135deg, var(--surface) 0%, var(--surface-2) 50%, var(--surface) 100%)",
        borderRadius: "28px", padding: "48px 40px", marginBottom: "36px",
        border: "1px solid var(--line)", position: "relative", overflow: "hidden",
        boxShadow: "0 24px 64px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.1)"
      }}>
        <div style={{ position: "relative", zIndex: 2 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "16px", marginBottom: "16px" }}>
            <div style={{ width: 64, height: 64, background: "linear-gradient(135deg, var(--gold), var(--gold-bright))", borderRadius: "16px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "2rem", color: "var(--bg)", boxShadow: "0 8px 24px rgba(252, 148, 88, 0.4)" }}>
              ◎
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: "2.4rem", fontWeight: 800, color: "var(--text)", marginBottom: "4px", letterSpacing: "-0.5px" }}>
                Dashboard Overview
              </h2>
              <p style={{ margin: 0, color: "var(--text-soft)", fontSize: "1.05rem" }}>
                Welcome back, <strong style={{ color: "var(--gold)" }}>{user?.fullName || "Guest"}</strong>. Here's your property performance at a glance.
              </p>
            </div>
          </div>
          <div style={{ display: "flex", gap: "16px", marginTop: "24px", flexWrap: "wrap" }}>
            <div style={{ background: "rgba(252, 148, 88, 0.1)", border: "1px solid rgba(252, 148, 88, 0.3)", borderRadius: "12px", padding: "12px 20px", display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ color: "var(--gold)", fontSize: "1.2rem" }}>▤</span>
              <span style={{ color: "var(--text)", fontSize: "0.9rem", fontWeight: 600 }}>{bookings.length} Reservations</span>
            </div>
            <div style={{ background: "rgba(252, 148, 88, 0.1)", border: "1px solid rgba(252, 148, 88, 0.3)", borderRadius: "12px", padding: "12px 20px", display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ color: "var(--gold)", fontSize: "1.2rem" }}>▦</span>
              <span style={{ color: "var(--text)", fontSize: "0.9rem", fontWeight: 600 }}>{rooms.length} Rooms</span>
            </div>
            <div style={{ background: "rgba(252, 148, 88, 0.1)", border: "1px solid rgba(252, 148, 88, 0.3)", borderRadius: "12px", padding: "12px 20px", display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ color: "var(--gold)", fontSize: "1.2rem" }}>₨</span>
              <span style={{ color: "var(--text)", fontSize: "0.9rem", fontWeight: 600 }}>{formatMoney(staffTotalRevenue)}</span>
            </div>
          </div>
        </div>
        <div style={{ position: "absolute", right: 40, top: "50%", transform: "translateY(-50%)", opacity: 0.08, fontSize: "12rem", color: "var(--gold)", lineHeight: 1 }}>
          ◎
        </div>
      </div>

      {/* KPI Cards - Enhanced */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "20px", marginBottom: "36px" }}>
        {kpis.map((kpi, index) => (
          <div key={kpi.label} style={{
            background: "linear-gradient(135deg, var(--surface) 0%, var(--surface-2) 100%)",
            borderRadius: "20px", padding: "24px",
            border: "1px solid var(--line)", transition: "all 0.4s cubic-bezier(0.4, 0, 0.2, 1)", cursor: "pointer",
            position: "relative", overflow: "hidden",
            boxShadow: "0 8px 32px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.05)"
          }} onMouseOver={(e) => { e.currentTarget.style.transform = "translateY(-6px) scale(1.02)"; e.currentTarget.style.borderColor = "var(--gold)"; e.currentTarget.style.boxShadow = "0 16px 48px rgba(252, 148, 88, 0.25)"; }}
             onMouseOut={(e) => { e.currentTarget.style.transform = "translateY(0) scale(1)"; e.currentTarget.style.borderColor = "var(--line)"; e.currentTarget.style.boxShadow = "0 8px 32px rgba(0,0,0,0.3)"; }}>
            <div style={{ position: "absolute", top: 0, right: 0, width: 80, height: 80, background: "radial-gradient(circle, rgba(252, 148, 88, 0.1) 0%, transparent 70%)", borderRadius: "0 20px 0 0" }} />
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
              <div style={{ width: 44, height: 44, background: "linear-gradient(135deg, rgba(252, 148, 88, 0.2), rgba(252, 148, 88, 0.05))", borderRadius: "12px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.4rem", color: "var(--gold)", border: "1px solid rgba(252, 148, 88, 0.3)" }}>
                {kpi.icon}
              </div>
              <div style={{ textAlign: "right" }}>
                <span style={{ fontSize: "0.65rem", color: "var(--text-soft)", textTransform: "uppercase", letterSpacing: "1.5px", display: "block" }}>{kpi.label}</span>
              </div>
            </div>
            <p style={{ margin: 0, fontSize: "1.8rem", fontWeight: 800, color: "var(--text)", letterSpacing: "-0.5px" }}>{kpi.value}</p>
            {kpi.note && <p style={{ margin: "8px 0 0", fontSize: "0.75rem", color: "var(--text-soft)", opacity: 0.7 }}>{kpi.note}</p>}
          </div>
        ))}
      </div>

      {/* Main Content Grid - Enhanced */}
      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "28px", marginBottom: "28px" }}>
        {/* Revenue Chart - Left */}
        <div className="panel" style={{ borderRadius: "24px", border: "1px solid var(--line)", background: "var(--surface)", boxShadow: "0 12px 40px rgba(0,0,0,0.4)", overflow: "hidden" }}>
          <div className="panel__head" style={{ padding: "24px 28px", borderBottom: "1px solid var(--line)", background: "linear-gradient(135deg, var(--surface-2) 0%, var(--surface) 100%)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <h3 style={{ margin: 0, fontSize: "1.3rem", fontWeight: 700, color: "var(--text)" }}>Revenue & Occupancy</h3>
                <small style={{ color: "var(--text-soft)", opacity: 0.8, fontSize: "0.8rem" }}>Last 6 months performance</small>
              </div>
              <div style={{ background: "var(--gold)", color: "var(--bg)", padding: "6px 14px", borderRadius: "20px", fontSize: "0.75rem", fontWeight: 700 }}>
                Live
              </div>
            </div>
          </div>
          <div style={{ padding: "28px" }}>
            <BarChart3D items={revenueSeries} formatter={(value) => formatMoney(value)} style={{ height: 300 }} />
          </div>
        </div>

        {/* Room Status Donut - Right */}
        <div className="panel" style={{ borderRadius: "24px", border: "1px solid var(--line)", background: "var(--surface)", boxShadow: "0 12px 40px rgba(0,0,0,0.4)", overflow: "hidden" }}>
          <div className="panel__head" style={{ padding: "24px 28px", borderBottom: "1px solid var(--line)", background: "linear-gradient(135deg, var(--surface-2) 0%, var(--surface) 100%)" }}>
            <div>
              <h3 style={{ margin: 0, fontSize: "1.3rem", fontWeight: 700, color: "var(--text)" }}>Room Status</h3>
              <small style={{ color: "var(--text-soft)", opacity: 0.8, fontSize: "0.8rem" }}>Live across property</small>
            </div>
          </div>
          <div style={{ padding: "28px" }}>
            <Donut3D
              pct={(rooms.filter(r => r.status === "Occupied").length / Math.max(rooms.length, 1)) * 100}
              centerLabel="Occupied"
              legend={[
                { label: "Available", value: rooms.filter(r => r.status === "Available").length, color: "#22c55e" },
                { label: "Occupied", value: rooms.filter(r => r.status === "Occupied").length, color: "#f59e0b" },
                { label: "Reserved", value: rooms.filter(r => r.status === "Reserved").length, color: "#3b82f6" },
                { label: "Cleaning", value: rooms.filter(r => r.status === "Cleaning").length, color: "#8b5cf6" },
                { label: "Maintenance", value: rooms.filter(r => r.status === "Maintenance").length, color: "#ef4444" },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Secondary Grid - Enhanced */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "28px", marginBottom: "28px" }}>
        {/* Operations Queue */}
        <div className="panel" style={{ borderRadius: "24px", border: "1px solid var(--line)", background: "var(--surface)", boxShadow: "0 12px 40px rgba(0,0,0,0.4)", overflow: "hidden" }}>
          <div className="panel__head" style={{ padding: "24px 28px", borderBottom: "1px solid var(--line)", background: "linear-gradient(135deg, var(--surface-2) 0%, var(--surface) 100%)" }}>
            <div>
              <h3 style={{ margin: 0, fontSize: "1.3rem", fontWeight: 700, color: "var(--text)" }}>Operations Queue</h3>
              <small style={{ color: "var(--text-soft)", opacity: 0.8, fontSize: "0.8rem" }}>Housekeeping & maintenance</small>
            </div>
          </div>
          <div style={{ padding: "28px" }}>
            <ProgressBars
              items={[
                { label: "Cleaning tasks", value: housekeeping.filter(t => t.status !== "Completed").length, color: "var(--gold)" },
                { label: "Maintenance", value: maintenance.filter(i => i.status !== "Resolved").length, color: "#f59e0b" },
                { label: "Unpaid invoices", value: invoices.filter(i => i.paymentStatus !== "Paid").length, color: "#ef4444" },
              ]}
              total={Math.max(housekeeping.length + maintenance.length + invoices.length, 1)}
            />
          </div>
        </div>

        {/* Bookings Trend */}
        <div className="panel" style={{ borderRadius: "24px", border: "1px solid var(--line)", background: "var(--surface)", boxShadow: "0 12px 40px rgba(0,0,0,0.4)", overflow: "hidden" }}>
          <div className="panel__head" style={{ padding: "24px 28px", borderBottom: "1px solid var(--line)", background: "linear-gradient(135deg, var(--surface-2) 0%, var(--surface) 100%)" }}>
            <div>
              <h3 style={{ margin: 0, fontSize: "1.3rem", fontWeight: 700, color: "var(--text)" }}>Bookings Trend</h3>
              <small style={{ color: "var(--text-soft)", opacity: 0.8, fontSize: "0.8rem" }}>Monthly bookings count</small>
            </div>
          </div>
          <div style={{ padding: "28px" }}>
            <LineChart2 items={revenueSeries.map((item, i) => ({ label: item.label, value: myBookings.filter(b => new Date(b.createdAt || b.checkInDate).getMonth() === i).length })).sort((a, b) => a.label.localeCompare(b.label))} formatter={(value) => value} />
          </div>
        </div>
      </div>

      {/* Latest Reservations - Full Width Enhanced */}
      <div className="panel" style={{ borderRadius: "24px", border: "1px solid var(--line)", background: "var(--surface)", boxShadow: "0 12px 40px rgba(0,0,0,0.4)", overflow: "hidden" }}>
        <div className="panel__head" style={{ padding: "24px 28px", borderBottom: "1px solid var(--line)", background: "linear-gradient(135deg, var(--surface-2) 0%, var(--surface) 100%)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <h3 style={{ margin: 0, fontSize: "1.3rem", fontWeight: 700, color: "var(--text)" }}>Latest Reservations</h3>
              <small style={{ color: "var(--text-soft)", opacity: 0.8, fontSize: "0.8rem" }}>(click to view all)</small>
            </div>
            <div style={{ background: "var(--surface-2)", padding: "6px 14px", borderRadius: "20px", fontSize: "0.75rem", color: "var(--text-soft)" }}>
              {myBookings.slice(0, 5).length} shown
            </div>
          </div>
        </div>
        <div style={{ padding: "28px" }}>
          {myBookings.slice(0, 5).length === 0 ? (
            <p style={{ color: "var(--text-soft)", fontSize: "0.95rem" }}>No bookings yet. Rooms page se pehli reservation karein.</p>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "20px" }}>
              {myBookings.slice(0, 5).map((booking) => (
                <div key={booking._id} style={{
                  background: "linear-gradient(135deg, var(--surface-2) 0%, var(--surface) 100%)",
                  borderRadius: "16px", padding: "20px",
                  border: "1px solid var(--line)", cursor: "pointer",
                  boxShadow: "0 4px 16px rgba(0,0,0,0.2)", minHeight: "280px", display: "flex", flexDirection: "column", justifyContent: "space-between"
                }} onMouseOver={(e) => { e.currentTarget.style.borderColor = "var(--gold)"; e.currentTarget.style.boxShadow = "0 8px 24px rgba(252, 148, 88, 0.2)"; }}
                   onMouseOut={(e) => { e.currentTarget.style.borderColor = "var(--line)"; e.currentTarget.style.boxShadow = "0 4px 16px rgba(0,0,0,0.2)"; }}>
                                      <div style={{ display: "flex", flexDirection: "column", gap: "8px", paddingBottom: "12px" }}>
                    <div style={{ width: 56, height: 56, borderRadius: "14px", background: "linear-gradient(135deg, var(--surface), var(--surface-2))", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, border: "1px solid var(--line)" }}>
                      <span style={{ fontSize: "1.8rem", color: "var(--gold)" }}>{booking?.room?.roomType ? booking.room.roomType.substring(0,2) : "R"}</span>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                      <strong style={{ fontSize: "0.9rem", color: "var(--text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{isStaff ? guestName(booking) : roomLabel(booking)}</strong>
                      <small style={{ color: "var(--text-soft)", fontSize: "0.65rem" }}>{isStaff ? roomLabel(booking) : booking.confirmationCode}</small>
                    </div>
                    <StatusPill value={booking.bookingStatus} /></div>
                  <div style={{ display: "flex", justifyContent: "space-between", width: "100%", paddingTop: "8px", borderTop: "1px solid var(--line)", color: "var(--text-soft)", fontSize: "0.7rem" }}>
                    <div style={{ flex: 1, minWidth: 0, textAlign: "start" }}>
                      <small>Check-in</small>
                      <span style={{ color: "var(--text)", fontSize: "0.85rem", fontWeight: 600 }}>{formatDate(booking.checkInDate)}</span>
                    </div>
                    <div style={{ textAlign: "center", flex: 1 }}>
                      <small>Check-out</small>
                      <span style={{ color: "var(--text)", fontSize: "0.85rem", fontWeight: 600 }}>{formatDate(booking.checkOutDate)}</span>
                    </div>
                    <div style={{ textAlign: "end", flex: 1 }}>
                      <small>Total</small>
                      <span style={{ color: "var(--gold)", fontSize: "1rem", fontWeight: 700 }}>{formatMoney(booking.totalPrice)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );  const renderBookings = () => {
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
      { key: "code", label: "Code", className: "cell-code", render: (row) => <span className="cell-strong">{row.confirmationCode || "—"}</span> },
      {
        key: "guest",
        label: "Guest",
        className: "cell-guest",
        render: (row) => (
          <div style={{ display: "grid", gap: 2, maxWidth: 135 }}>
            <span>{isStaff ? guestName(row) : "You"}</span>
            {row.specialRequests ? (
              <small
                className="cell-muted"
                style={{ fontSize: "0.72rem", lineHeight: 1.4, whiteSpace: "normal" }}
                title={row.specialRequests}
              >
                <strong style={{ fontWeight: 600 }}>Request:</strong> {row.specialRequests}
              </small>
            ) : null}
          </div>
        ),
      },
      { key: "room", label: "Room", className: "cell-room", render: (row) => roomLabel(row) },
      { key: "dates", label: "Stay", className: "cell-stay", render: (row) => `${formatDate(row.checkInDate)} → ${formatDate(row.checkOutDate)}` },
      { key: "status", label: "Status", className: "cell-status", render: (row) => <StatusPill value={row.bookingStatus} /> },
      {
        key: "payment",
        label: "Payment",
        className: "cell-payment",
        render: (row) =>
          canFrontDesk ? (
            <select
              className="select"
              aria-label={`Payment status for ${row.confirmationCode || row._id}`}
              value={row.paymentStatus}
              disabled={busyId === `payment-${row._id}`}
              onChange={(event) =>
                act(
                  `payment-${row._id}`,
                  `/bookings/${row._id}/payment`,
                  { method: "PATCH", body: { paymentStatus: event.target.value } },
                  `Payment marked as ${event.target.value}`,
                )
              }
            >
              <option value="Pending">Pending</option>
              <option value="Paid">Paid</option>
              <option value="Failed">Failed</option>
              <option value="Refunded">Refunded</option>
            </select>
          ) : (
            <StatusPill value={row.paymentStatus} />
          ),
      },
      { key: "total", label: "Total", className: "cell-total", render: (row) => formatMoney(row.totalPrice) },
    ];

    if (canFrontDesk || role === "guest") columns.push({ key: "actions", label: "Actions", className: "cell-actions", render: (row) => <div className="toolbar">{row.actions}</div> });

    return (
      <div className="panel panel--bookings">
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
                style={{ padding: "8px 30px 8px 12px", fontSize: "0.82rem", minWidth: 132, width: "auto" }}
                value={row.status}
                disabled={busyId === `room-${row._id}`}
                aria-label={`Update status for room ${row.roomNumber}`}
                onChange={(event) => {
                  const nextStatus = event.target.value;
                  if (nextStatus === "Maintenance") {
                    // Ask what needs fixing before the room is flagged.
                    setMaintenanceRoom(row);
                    setMaintenanceForm({ title: "", description: "", category: "Other", priority: "Medium" });
                    setMaintenanceError("");
                    return;
                  }
                  act(
                    `room-${row._id}`,
                    `/rooms/${row._id}/status`,
                    { method: "PATCH", body: { status: nextStatus } },
                    `Room ${row.roomNumber} → ${nextStatus}`,
                  );
                }}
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

  // Older tickets were auto-titled "Room 108 needs maintenance"; show the
  // requested maintenance name (or at least its category) instead.
  const maintenanceHeading = (row) => {
    const title = (row.title || "").trim();
    if (title && !/^Room\s+\S+\s+needs maintenance$/i.test(title)) return title;
    const category = (row.category || "").trim();
    return `${category || "Other"} maintenance required`;
  };

  const renderMaintenance = () => (
    <div className="panel">
      <div className="panel__head">
        <div>
          <h3>Maintenance requests</h3>
          <small>{maintenance.filter((item) => item.status !== "Resolved").length} open requests</small>
        </div>
      </div>

      {maintenance.length === 0 ? (
        <p className="maint-empty">Koi maintenance request nahi</p>
      ) : (
        <div className="maint-grid">
          {maintenance.map((row) => (
            <article key={row._id} className={`maint-card${row.status === "Resolved" ? " maint-card--done" : ""}`}>
              <div className="maint-card__top">
                <span className="maint-card__room">Room {row.room?.roomNumber || "—"}</span>
                <StatusPill value={row.priority || "Medium"} />
              </div>
              <h4 className="maint-card__title">{maintenanceHeading(row)}</h4>
              {row.description ? <p className="maint-card__desc">{row.description}</p> : null}
              <div className="maint-card__meta">
                <span>{row.category || "Other"}</span>
                <span>·</span>
                <span>Reported {formatDate(row.createdAt)}</span>
              </div>
              <div className="maint-card__foot">
                <StatusPill value={row.status} />
                {row.status === "Resolved" ? (
                  <span className="cell-muted maint-card__done">Resolved</span>
                ) : (
                  <button
                    type="button"
                    className="btn btn--sm"
                    disabled={busyId === `mt-${row._id}`}
                    onClick={() =>
                      act(
                        `mt-${row._id}`,
                        `/maintenance/${row._id}/status`,
                        { method: "PATCH", body: { status: "Resolved", resolutionNotes: "Resolved from the staff dashboard." } },
                        "Maintenance resolved — room is now Available.",
                      )
                    }
                  >
                    Resolve
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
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

  // Every reservation has a Booking PDF (payment pending) from the moment it is
  // created; once the payment is marked Paid, the Payment PDF is added too.
  const invoiceDocuments = invoices.flatMap((invoice) => {
    const bookingDoc = {
      ...invoice,
      docKey: `${invoice._id}-booking`,
      printVariant: "booking",
      documentLabel: "Booking PDF (unpaid)",
      documentTone: "#f59e0b",
      documentStatus: "Unpaid",
      documentBalance: invoice.totalAmount,
    };
    if (invoice.paymentStatus === "Paid") {
      return [
        bookingDoc,
        {
          ...invoice,
          docKey: `${invoice._id}-paid`,
          printVariant: "paid",
          documentLabel: "Payment PDF (paid)",
          documentTone: "#22c55e",
          documentStatus: "Paid",
          documentBalance: invoice.balanceDue,
        },
      ];
    }
    return [bookingDoc];
  });

  const renderInvoices = () => (
    <div className="panel panel--billing">
      <div className="panel__head">
        <div>
          <h3>{role === "guest" ? "My invoices" : "Billing ledger"}</h3>
          <small>
            {invoices.length} invoices · {invoiceDocuments.length} PDFs
          </small>
        </div>
      </div>

      <div
        style={{
          padding: "12px 18px",
          borderBottom: "1px solid var(--line)",
          background: "rgba(201,162,39,0.08)",
          fontSize: "0.82rem",
          color: "var(--text-soft)",
          lineHeight: 1.5,
        }}
      >
        Every reservation has a <strong>Booking PDF (payment pending)</strong> from the moment it is
        made. Once the payment is marked paid, the <strong>Payment PDF (paid)</strong> is added
        alongside it — both stay in Billing.
      </div>

      <Table
        columns={[
          {
            key: "document",
            label: "PDF",
            className: "cell-document",
            render: (row) => (
              <span
                style={{
                  color: row.documentTone,
                  fontWeight: 600,
                  fontSize: "0.78rem",
                  whiteSpace: "nowrap",
                }}
              >
                {row.documentLabel}
              </span>
            ),
          },
          { key: "number", label: "Invoice", render: (row) => <span className="cell-strong">{row.invoiceNumber || row._id?.slice(-6)}</span> },
          ...(isStaff
            ? [{ key: "guest", label: "Guest", render: (row) => row.guest?.fullName || row.booking?.guest?.fullName || "—" }]
            : []),
          { key: "total", label: "Total", render: (row) => formatMoney(row.totalAmount) },
          { key: "balance", label: "Balance", render: (row) => formatMoney(row.documentBalance) },
          { key: "status", label: "Payment", render: (row) => <StatusPill value={row.documentStatus} /> },
          {
            key: "actions",
            label: "",
            className: "cell-actions",
            render: (row) => (
              <div className="toolbar">
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  disabled={busyId === `pdf-${row.docKey}`}
                  onClick={() => downloadInvoice(row)}
                >
                  {busyId === `pdf-${row.docKey}` ? "PDF…" : "PDF"}
                </button>
                {canFrontDesk ? (
                  <button
                    type="button"
                    className="btn btn--sm"
                    disabled={busyId === `mail-${row.docKey}`}
                    onClick={() =>
                      act(`mail-${row.docKey}`, `/invoices/${row._id}/email`, { method: "POST" }, "Invoice guest ko email kar diya.")
                    }
                  >
                    Email
                  </button>
                ) : null}
              </div>
            ),
          },
        ]}
        rows={invoiceDocuments.map((doc) => ({ key: doc.docKey, data: doc }))}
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
                style={{ padding: "8px 30px 8px 12px", fontSize: "0.82rem", minWidth: 132, width: "auto" }}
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
          {
            key: "status",
            label: "Status",
            render: (row) => {
              const isActive = (row.status || "Active") === "Active";
              const busy = busyId === `status-${row._id}`;
              return (
                <button
                  type="button"
                  className={`pill ${isActive ? "pill--ok" : "pill--bad"}`}
                  style={{ cursor: busy ? "wait" : "pointer", border: "1px solid currentColor", background: "transparent" }}
                  disabled={busy}
                  title={isActive ? "Click to mark not active" : "Click to mark active"}
                  aria-pressed={isActive}
                  onClick={() =>
                    act(
                      `status-${row._id}`,
                      `/staff/${row._id}`,
                      { method: "PUT", body: { status: isActive ? "Inactive" : "Active" } },
                      isActive
                        ? `${row.fullName || "Staff"} → Not Active`
                        : `${row.fullName || "Staff"} → Active`,
                    )
                  }
                >
                  <span aria-hidden="true" style={{ marginRight: 6 }}>
                    {isActive ? "\u25CF" : "\u25CB"}
                  </span>
                  {isActive ? "Active" : "Not Active"}
                </button>
              );
            },
          },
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
                method: "PATCH",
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

  const renderGym = () => {
    const rows = bookings
      .filter((b) => (b.addons || []).some((a) => a.name === "Gym"))
      .map((b) => ({ key: b._id, data: b }));
    return (
      <div className="panel">
        <div className="panel__head">
          <div>
            <h3>Gym</h3>
            <small>{rows.length} booking{rows.length === 1 ? "" : "s"} with Gym add-on</small>
          </div>
        </div>
        <Table
          columns={[
            {
        key: "guest",
        label: "Guest",
        render: (row) => (
          <div style={{ display: "grid", gap: 2, maxWidth: 190 }}>
            <span>{isStaff ? guestName(row) : "You"}</span>
            {row.specialRequests ? (
              <small
                className="cell-muted"
                style={{ fontSize: "0.72rem", lineHeight: 1.4, whiteSpace: "normal" }}
                title={row.specialRequests}
              >
                <strong style={{ fontWeight: 600 }}>Request:</strong> {row.specialRequests}
              </small>
            ) : null}
          </div>
        ),
      },
            { key: "room", label: "Room", render: (row) => roomLabel(row) },
            { key: "stay", label: "Stay", render: (row) => `${formatDate(row.checkInDate)} → ${formatDate(row.checkOutDate)}` },
            { key: "addon", label: "Gym add-on", render: (row) => {
              const a = (row.addons || []).find((x) => x.name === "Gym");
              return a ? `${formatMoney(a.price)} / night` : "—";
            } },
            { key: "status", label: "Status", render: (row) => <StatusPill value={row.bookingStatus} /> },
          ]}
          rows={rows}
          empty="Koi booking Gym add-on ke saath nahi"
        />
      </div>
    );
  };

  const renderSpa = () => {
    const rows = bookings
      .filter((b) => (b.addons || []).some((a) => a.name === "Spa"))
      .map((b) => ({ key: b._id, data: b }));
    return (
      <div className="panel">
        <div className="panel__head">
          <div>
            <h3>Spa</h3>
            <small>{rows.length} booking{rows.length === 1 ? "" : "s"} with Spa add-on</small>
          </div>
        </div>
        <Table
          columns={[
            {
        key: "guest",
        label: "Guest",
        render: (row) => (
          <div style={{ display: "grid", gap: 2, maxWidth: 190 }}>
            <span>{isStaff ? guestName(row) : "You"}</span>
            {row.specialRequests ? (
              <small
                className="cell-muted"
                style={{ fontSize: "0.72rem", lineHeight: 1.4, whiteSpace: "normal" }}
                title={row.specialRequests}
              >
                <strong style={{ fontWeight: 600 }}>Request:</strong> {row.specialRequests}
              </small>
            ) : null}
          </div>
        ),
      },
            { key: "room", label: "Room", render: (row) => roomLabel(row) },
            { key: "stay", label: "Stay", render: (row) => `${formatDate(row.checkInDate)} → ${formatDate(row.checkOutDate)}` },
            { key: "addon", label: "Spa add-on", render: (row) => {
              const a = (row.addons || []).find((x) => x.name === "Spa");
              return a ? `${formatMoney(a.price)} / night` : "—";
            } },
            { key: "status", label: "Status", render: (row) => <StatusPill value={row.bookingStatus} /> },
          ]}
          rows={rows}
          empty="Koi booking Spa add-on ke saath nahi"
        />
      </div>
    );
  };

  const renderKids = () => {
    const rows = bookings
      .filter((b) => (b.addons || []).some((a) => a.name === "Kids area"))
      .map((b) => ({ key: b._id, data: b }));
    return (
      <div className="panel">
        <div className="panel__head">
          <div>
            <h3>Kids area</h3>
            <small>{rows.length} booking{rows.length === 1 ? "" : "s"} with Kids area add-on</small>
          </div>
        </div>
        <Table
          columns={[
            {
        key: "guest",
        label: "Guest",
        render: (row) => (
          <div style={{ display: "grid", gap: 2, maxWidth: 190 }}>
            <span>{isStaff ? guestName(row) : "You"}</span>
            {row.specialRequests ? (
              <small
                className="cell-muted"
                style={{ fontSize: "0.72rem", lineHeight: 1.4, whiteSpace: "normal" }}
                title={row.specialRequests}
              >
                <strong style={{ fontWeight: 600 }}>Request:</strong> {row.specialRequests}
              </small>
            ) : null}
          </div>
        ),
      },
            { key: "room", label: "Room", render: (row) => roomLabel(row) },
            { key: "stay", label: "Stay", render: (row) => `${formatDate(row.checkInDate)} → ${formatDate(row.checkOutDate)}` },
            { key: "addon", label: "Kids area add-on", render: (row) => {
              const a = (row.addons || []).find((x) => x.name === "Kids area");
              return a ? `${formatMoney(a.price)} / night` : "—";
            } },
            { key: "status", label: "Status", render: (row) => <StatusPill value={row.bookingStatus} /> },
          ]}
          rows={rows}
          empty="Koi booking Kids area add-on ke saath nahi"
        />
      </div>
    );
  };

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

      {maintenanceRoom ? (
        <Modal
          title={`Maintenance · Room ${maintenanceRoom.roomNumber}`}
          subtitle="Describe what needs maintenance — a ticket will be added to the Maintenance board"
          onClose={() => setMaintenanceRoom(null)}
        >
          <form
            className="auth__form"
            style={{ width: "100%", marginTop: 0 }}
            onSubmit={async (event) => {
              event.preventDefault();
              setMaintenanceError("");
              setMaintenanceBusy(true);
              try {
                await api(`/rooms/${maintenanceRoom._id}/status`, {
                  method: "PATCH",
                  body: {
                    status: "Maintenance",
                    title: maintenanceForm.title.trim(),
                    description: maintenanceForm.description.trim(),
                    category: maintenanceForm.category,
                    priority: maintenanceForm.priority,
                  },
                });
                const roomNumber = maintenanceRoom.roomNumber;
                setMaintenanceRoom(null);
                setMaintenanceForm({ title: "", description: "", category: "Other", priority: "Medium" });
                notify(`Room ${roomNumber} is now under maintenance — ticket created.`);
                await load(true);
              } catch (err) {
                setMaintenanceError(err.message);
              } finally {
                setMaintenanceBusy(false);
              }
            }}
          >
            {maintenanceError ? <div className="form-error">{maintenanceError}</div> : null}

            <div className="field">
              <label htmlFor="maintenanceTitle">What needs maintenance?</label>
              <input
                id="maintenanceTitle"
                className="input"
                value={maintenanceForm.title}
                onChange={(event) => setMaintenanceForm({ ...maintenanceForm, title: event.target.value })}
                placeholder="e.g. AC not cooling / bathroom tap leaking"
                required
              />
            </div>

            <div className="field--row">
              <div className="field">
                <label htmlFor="maintenanceCategory">Category</label>
                <select
                  id="maintenanceCategory"
                  className="select"
                  value={maintenanceForm.category}
                  onChange={(event) => setMaintenanceForm({ ...maintenanceForm, category: event.target.value })}
                >
                  {["Electrical", "Plumbing", "Furniture", "Air Conditioning", "Cleaning", "Internet", "Appliance", "Structural", "Other"].map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="maintenancePriority">Priority</label>
                <select
                  id="maintenancePriority"
                  className="select"
                  value={maintenanceForm.priority}
                  onChange={(event) => setMaintenanceForm({ ...maintenanceForm, priority: event.target.value })}
                >
                  {["Low", "Medium", "High", "Urgent"].map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="field">
              <label htmlFor="maintenanceDescription">Details</label>
              <textarea
                id="maintenanceDescription"
                className="textarea"
                rows="3"
                value={maintenanceForm.description}
                onChange={(event) => setMaintenanceForm({ ...maintenanceForm, description: event.target.value })}
                placeholder="Describe the issue in detail — what is broken and where…"
                required
              />
            </div>

            <div className="toolbar">
              <button type="submit" className="btn" disabled={maintenanceBusy}>
                {maintenanceBusy ? "Saving…" : "Create maintenance request"}
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => setMaintenanceRoom(null)}>
                Cancel
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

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
