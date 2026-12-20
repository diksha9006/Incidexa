// Tooltip used by all charts (so it follows the light/dark theme).
export default function ChartTooltip({ active, payload, label, labelFormatter }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tip">
      <strong>{labelFormatter ? labelFormatter(label) : label}</strong>
      {payload.map((p) => (
        <div key={p.dataKey || p.name}>
          <i style={{ background: p.color || p.fill || p.stroke }} />
          {p.name}: <b>{p.value}</b>
        </div>
      ))}
    </div>
  );
}
