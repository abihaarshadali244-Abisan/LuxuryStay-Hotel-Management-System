const fs = require('fs');
const content = fs.readFileSync('src/components/ui.jsx', 'utf8');

// Enhance BarChart3D with VIP styling - glassmorphism bars with gold gradient
const oldBarChart = `export function BarChart3D({ items = [], formatter = (value) => value }) {
  const max = Math.max(...items.map((item) => item.value), 1);

  return (
    <div className="chart3d" role="img" aria-label="Monthly values">
      {items.map((item) => {
        const height = Math.max((item.value / max) * 100, 1.5);
        return (
          <div className="chart3d__bar" key={item.label}>
            <div
              className="chart3d__fill"
              style={{ height: \`\${height}%\`, transitionDelay: \`\${item.delay || 0}ms\` }}
              title={\`\${item.label}: \${formatter(item.value)}\`}
            >
              <span className="chart3d__value">{formatter(item.value)}</span>
            </div>
            <div className="chart3d__label">{item.label}</div>
          </div>
        );
      })}
    </div>
  );
}`;

const newBarChart = `export function BarChart3D({ items = [], formatter = (value) => value }) {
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
                height: \`\${barHeight}px\`,
                background: \`var(--gold)\`,
                transition: "all 0.4s cubic-bezier(0.4, 0, 0.2, 1)",
                boxShadow: "0 4px 12px rgba(252, 148, 88, 0.3)",
                borderRadius: "8px 8px 0 0"
              }}
              title={\`\${item.label}: \${formatter(item.value)}\`}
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
}`;

if (content.includes(oldBarChart)) {
  fs.writeFileSync('src/components/ui.jsx', content.replace(oldBarChart, newBarChart));
  console.log('BarChart3D enhanced. DONE');
} else {
  console.log('BarChart3D not found');
  process.exit(1);
}