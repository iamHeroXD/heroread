import React from "react";

interface SparklineProps {
  points: number[];
  positive: boolean;
  darkBg?: boolean;
  width?: number;
  height?: number;
  className?: string;
}

export function Sparkline({
  points,
  positive,
  darkBg = false,
  width = 88,
  height = 26,
  className = "",
}: SparklineProps) {
  if (!points || points.length < 2) return null;

  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const pad = 2;

  const coords = points.map((val, i) => {
    const x = pad + (i / (points.length - 1)) * (width - pad * 2);
    const y = pad + (1 - (val - min) / range) * (height - pad * 2);
    return { x, y };
  });

  const linePath = coords
    .map((p, idx) => `${idx === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(" ");

  const areaPath = `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${height} L${coords[0].x.toFixed(1)},${height} Z`;
  const last = coords[coords.length - 1];

  const strokeColor = darkBg
    ? positive
      ? "#7ad68f"
      : "#ef7d6f"
    : positive
      ? "#1f592c"
      : "#8f2d1f";

  const fillColor = darkBg
    ? positive
      ? "rgba(122, 214, 143, 0.16)"
      : "rgba(239, 125, 111, 0.16)"
    : positive
      ? "rgba(31, 89, 44, 0.12)"
      : "rgba(143, 45, 31, 0.12)";

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      className={className}
      aria-hidden="true"
    >
      <path d={areaPath} fill={fillColor} />
      <path
        d={linePath}
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={last.x} cy={last.y} r="2.3" fill={strokeColor} />
    </svg>
  );
}
