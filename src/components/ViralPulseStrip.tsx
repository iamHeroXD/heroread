"use client";

import React from "react";
import { ExternalLink, Flame } from "lucide-react";
import { ViralPost } from "@/types/news";

interface ViralPulseStripProps {
  posts: ViralPost[];
}

const PLATFORM_STYLES: Record<ViralPost["platform"], string> = {
  "X / IG Trends": "bg-[#1e1812] text-[#e6c278]",
  Bluesky: "bg-[#1c4b82] text-[#f4f8ff]",
  "Hacker News": "bg-[#9c4215] text-[#fff6ef]",
  "HuggingFace AI": "bg-[#244f3c] text-[#f2faf5]",
  Mastodon: "bg-[#4d3f91] text-[#f6f4ff]",
  "Dev.to": "bg-[#24201c] text-[#f2ead9]",
};

export function ViralPulseStrip({ posts }: ViralPulseStripProps) {
  if (!posts || posts.length === 0) return null;

  return (
    <section
      className="ink-box mt-4 p-4 sm:p-5 bg-[#f7f1e3]/90"
      aria-label="Viral across platforms today"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#2b231a] pb-2 mb-3.5">
        <div className="flex items-center gap-2">
          <span className="bg-[#8f2d1f] text-[#f7f1e3] p-1">
            <Flame className="w-4 h-4" />
          </span>
          <div>
            <h2 className="font-condensed text-lg sm:text-xl uppercase tracking-[0.14em] font-bold text-[#1b1611] leading-none">
              Viral Across Platforms Today
            </h2>
            <p className="font-ticker text-[10px] text-[#5c4d3b] mt-0.5">
              LIVE SOCIAL &amp; COMMUNITY BUZZ FROM X / INSTAGRAM TRENDS, BLUESKY, MASTODON, HACKER NEWS &amp; HUGGINGFACE AI
            </p>
          </div>
        </div>
        <span className="font-stamp text-[11px] text-[#8f2d1f] uppercase">
          UPDATED DAILY &amp; HOURLY
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {posts.slice(0, 4).map((post) => (
          <a
            key={post.id}
            href={post.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group border-2 border-[#2b231a]/60 hover:border-[#1b1611] bg-[#efe7d6] p-3 flex flex-col justify-between transition-all hover:-translate-y-0.5 hover:shadow-[3px_3px_0_#1b1611]"
          >
            <div>
              <div className="flex items-center justify-between gap-1.5 mb-2">
                <span
                  className={`px-2 py-0.5 font-condensed text-[10px] uppercase tracking-wider font-bold ${
                    PLATFORM_STYLES[post.platform]
                  }`}
                >
                  {post.platform}
                </span>
                <span className="font-ticker text-[10px] font-bold text-[#8f2d1f]">
                  {post.engagement}
                </span>
              </div>

              <h3 className="font-masthead font-bold text-[15px] leading-snug text-[#1b1611] group-hover:text-[#8f2d1f] line-clamp-3">
                {post.headline}
              </h3>

              {post.snippet && post.snippet !== post.headline && (
                <p className="font-body text-xs text-[#42372b] mt-1.5 line-clamp-2">
                  {post.snippet}
                </p>
              )}
            </div>

            <div className="mt-2.5 pt-1.5 border-t border-[#2b231a]/20 flex items-center justify-between text-[10px] font-ticker text-[#5c4d3b]">
              <span className="truncate max-w-[140px]">{post.author}</span>
              <span className="inline-flex items-center gap-1 font-bold text-[#1b1611] group-hover:text-[#8f2d1f] shrink-0">
                OPEN <ExternalLink className="w-2.5 h-2.5" />
              </span>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
