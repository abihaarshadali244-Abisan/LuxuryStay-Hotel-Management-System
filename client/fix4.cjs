const fs = require('fs');
const content = fs.readFileSync('src/components/ui.jsx', 'utf8');

// Replace BarChart3D with a more modern, attractive version
const oldBarChart = `export function BarChart3D({ items = [], formatter = (value) => value }) {
  const max = Math.max(...items.map((item) => item.value), 1);

  return (
    <div className="chart-flat" role="img" aria-label="Monthly values" style={{ borderRadius: "12px", padding: "16px" }}>
      <svg width="100%" height="200" viewBox="0 0 100 200" style={{ background: "var(--surface)", borderRadius: "12px", overflow: "hidden" }}>
        {items.map((item, i) => {
          const height = Math.max((item.value / max) * 160, 4);
          const barColor = item.color || "var(--gold)";
          return (
            <g key={item.label}>
              <rect x={i * 20 + 10} y={200 - height} width={16} height={height} fill={barColor} rx={2} ry={2} />
              <text x={i * 20 + 20} y={195} fontFamily="var(--font)" fontSize="10" fill="var(--text-soft)" textAnchor="middle">{item.label}</text>
              <text x={i * 20 + 20} y={200 - height - 8} fontFamily="var(--font)" fontSize="10" fill="var(--gold)">{formatter(item.value)}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}`;

const newBarChart = `export function BarChart3D({ items = [], formatter = (value) => value }) {
  const max = Math.max(...items.map((item) => item.value), 1);
  const barWidth = 18;
  const gap = 12;
  const totalWidth = items.length * (barWidth + gap);

  return (
    <div role="img" aria-label="Monthly values" style={{ width: "100%", padding: "8px 0" }}>
      <svg width="100%" height="220" viewBox={\`0 0 \${totalWidth} 220\`} style={{ overflow: "visible" }}>
        <defs>
          <linearGradient id="barGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="var(--gold)" />
            <stop offset="100%" stopColor="var(--gold-bright)" />
          </linearGradient>
        </defs>
        {items.map((item, i) => {
          const height = Math.max((item.value / max) * 160, 4);
          const x = i * (barWidth + gap) + gap / 2;
          const barColor = item.color || "url(#barGrad)";
          return (
            <g key={item.label}>
              <rect
                x={x}
                y={200 - height}
                width={barWidth}
                height={height}
                fill={barColor}
                rx={6}
                ry={6}
                style={{ transition: "all 0.3s ease" }}
              />
              <text
                x={x + barWidth / 2}
                y={218}
                fontFamily="var(--font)"
                fontSize="11"
                fill="var(--text-soft)"
                textAnchor="middle"
                style={{ fontWeight: 500 }}
              >
                {item.label}
              </text>
              <text
                x={x + barWidth / 2}
                y={200 - height - 10}
                fontFamily="var(--font)"
                fontSize="11"
                fill="var(--gold)"
                textAnchor="middle"
                style={{ fontWeight: 600 }}
              >
                {formatter(item.value)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}`;

if (content.includes(oldBarChart)) {
  fs.writeFileSync('src/components/ui.jsx', content.replace(oldBarChart, newBarChart));
  console.log('BarChart3D updated. DONE');
} else {
  console.log('BarChart3D not found');
  process.exit(1);
}
