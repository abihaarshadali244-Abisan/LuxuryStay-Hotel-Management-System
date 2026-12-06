const fs = require('fs');
const content = fs.readFileSync('src/components/ui.jsx', 'utf8');

const insertPos = content.indexOf('export function OccupancyRing');
if (insertPos === -1) {
  console.log('OccupancyRing not found');
  process.exit(1);
}

const lineChartComponent = `/** Line chart for trends over time (e.g., monthly revenue) */
export function LineChart({ items = [], formatter = (value) => value }) {
  const max = Math.max(...items.map((item) => item.value), 1);
  const height = 120;
  const barWidth = 28;
  const gap = 12;

  return (
    <div className="line-chart" style={{ width: "100%", padding: "16px 0" }}>
      <svg height={height} width={340} style={{ background: "var(--surface)", padding: "8px" }}>
        <g transform="translate(40, 20)">
          {items.map((item, i) => {
            const x = i * (barWidth + gap);
            const heightBar = (item.value / max) * 80;
            return (
              <g key={i}>
                <rect x={x} y={0} width={barWidth - 4} height={heightBar} fill="var(--gold)" rx={4} />
                <text x={x + (barWidth - 4) / 2} y={-6} textAnchor="middle" fontFamily="var(--font)" fontSize="9" fill="var(--text-soft)">
                  {formatter(item.value)}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}

`;

const newContent = content.slice(0, insertPos) + lineChartComponent + content.slice(insertPos);
fs.writeFileSync('src/components/ui.jsx', newContent);
console.log('LineChart added. DONE');
