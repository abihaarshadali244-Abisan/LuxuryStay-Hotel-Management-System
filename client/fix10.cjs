const fs = require('fs');
const content = fs.readFileSync('src/components/ui.jsx', 'utf8');

// Find the LineChart component and replace with a proper line chart
const lineChartStart = content.indexOf('/** Line chart for trends over time');
const lineChartEnd = content.indexOf('export function OccupancyRing');

if (lineChartStart === -1 || lineChartEnd === -1) {
  console.log('LineChart or OccupancyRing not found');
  process.exit(1);
}

const beforeLineChart = content.substring(0, lineChartStart);
const afterLineChart = content.substring(lineChartEnd);

const newLineChart = `/** Line chart for trends over time (e.g., monthly revenue) */
export function LineChart({ items = [], formatter = (value) => value }) {
  const max = Math.max(...items.map((item) => item.value), 1);
  const height = 160;
  const padding = 40;
  const barWidth = 28;
  const gap = 12;
  const totalWidth = items.length * (barWidth + gap) + padding * 2;

  // Calculate points for the line
  const points = items.map((item, i) => {
    const x = padding + i * (barWidth + gap) + barWidth / 2;
    const y = height - (item.value / max) * (height - 40) - 20;
    return { x, y, value: item.value, label: item.label };
  });

  // Build path string for the line
  const linePath = points
    .map((p, i) => (i === 0 ? \`M \${p.x} \${p.y}\` : \`L \${p.x} \${p.y}\`))
    .join(" ");

  // Build area path for fill under line
  const areaPath = points.length > 0
    ? \`M \${points[0].x} \${height} \${points.map((p) => \`L \${p.x} \${p.y}\`).join(" ")} L \${points[points.length - 1].x} \${height} Z\`
    : "";

  return (
    <div className="line-chart" style={{ width: "100%", padding: "16px 0", overflow: "hidden" }}>
      <svg height={height + 20} width="100%" viewBox={\`0 0 \${totalWidth} \${height + 20}\`} style={{ background: "var(--surface)", borderRadius: "12px", padding: "8px" }}>
        <defs>
          <linearGradient id="lineGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="var(--gold)" stopOpacity="0.3" />
            <stop offset="100%" stopColor="var(--gold)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* Area fill under line */}
        {areaPath && (
          <path d={areaPath} fill="url(#lineGrad)" />
        )}
        {/* Line */}
        <path
          d={linePath}
          fill="none"
          stroke="var(--gold)"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Points */}
        {points.map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r={5} fill="var(--gold)" stroke="var(--surface)" strokeWidth={2} />
            <text
              x={p.x}
              y={p.y - 12}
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
              y={height + 12}
              textAnchor="middle"
              fontFamily="var(--font)"
              fontSize="9"
              fill="var(--text-soft)"
            >
              {p.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

`;

const newContent = beforeLineChart + newLineChart + afterLineChart;
fs.writeFileSync('src/components/ui.jsx', newContent);
console.log('LineChart updated to proper line chart. DONE');
EOF
node fix10.cjs