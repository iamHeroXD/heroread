"use client";

import React, { useState } from "react";
import { TopicId } from "@/types/news";

interface NewsImageProps {
  src: string | null;
  alt: string;
  topic: TopicId;
  fullColor?: boolean;
  className?: string;
}

const TOPIC_GLYPHS: Record<TopicId, { label: string; symbol: string }> = {
  tech: { label: "SILICON WIRE", symbol: "⚙" },
  ai: { label: "AUTOMATON", symbol: "◈" },
  games: { label: "ARCADE", symbol: "♞" },
  sports: { label: "ATHLETICS", symbol: "★" },
  financial: { label: "LEDGER", symbol: "⚖" },
  stocks: { label: "EXCHANGE", symbol: "▲" },
  world: { label: "DISPATCH", symbol: "✦" },
  science: { label: "COSMOS", symbol: "☄" },
  culture: { label: "MARQUEE", symbol: "❖" },
  viral: { label: "VIRAL PULSE", symbol: "✸" },
};

export function NewsImage({
  src,
  alt,
  topic,
  fullColor = false,
  className = "w-full h-56",
}: NewsImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    const meta = TOPIC_GLYPHS[topic] ?? TOPIC_GLYPHS.tech;
    return (
      <div
        className={`${className} relative overflow-hidden bg-[#ddd1b8] border border-[#2b231a] flex flex-col items-center justify-center p-4 text-center select-none`}
        style={{
          backgroundImage:
            "repeating-linear-gradient(45deg, rgba(43,35,26,0.04) 0px, rgba(43,35,26,0.04) 2px, transparent 2px, transparent 8px)",
        }}
      >
        <div className="border border-[#2b231a]/40 px-4 py-3 bg-[#efe7d6]/80">
          <div className="text-2xl leading-none text-[#2b231a] mb-1">{meta.symbol}</div>
          <div className="font-condensed text-xs tracking-[0.2em] uppercase font-bold text-[#2b231a]">
            {meta.label}
          </div>
          <div className="font-stamp text-[10px] text-[#5e5140] mt-0.5">
            WIRE ARCHIVE PLATE
          </div>
        </div>
      </div>
    );
  }

  const proxiedSrc = src ? `/api/image?url=${encodeURIComponent(src)}` : null;

  return (
    <div className={`${className} relative overflow-hidden bg-[#2b231a] border border-[#2b231a]`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={proxiedSrc ?? ""}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover transition-all duration-300 ${
          fullColor ? "grayscale-0" : "vintage-photo"
        }`}
      />
    </div>
  );
}
