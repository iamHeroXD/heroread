import React from "react";

export function HeroCrest({ className = "w-20 h-20" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      width="80"
      height="80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="HeroREAD Press Crest"
    >
      {/* Outer vintage stamp shield */}
      <rect
        x="8"
        y="14"
        width="104"
        height="92"
        rx="10"
        fill="#241c14"
        stroke="#1b1611"
        strokeWidth="3"
      />
      <rect
        x="13"
        y="19"
        width="94"
        height="82"
        rx="6"
        fill="#e9dec7"
        stroke="#241c14"
        strokeWidth="2"
      />
      {/* Press top roller */}
      <rect x="24" y="25" width="72" height="10" rx="4" fill="#241c14" />
      <circle cx="26" cy="30" r="6" fill="#8f2d1f" stroke="#241c14" strokeWidth="2" />
      <circle cx="94" cy="30" r="6" fill="#8f2d1f" stroke="#241c14" strokeWidth="2" />

      {/* Broadsheet page mascot face inside press */}
      <rect
        x="30"
        y="37"
        width="60"
        height="44"
        rx="3"
        fill="#f7f1e3"
        stroke="#241c14"
        strokeWidth="2.5"
      />
      {/* Friendly press eyes */}
      <circle cx="48" cy="54" r="5" fill="#241c14" />
      <circle cx="46.5" cy="52.5" r="1.5" fill="#f7f1e3" />
      <circle cx="72" cy="54" r="5" fill="#241c14" />
      <circle cx="70.5" cy="52.5" r="1.5" fill="#f7f1e3" />
      {/* Newspaper type lines */}
      <line x1="38" y1="67" x2="82" y2="67" stroke="#241c14" strokeWidth="2.5" />
      <line x1="38" y1="73" x2="72" y2="73" stroke="#5c4d3b" strokeWidth="2" />

      {/* Bottom ribbon */}
      <rect x="20" y="84" width="80" height="14" rx="2" fill="#241c14" />
      <text
        x="60"
        y="94"
        textAnchor="middle"
        fill="#efe7d6"
        fontSize="8.5"
        fontWeight="700"
        letterSpacing="1.8"
        fontFamily="serif"
      >
        PRESS 2026
      </text>
    </svg>
  );
}
