const fs = require('fs');
const content = fs.readFileSync('src/components/ui.jsx', 'utf8');

// Enhance Donut3D with VIP styling - glassmorphism with 3D effect
const oldDonut3D = `export function Donut3D({ pct = 0, centerLabel, legend = [] }) {
  const value = Math.max(0, Math.min(100, Number(pct) || 0));

  return (
    <div className="donut3d">
      <div
        className="donut3d__ring"
        style={{ \"--p\": value.toFixed(1) }}
        role="img"
        aria-label={`${centerLabel || \"Share\"}: ${value.toFixed(1)} percent`}
      >
        <b>{value.toFixed(1)}%</b>
      </div>
      {legend.length ? (
        <div className="donut3d__legend">
          {legend.map((item) => (
            <div key={item.label}>
              <span>
                <i style={{ background: item.color || "var(--gold)" }} />
                {item.label}
              </span>
              <strong>{item.value}</strong>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}`;

const newDonut3D = `export function Donut3D({ pct = 0, centerLabel, legend = [] }) {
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
}`;

if (content.includes(oldDonut3D)) {
  fs.writeFileSync('src/components/ui.jsx', content.replace(oldDonut3D, newDonut3D));
  console.log('Donut3D enhanced. DONE');
} else {
  console.log('Donut3D not found');
  process.exit(1);
}