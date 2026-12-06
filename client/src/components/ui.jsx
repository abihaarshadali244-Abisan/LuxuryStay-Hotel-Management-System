import { useEffect, useRef, useState } from "react";
import Tilt from "./TiltCard";
import { formatMoney } from "../api";

export function Loader({ label = "Loading live data" }) {
  return (
    <div className="loader" role="status" aria-live="polite">
      <i aria-hidden="true" />
      {label}
    </div>
  );
}

export function Empty({ title = "Nothing here yet", children }) {
  return (
    <div className="empty">
      <b>{title}</b>
      {children || "Jaise hi backend me data aayega, ye section khud bhar jayega."}
    </div>
  );
}

export function Banner({ tone = "gold", children }) {
  const style =
    tone === "bad"
      ? {
          borderColor: "color-mix(in srgb, var(--bad) 45%, transparent)",
          background: "var(--bad-bg)",
          color: "var(--bad)",
        }
      : undefined;

  return (
    <div className="banner" style={style} role={tone === "bad" ? "alert" : "note"}>
      <span aria-hidden="true">{tone === "bad" ? "⚠" : "✦"}</span>
      <span>{children}</span>
    </div>
  );
}

const STATUS_TONE = {
  available: "ok",
  active: "ok",
  paid: "ok",
  confirmed: "ok",
  completed: "ok",
  resolved: "ok",
  issued: "ok",
  returned: "ok",
  normal: "gold",
  low: "ok",
  occupied: "warn",
  reserved: "gold",
  pending: "warn",
  "checked-in": "warn",
  "partially paid": "warn",
  cleaning: "warn",
  assigned: "warn",
  "in-progress": "warn",
  "in progress": "warn",
  open: "warn",
  medium: "warn",
  high: "bad",
  urgent: "bad",
  critical: "bad",
  maintenance: "bad",
  cancelled: "bad",
  canceled: "bad",
  failed: "bad",
  lost: "bad",
  inactive: "bad",
  suspended: "bad",
  overdue: "bad",
};

export function StatusPill({ value }) {
  const label = String(value ?? "—");
  const tone = STATUS_TONE[label.toLowerCase()] || "";
  return <span className={`pill ${tone ? `pill--${tone}` : ""}`}>{label}</span>;
}

