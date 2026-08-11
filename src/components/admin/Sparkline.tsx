/** Minimal inline SVG trend line — no charting library needed for a single series (PRD section 68/44). */
export function Sparkline({ data, className }: { data: number[]; className?: string }) {
  if (data.length < 2) return <div className={className} />;

  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const range = max - min || 1;
  const width = 100;
  const height = 32;

  const points = data.map((v, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((v - min) / range) * height;
    return `${x},${y}`;
  });

  const areaPoints = `0,${height} ${points.join(" ")} ${width},${height}`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={className} preserveAspectRatio="none" aria-hidden>
      <polygon points={areaPoints} fill="var(--accent)" opacity="0.08" />
      <polyline points={points.join(" ")} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
