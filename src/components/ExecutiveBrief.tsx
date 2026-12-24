"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronUp, Clock, Flame, Zap } from "lucide-react";
import { ArticleSignal, EditionInsights, NewsArticle } from "@/types/news";

interface ExecutiveBriefProps {
  insights: EditionInsights;
  articles: NewsArticle[];
  activeEntity: string | null;
  onSelectEntity: (term: string | null) => void;
  onSelectArticle: (article: NewsArticle) => void;
}

const SIGNAL_STYLES: Record<ArticleSignal, string> = {
  BREAKING: "bg-[#8f2d1f] text-[#f7f1e3]",
  "MARKET MOVER": "bg-[#1e1812] text-[#e6c278]",
  LAUNCH: "bg-[#234d32] text-[#f2f7f2]",
  RESEARCH: "bg-[#2e3d59] text-[#f0f4fa]",
  ANALYSIS: "bg-[#5a4326] text-[#f7f1e3]",
  DISPATCH: "bg-[#40362a] text-[#efe7d6]",
};

export function ExecutiveBrief({
  insights,
  articles,
  activeEntity,
  onSelectEntity,
  onSelectArticle,
}: ExecutiveBriefProps) {
  const [collapsed, setCollapsed] = useState(false);

  const timeSaved = Math.max(0, insights.totalReadMinutes - insights.skimReadMinutes);

  const findArticle = (id: string) => articles.find((a) => a.id === id);

  return (
    <section
      className="mt-4 border-2 border-[#1b1611] bg-[#f7f1e3] shadow-[4px_4px_0_#1b1611]"
      aria-label="30-Second Edition Brief"
    >
      {/* Top Executive Header */}
      <div className="bg-[#1e1812] text-[#f2ead9] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="bg-[#c79545] text-[#1b1611] p-1">
            <Zap className="w-4 h-4 fill-current" />
          </span>
          <div>
            <h2 className="font-condensed text-base sm:text-lg uppercase tracking-[0.14em] font-bold leading-none">
              30-Second Edition Brief — Key Takeaways
            </h2>
            <p className="font-ticker text-[10px] text-[#cbbba0] mt-0.5">
              ANALYZE ALL {articles.length} LIVE DISPATCHES WITHOUT READING FULL ARTICLES
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden sm:inline-flex items-center gap-1.5 bg-[#2e251c] border border-[#5e4d39] px-2.5 py-1 font-ticker text-[11px] text-[#e6c278]">
            <Clock className="w-3.5 h-3.5" />
            Skim: ~{insights.skimReadMinutes}m (Saves {timeSaved}m)
          </span>
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className="px-2.5 py-1 bg-[#33291f] hover:bg-[#493a2c] text-[#f2ead9] font-condensed text-xs uppercase tracking-wider flex items-center gap-1 cursor-pointer"
          >
            {collapsed ? (
              <>
                Expand <ChevronDown className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                Hide <ChevronUp className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left 7 cols: Instant 1-Line Beat-by-Beat Digest */}
          <div className="lg:col-span-7 space-y-2.5">
            <div className="flex items-center justify-between border-b border-[#2b231a]/30 pb-1.5">
              <span className="font-condensed text-xs uppercase tracking-[0.18em] font-bold text-[#4b4033]">
                ONE-LINE DIGEST ACROSS YOUR BEATS
              </span>
              <span className="font-stamp text-[10px] text-[#8f2d1f]">
                CLICK ANY LINE TO INSPECT
              </span>
            </div>

            <div className="divide-y divide-[#2b231a]/20">
              {insights.executiveBullets.map((item) => {
                const full = findArticle(item.articleId);
                return (
                  <button
                    key={item.articleId}
                    type="button"
                    onClick={() => full && onSelectArticle(full)}
                    className="w-full text-left py-2.5 first:pt-1 last:pb-1 group hover:bg-[#ece2cc]/75 px-2 -mx-2 transition-colors flex items-start justify-between gap-3 cursor-pointer"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`px-1.5 py-0.5 font-condensed text-[10px] uppercase tracking-wider font-bold ${
                            SIGNAL_STYLES[item.signal]
                          }`}
                        >
                          {item.signal}
                        </span>
                        <span className="font-ticker text-[11px] font-bold uppercase text-[#8f2d1f]">
                          {item.topicLabel}
                        </span>
                        <span className="font-ticker text-[10px] text-[#5c4d3b]">
                          · {item.source}
                        </span>
                        {item.metric && (
                          <span className="font-ticker text-[10px] font-bold px-1.5 py-0.5 bg-[#e5d8bc] border border-[#2b231a]/35 text-[#1b1611]">
                            {item.metric}
                          </span>
                        )}
                      </div>
                      <p className="font-body font-semibold text-[15px] text-[#1b1611] leading-snug group-hover:text-[#8f2d1f]">
                        {item.tldr}
                      </p>
                    </div>
                    <span className="shrink-0 font-condensed text-xs uppercase tracking-wider text-[#5c4d3b] group-hover:text-[#8f2d1f] pt-1">
                      {item.readTimeMin}m →
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right 5 cols: Trending Topics + Wire Sentiment & Coverage Meter */}
          <div className="lg:col-span-5 lg:border-l lg:border-[#2b231a]/25 lg:pl-5 flex flex-col justify-between gap-4">
            {/* Trending Entities Filter */}
            <div>
              <div className="flex items-center justify-between border-b border-[#2b231a]/30 pb-1.5 mb-2.5">
                <span className="font-condensed text-xs uppercase tracking-[0.18em] font-bold text-[#4b4033] flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-[#8f2d1f]" /> Trending Subjects (1-Click Filter)
                </span>
                {activeEntity && (
                  <button
                    type="button"
                    onClick={() => onSelectEntity(null)}
                    className="font-ticker text-[10px] underline text-[#8f2d1f] cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              {insights.trendingEntities.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {insights.trendingEntities.map((ent) => {
                    const selected = activeEntity === ent.term;
                    return (
                      <button
                        key={ent.term}
                        type="button"
                        onClick={() => onSelectEntity(selected ? null : ent.term)}
                        className={`px-2.5 py-1 text-xs font-ticker border transition-colors cursor-pointer ${
                          selected
                            ? "bg-[#8f2d1f] text-[#f7f1e3] border-[#8f2d1f]"
                            : "bg-[#efe7d6] text-[#1b1611] border-[#2b231a]/40 hover:border-[#1b1611] hover:bg-[#e5d8bd]"
                        }`}
                      >
                        {ent.term}{" "}
                        <span className={selected ? "text-[#f2d0c9]" : "text-[#6b5b47]"}>
                          ({ent.count})
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="font-body text-xs text-[#5c4d3b]">
                  Diverse headlines across your selected sections today.
                </p>
              )}
            </div>

            {/* Wire Tone & Coverage Analysis */}
            <div className="bg-[#efe7d6] border border-[#2b231a]/35 p-3 space-y-3">
              <div>
                <div className="flex items-center justify-between text-[11px] font-condensed uppercase tracking-wider font-bold text-[#2b231a] mb-1">
                  <span>WIRE TONE PULSE</span>
                  <span className="font-ticker text-[10px] text-[#5c4d3b]">
                    +{insights.sentimentSplit.bullishPct}% POS · {insights.sentimentSplit.cautiousPct}% WATCH
                  </span>
                </div>
                <div className="h-2.5 w-full flex overflow-hidden border border-[#2b231a]/50 bg-[#ddd0b4]">
                  <div
                    style={{ width: `${insights.sentimentSplit.bullishPct}%` }}
                    className="bg-[#2c6b3a]"
                    title={`Positive / Momentum: ${insights.sentimentSplit.bullishPct}%`}
                  />
                  <div
                    style={{ width: `${insights.sentimentSplit.neutralPct}%` }}
                    className="bg-[#a69578]"
                    title={`Straight Dispatch: ${insights.sentimentSplit.neutralPct}%`}
                  />
                  <div
                    style={{ width: `${insights.sentimentSplit.cautiousPct}%` }}
                    className="bg-[#a33322]"
                    title={`Cautious / Alert: ${insights.sentimentSplit.cautiousPct}%`}
                  />
                </div>
                <div className="flex justify-between text-[10px] font-ticker text-[#5c4d3b] mt-1">
                  <span>Momentum ({insights.sentimentSplit.bullishPct}%)</span>
                  <span>Neutral ({insights.sentimentSplit.neutralPct}%)</span>
                  <span>Watch ({insights.sentimentSplit.cautiousPct}%)</span>
                </div>
              </div>

              <div className="pt-2 border-t border-[#2b231a]/20">
                <div className="font-condensed text-[11px] uppercase tracking-wider font-bold text-[#2b231a] mb-1.5">
                  COVERAGE BY BEAT
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {insights.beatBreakdown.map((b) => (
                    <span
                      key={b.topic}
                      className="font-ticker text-[10px] px-2 py-0.5 bg-[#f7f1e3] border border-[#2b231a]/30 text-[#1b1611]"
                    >
                      {b.label}: <strong>{b.count}</strong> ({b.percent}%)
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