/** Counts up to a number once it scrolls into view. With `loop`, it counts up, rests, counts back down, rests, and repeats. */
export function AnimatedNumber({
  value = 0,
  prefix = "",
  suffix = "",
  decimals = 0,
  duration = 900,
  loop = false,
}) {
  const [display, setDisplay] = useState(0);
  const ref = useRef(null);
  const started = useRef(false);
  const displayRef = useRef(0);

  useEffect(() => {
    displayRef.current = display;
  }, [display]);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;

    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const target = Number(value) || 0;

    if (reduce || typeof IntersectionObserver === "undefined") {
      displayRef.current = target;
      setDisplay(target);
      return undefined;
    }

    const REST = 700; // gap between runs — under a second
    let frame = 0;
    let timer = 0;
    let cancelled = false;

    const animate = (from, to, onEnd) => {
      const start = performance.now();
      const tick = (now) => {
        if (cancelled) return;
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - (1 - progress) ** 3;
        const next = from + (to - from) * eased;
        displayRef.current = next;
        setDisplay(next);
        if (progress < 1) frame = requestAnimationFrame(tick);
        else onEnd();
      };
      frame = requestAnimationFrame(tick);
    };

    const cycle = () => {
      animate(0, target, () => {
        if (!loop) return;
        timer = window.setTimeout(() => {
          if (cancelled) return;
          animate(target, 0, () => {
            if (!loop || cancelled) return;
            timer = window.setTimeout(cycle, REST);
          });
        }, REST);
      });
    };

    // Already on screen and the number changed (a record was added or deleted):
    // glide from the value on screen to the new one instead of restarting at zero.
    if (started.current && !loop) {
      animate(displayRef.current, target, () => {});
      return () => {
        cancelled = true;
        cancelAnimationFrame(frame);
        window.clearTimeout(timer);
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !started.current) {
            started.current = true;
            cycle();
            observer.unobserve(node);
          }
        });
      },
      { threshold: 0.3 },
    );

    observer.observe(node);

    return () => {
      cancelled = true;
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [value, duration, loop]);

  const formatted =
    decimals > 0
      ? display.toFixed(decimals)
      : Math.round(display).toLocaleString("en-US");

  return (
    <span ref={ref}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

function Sparkline({ values = [], width = 240, height = 54 }) {
  const series = values.length > 1 ? values : [0, 0.4, 0.2, 0.7, 0.5, 0.9, 0.6];
  const max = Math.max(...series, 1);
  const min = Math.min(...series, 0);
  const span = max - min || 1;
  const step = width / (series.length - 1);

  const points = series.map((value, index) => {
    const x = index * step;
    const y = height - ((value - min) / span) * (height - 8) - 4;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const path = `M${points.join(" L")}`;
  const area = `${path} L${width},${height} L0,${height} Z`;

  return (
    <svg
      className="kpi__spark"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sparkFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(186,148,88,0.4)" />
          <stop offset="100%" stopColor="rgba(186,148,88,0)" />
        </linearGradient>
      </defs>
      <path d={area} fill="url(#sparkFill)" />
      <path d={path} fill="none" stroke="var(--gold)" strokeWidth="1.6" />
    </svg>
  );
}

export function KpiCard({ label, value, note, icon, spark, delay = 0 }) {
  return (
    <Tilt max={7} lift={6} className="kpi" style={{ transitionDelay: `${delay}ms` }}>
      <div className="kpi__label">
        <span>{label}</span>
        <span aria-hidden="true" style={{ color: "var(--gold)" }}>{icon}</span>
      </div>
      <div className="kpi__value">{value}</div>
      {note ? <div className="kpi__foot">{note}</div> : null}
      {spark ? <Sparkline values={spark} /> : null}
    </Tilt>
  );
}

export function BarChart3D({ items = [], formatter = (value) => value }) {
  const max = Math.max(...items.map((item) => item.value), 1);

  return (
    <div className="chart3d" role="img" aria-label="Monthly values" style={{ background: "var(--surface)", borderRadius: "16px", padding: "24px", boxShadow: "0 8px 32px rgba(0,0,0,0.3)" }}>
      {items.map((item) => {
        const height = Math.max((item.value / max) * 100, 1.5);
        const barHeight = Math.max((item.value / max) * 80, 2);
        return (
          <div className="chart3d__bar" key={item.label} style={{ marginBottom: "12px" }}>
            <div
              className="chart3d__fill"
              style={{
                height: barHeight + "px",
                background: "var(--gold)",
                transition: "all 0.4s cubic-bezier(0.4, 0, 0.2, 1)",
                boxShadow: "0 4px 12px rgba(252, 148, 88, 0.3)",
                borderRadius: "8px 8px 0 0"
              }}
              title={`${item.label}: ${formatter(item.value)}`}
            >
              <span className="chart3d__value" style={{ color: "var(--surface)", fontWeight: 700 }}>{formatter(item.value)}</span>
            </div>
            <div className="chart3d__label" style={{ color: "var(--text-soft)", fontSize: "0.75rem", marginTop: "4px" }}>{item.label}</div>
          </div>
        );
      })}
      <div style={{ textAlign: "center", marginTop: "16px", color: "var(--text-soft)", fontSize: "0.8rem" }}>
        Monthly Revenue
      </div>
    </div>
  );
}

// Enhanced LineChart with VIP styling


export function Donut3D({ pct = 0, centerLabel, legend = [] }) {
  const value = Math.max(0, Math.min(100, Number(pct) || 0));

  const ariaLabel = centerLabel || "Share";
  return (
    <div className="donut3d" style={{ background: "var(--surface)", borderRadius: "20px", padding: "32px", textAlign: "center", boxShadow: "0 8px 32px rgba(0,0,0,0.3)" }}>
      <div
        className="donut3d__ring"
        style={{
          "--p": value.toFixed(1),
          width: "180px",
          height: "180px",
          borderRadius: "50%",
          flex: "none",
          position: "relative",
          background: "conic-gradient(from 0deg, var(--gold) " + value.toFixed(1) + "%, var(--surface-2) 0)",
          boxShadow: "inset 0 0 0 1px var(--line), 0 20px 40px var(--shadow-soft)",
          display: "grid",
          placeItems: "center",
          transition: "transform 0.3s ease"
        }}
        role="img"
        aria-label={ariaLabel + ": " + value.toFixed(1) + " percent"}
      >
        <b style={{ position: "absolute", bottom: "10px", color: "var(--gold)", fontSize: "1.2rem", fontWeight: 700 }}>{value.toFixed(1)}%</b>
      </div>
      {legend.length ? (
        <div className="donut3d__legend" style={{
          marginTop: "24px",
          display: "flex",
          gap: "32px",
          justifyContent: "center",
          flexWrap: "wrap"
        }}>
          {legend.map((item) => (
            <div key={item.label} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ width: "12px", height: "12px", borderRadius: "50%", background: item.color || "var(--gold)", flexShrink: 0 }} />
              <span style={{ color: "var(--text)", fontSize: "0.85rem", fontWeight: 500 }}>{item.label}</span>
              <span style={{ color: "var(--text-soft)", fontSize: "0.75rem", marginLeft: "8px" }}>{item.value}</span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

// Enhanced BarChart3D with VIP styling


export function ProgressBars({ items = [], total = 0, suffix = "" }) {
  const max = Math.max(total, ...items.map((item) => item.value), 1);

  return (
    <div className="progress" style={{ background: "var(--surface)", borderRadius: "16px", padding: "24px", boxShadow: "0 8px 32px rgba(0,0,0,0.3)" }}>
      {items.map((item) => {
        const pct = Math.round((item.value / max) * 100);
        return (
          <div className="progress__row" key={item.label} style={{ marginBottom: "16px" }}>
            <div className="progress__row-top" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
              <span style={{ color: "var(--text)", fontWeight: 500 }}>{item.label}</span>
              <span style={{ color: "var(--text-soft)", fontSize: "0.8rem" }}>{item.value}{suffix}</span>
            </div>
            <div className="progress__track" style={{ background: "var(--line)", height: "8px", borderRadius: "4px", overflow: "hidden" }}>
              <div
                className="progress__fill"
                style={{ width: Math.max(pct, 2) + "%", height: "8px", background: item.color, transition: "width 0.4s ease" }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}


export function LineChart({ items = [], formatter = (value) => value }) {
  const max = Math.max(...items.map((item) => item.value), 1);
  const height = 140;
  const width = 340;
  const padding = 40;
  const barWidth = 28;
  const gap = 12;

  const points = items.map((item, i) => {
    const x = padding + i * (barWidth + gap) + barWidth / 2;
    const y = height - (item.value / max) * (height - 60) - 20;
    return { x, y, value: item.value, label: item.label || "Item " + (i + 1) };
  });

  const linePath = points.length > 1 ? points.map((p, i) => (i === 0 ? "M " + p.x + " " + p.y : "L " + p.x + " " + p.y)).join(" ") : "";
  const areaPath = points.length > 0 ? "M " + points[0].x + " " + height + " " + points.map((p) => "L " + p.x + " " + p.y).join(" ") + " L " + points[points.length - 1].x + " " + height + " Z" : "";

  return (
    <div className="line-chart" style={{ width: "100%", padding: "16px 0", overflow: "hidden" }}>
      <svg height={height + 40} width={width} viewBox={"0 0 " + width + " " + (height + 40)} style={{ background: "var(--surface)", borderRadius: "12px", padding: "8px" }}>
        <defs>
          <linearGradient id="areaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="var(--gold)" stopOpacity="0.3" />
            <stop offset="100%" stopColor="var(--gold)" stopOpacity="0.1" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill="url(#areaGrad)" />
        <path
          d={linePath}
          fill="none"
          stroke="var(--gold)"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {points.map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r={6} fill="var(--gold)" stroke="var(--surface)" strokeWidth={2} />
            <text
              x={p.x}
              y={p.y - 14}
              textAnchor="middle"
              fontFamily="var(--font)"
              fontSize="10"
              fill="var(--gold)"
              style={{ fontWeight: 600 }}
            >
              {formatter(p.value)}
            </text>
            <text
              x={p.x}
              y={height + 16}
              textAnchor="middle"
              fontFamily="var(--font)"
              fontSize="9"
              fill="var(--text-soft)"
            >
              {p.label}
            </text>
          </g>
        ))}
        <g>
          <line x1={padding} y1={height} x2={width - padding} y2={height} stroke="var(--line)" strokeWidth={1} />
        </g>
      </svg>
    </div>
  );
}

// Enhanced LineChart2 for bookings count


export function LineChart2({ items = [], formatter = (value) => value }) {
  const max = Math.max(...items.map((item) => item.value), 1);
  const height = 140;
  const width = 340;
  const padding = 40;
  const barWidth = 28;
  const gap = 12;

  const points = items.map((item, i) => {
    const x = padding + i * (barWidth + gap) + barWidth / 2;
    const y = height - (item.value / max) * (height - 60) - 20;
    return { x, y, value: item.value, label: item.label || "Month " + (i + 1) };
  });

  const linePath = points.length > 1 ? points.map((p, i) => (i === 0 ? "M " + p.x + " " + p.y : "L " + p.x + " " + p.y)).join(" ") : "";
  const areaPath = points.length > 0 ? "M " + points[0].x + " " + height + " " + points.map((p) => "L " + p.x + " " + p.y).join(" ") + " L " + points[points.length - 1].x + " " + height + " Z" : "";

  return (
    <div className="line-chart2" style={{ width: "100%", padding: "16px 0", overflow: "hidden" }}>
      <svg height={height + 40} width={width} viewBox={"0 0 " + width + " " + (height + 40)} style={{ background: "var(--surface)", borderRadius: "12px", padding: "8px" }}>
        <defs>
          <linearGradient id="areaGrad2" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="var(--gold)" stopOpacity="0.4" />
            <stop offset="100%" stopColor="var(--gold)" stopOpacity="0.1" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill="url(#areaGrad2)" />
        <path
          d={linePath}
          fill="none"
          stroke="var(--gold)"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {points.map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r={6} fill="var(--gold)" stroke="var(--surface)" strokeWidth={2} />
            <text
              x={p.x}
              y={p.y - 14}
              textAnchor="middle"
              fontFamily="var(--font)"
              fontSize="10"
              fill="var(--gold)"
              style={{ fontWeight: 600 }}
            >
              {formatter(p.value)}
            </text>
            <text
              x={p.x}
              y={height + 16}
              textAnchor="middle"
              fontFamily="var(--font)"
              fontSize="9"
              fill="var(--text-soft)"
            >
              {p.label}
            </text>
          </g>
        ))}
        <g>
          <line x1={padding} y1={height} x2={width - padding} y2={height} stroke="var(--line)" strokeWidth={1} />
        </g>
      </svg>
    </div>
  );
}

// Enhanced ProgressBars with VIP styling


export function OccupancyRing({ pct = 0, occupied = 0, total = 0 }) {
  const value = Math.max(0, Math.min(100, Number(pct) || 0));

  return (
    <div className="ring">
      <div
        className="ring__chart"
        style={{ "--pct": value.toFixed(1) }}
        role="img"
        aria-label={`Occupancy ${value.toFixed(1)} percent`}
      >
        <b>{value.toFixed(1)}%</b>
      </div>
      <div className="ring__legend">
        <span>
          <i /> Occupied rooms: <strong style={{ color: "var(--text)" }}>{occupied}</strong>
        </span>
        <span>
          <i style={{ background: "var(--line)" }} /> Total rooms:{" "}
          <strong style={{ color: "var(--text)" }}>{total}</strong>
        </span>
        <span>Live occupancy across the property</span>
      </div>
    </div>
  );
}

export function Money({ value }) {
  return <span>{formatMoney(value)}</span>;
}

export function Modal({ title, subtitle, onClose, children }) {
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      <div className="modal">
        <div className="panel__head" style={{ marginBottom: 18 }}>
          <div>
            <h3 style={{ marginBottom: 2 }}>{title}</h3>
            {subtitle ? <small>{subtitle}</small> : null}
          </div>
          <button type="button" className="btn btn--ghost btn--sm" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Drawer({ title, subtitle, onClose, children }) {
  return (
    <div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      <aside className="drawer">
        <div className="panel__head" style={{ marginBottom: 18 }}>
          <div>
            <h3 style={{ marginBottom: 2 }}>{title}</h3>
            {subtitle ? <small>{subtitle}</small> : null}
          </div>
          <button type="button" className="btn btn--ghost btn--sm" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        {children}
      </aside>
    </div>
  );
}
