"use client";

import React from "react";
import {
  Bot,
  Check,
  Cpu,
  Film,
  Flame,
  Gamepad2,
  Globe2,
  Landmark,
  Newspaper,
  Printer,
  Rocket,
  Sparkles,
  TrendingUp,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import { HeroCrest } from "@/components/HeroCrest";
import { EDITION_PRESETS, TOPICS, WEATHER_CITIES } from "@/lib/topics";
import { TopicId } from "@/types/news";

interface NewsstandSelectorProps {
  selectedTopics: TopicId[];
  onToggleTopic: (id: TopicId) => void;
  onSelectPreset: (topics: TopicId[]) => void;
  onPrint: () => void;
  selectedCity: string;
  onChangeCity: (cityId: string) => void;
  fullColorPhotos: boolean;
  onTogglePhotoMode: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  skimMode: boolean;
  onToggleSkimMode: () => void;
  savedCount: number;
  onOpenSavedShortcut?: () => void;
}

const TOPIC_ICONS: Record<TopicId, React.ReactNode> = {
  tech: <Cpu className="w-5 h-5" />,
  ai: <Bot className="w-5 h-5" />,
  games: <Gamepad2 className="w-5 h-5" />,
  sports: <Trophy className="w-5 h-5" />,
  financial: <Landmark className="w-5 h-5" />,
  stocks: <TrendingUp className="w-5 h-5" />,
  world: <Globe2 className="w-5 h-5" />,
  science: <Rocket className="w-5 h-5" />,
  culture: <Film className="w-5 h-5" />,
  viral: <Flame className="w-5 h-5" />,
};

function getGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return "Good Morning";
  if (hr < 17) return "Good Afternoon";
  return "Good Evening";
}

export function NewsstandSelector({
  selectedTopics,
  onToggleTopic,
  onSelectPreset,
  onPrint,
  selectedCity,
  onChangeCity,
  fullColorPhotos,
  onTogglePhotoMode,
  soundEnabled,
  onToggleSound,
  skimMode,
  onToggleSkimMode,
  savedCount,
  onOpenSavedShortcut,
}: NewsstandSelectorProps) {
  const todayStr = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const allSelected = selectedTopics.length === TOPICS.length;

  return (
    <div className="min-h-screen py-3 sm:py-10 px-2 sm:px-6 pb-24 sm:pb-10 flex flex-col items-center justify-center">
      <main className="broadsheet-paper w-full max-w-[1060px] px-3.5 sm:px-10 py-5 sm:py-9 animate-sheet-drop relative">
        {/* Printer plate corner registration marks */}
        <span className="hidden sm:block absolute top-3 left-3 font-ticker text-xs text-[#6e5d47] select-none">+</span>
        <span className="hidden sm:block absolute top-3 right-3 font-ticker text-xs text-[#6e5d47] select-none">+</span>
        <span className="hidden sm:block absolute bottom-3 left-3 font-ticker text-xs text-[#6e5d47] select-none">+</span>
        <span className="hidden sm:block absolute bottom-3 right-3 font-ticker text-xs text-[#6e5d47] select-none">+</span>

        {/* Top Masthead Header */}
        <header className="border-b-2 border-[#2b231a] pb-3 sm:pb-4">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-center gap-3 sm:gap-4">
              <HeroCrest className="w-12 h-12 sm:w-20 sm:h-20 shrink-0" />
              <div>
                <div className="font-stamp text-[10px] sm:text-[11px] uppercase tracking-[0.18em] text-[#5c4d3b]">
                  EST. 2026 · MORNING TYPESETTING
                </div>
                <h1 className="font-masthead text-3xl sm:text-6xl font-black tracking-tight text-[#1b1611] leading-none mt-0.5">
                  Hero<span className="italic font-bold">News</span>
                </h1>
                <p className="font-body italic text-xs sm:text-base text-[#4b4033] mt-1 line-clamp-2">
                  The Deep Tech &amp; AI Nerd Broadsheet — Papers, Famous GitHub Repos, New Apps &amp; Social Trends
                </p>
              </div>
            </div>

            <div className="ink-box w-full md:w-auto px-3 py-2 bg-[#f7f1e3] flex md:block items-center justify-between text-left md:text-right shrink-0">
              <div className="font-condensed text-[11px] uppercase tracking-[0.16em] font-bold text-[#8f2d1f]">
                PRESS ORDER SLIP
              </div>
              <div className="font-body text-xs sm:text-sm font-semibold text-[#1b1611]">
                {todayStr}
              </div>
            </div>
          </div>
        </header>

        {/* Dark Ink Ribbon */}
        <div className="bg-[#1e1812] text-[#f2ead9] px-4 py-2 mt-3 flex flex-wrap items-center justify-between gap-2 text-xs font-condensed tracking-[0.14em] uppercase">
          <span className="flex items-center gap-2">
            <span>★</span>
            <span>{getGreeting()}, Reader — Choose What News Goes To Press Today</span>
            <span>★</span>
          </span>
          <span className="font-ticker text-[11px] text-[#e6c278]">
            {selectedTopics.length} {selectedTopics.length === 1 ? "DESK" : "DESKS"} QUEUED
          </span>
        </div>

        {/* Presets & Reading Mode Bar */}
        <section className="mt-3.5 sm:mt-5 pb-3 sm:pb-4 border-b border-[#2b231a]/30 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar pb-1 sm:pb-0 sm:flex-wrap">
            <span className="font-condensed text-xs uppercase tracking-widest font-bold text-[#4b4033] mr-1 flex items-center gap-1 shrink-0">
              <Sparkles className="w-3.5 h-3.5 text-[#8f2d1f]" /> Presets:
            </span>
            {EDITION_PRESETS.map((preset) => {
              const isMatch =
                preset.topics.length === selectedTopics.length &&
                preset.topics.every((t) => selectedTopics.includes(t));
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectPreset(preset.topics)}
                  className={`shrink-0 px-2.5 sm:px-3 py-1.5 text-xs font-condensed uppercase tracking-wider border transition-colors cursor-pointer ${
                    isMatch
                      ? "bg-[#1e1812] text-[#f2ead9] border-[#1e1812]"
                      : "bg-[#f7f1e3] text-[#1b1611] border-[#2b231a]/45 hover:bg-[#e5dac2]"
                  }`}
                  title={preset.description}
                >
                  {preset.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() =>
                onSelectPreset(allSelected ? ["tech", "ai", "stocks"] : TOPICS.map((t) => t.id))
              }
              className="shrink-0 px-2.5 sm:px-3 py-1.5 text-xs font-condensed uppercase tracking-wider border border-dashed border-[#2b231a] text-[#8f2d1f] hover:bg-[#e5dac2] cursor-pointer"
            >
              {allSelected ? "Essentials" : "All 10"}
            </button>
          </div>

          <div className="flex items-center gap-3">
            {savedCount > 0 && onOpenSavedShortcut && (
              <button
                type="button"
                onClick={onOpenSavedShortcut}
                className="font-stamp text-xs underline underline-offset-4 text-[#8f2d1f] hover:text-[#1b1611] cursor-pointer"
              >
                ★ {savedCount} Saved Clipping{savedCount === 1 ? "" : "s"}
              </button>
            )}
          </div>
        </section>

        {/* Multi-Select Topic Grid */}
        <section className="mt-5" aria-label="Select newspaper sections">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
            <h2 className="font-condensed text-xl sm:text-2xl font-bold uppercase tracking-wide text-[#1b1611]">
              1. Pick Today&apos;s Newspaper Desks
            </h2>
            <span className="font-body italic text-sm text-[#4b4033]">
              Every desk includes a 1-line digest so you never have to read everything
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3.5">
            {TOPICS.map((topic) => {
              const active = selectedTopics.includes(topic.id);
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => onToggleTopic(topic.id)}
                  aria-pressed={active}
                  className={`group relative text-left p-2.5 sm:p-4 border-2 transition-all cursor-pointer flex flex-col justify-between min-h-[92px] sm:min-h-[114px] ${
                    active
                      ? "bg-[#f8f3e7] border-[#1b1611] shadow-[3px_3px_0_#1b1611] sm:shadow-[4px_4px_0_#1b1611] -translate-y-0.5"
                      : "bg-[#ebe1cb]/75 border-[#2b231a]/35 hover:border-[#1b1611] hover:bg-[#f5eddb]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-1.5 sm:gap-2">
                    <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                      <span
                        className={`p-1.5 sm:p-2 border shrink-0 transition-colors ${
                          active
                            ? "bg-[#1e1812] text-[#e6c278] border-[#1e1812]"
                            : "bg-[#dfd3ba] text-[#2b231a] border-[#2b231a]/35"
                        }`}
                      >
                        {TOPIC_ICONS[topic.id]}
                      </span>
                      <div className="min-w-0">
                        <div className="hidden sm:block font-ticker text-[10px] tracking-widest text-[#6a5a47] uppercase">
                          {topic.stampCode} · {topic.deskName}
                        </div>
                        <div className="font-masthead text-sm sm:text-xl font-black text-[#1b1611] leading-tight">
                          {topic.label}
                        </div>
                      </div>
                    </div>

                    <div
                      className={`w-5 h-5 sm:w-6 sm:h-6 border-2 flex items-center justify-center shrink-0 transition-colors ${
                        active
                          ? "bg-[#8f2d1f] border-[#8f2d1f] text-[#f7f1e3]"
                          : "border-[#2b231a]/45 bg-transparent text-transparent"
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[3]" />
                    </div>
                  </div>

                  <div className="mt-2 sm:mt-3 flex items-center justify-between gap-1.5">
                    <p className="font-body text-[11px] sm:text-sm text-[#42372b] leading-snug line-clamp-2">
                      {topic.tagline}
                    </p>
                    {active && (
                      <span className="hidden sm:inline-block font-stamp text-[10px] px-1.5 py-0.5 border border-[#8f2d1f] text-[#8f2d1f] uppercase tracking-wider shrink-0 -rotate-2 bg-[#f8f3e7]">
                        QUEUED
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Step 2: Reading Density Selector + Print Action */}
        <footer className="mt-6 pt-5 border-t-2 border-[#2b231a] flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5 text-sm">
            {/* Fast-Scan vs Classic Toggle */}
            <button
              type="button"
              onClick={onToggleSkimMode}
              className={`px-3 py-2 border font-condensed text-xs uppercase tracking-wider font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                skimMode
                  ? "bg-[#1e1812] text-[#e6c278] border-[#1e1812]"
                  : "bg-[#e6dac0] text-[#1b1611] border-[#2b231a]/50 hover:bg-[#ddd0b2]"
              }`}
              title="Toggle between Fast-Scan 1-Line Briefs and Classic Broadsheet Paragraphs"
            >
              {skimMode ? <Zap className="w-3.5 h-3.5" /> : <Newspaper className="w-3.5 h-3.5" />}
              {skimMode ? "Format: Fast-Scan Briefs" : "Format: Classic Broadsheet"}
            </button>

            <label className="flex items-center gap-2 bg-[#e6dac0] border border-[#2b231a]/45 px-3 py-2">
              <span className="font-condensed text-xs uppercase tracking-wider font-bold text-[#2b231a]">
                Weather:
              </span>
              <select
                value={selectedCity}
                onChange={(e) => onChangeCity(e.target.value)}
                className="bg-transparent font-body font-semibold text-[#1b1611] focus:outline-none cursor-pointer"
              >
                {WEATHER_CITIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={onTogglePhotoMode}
              className="bg-[#e6dac0] border border-[#2b231a]/45 px-3 py-2 font-condensed text-xs uppercase tracking-wider font-bold text-[#2b231a] hover:bg-[#ddd0b2] cursor-pointer"
            >
              Photos: {fullColorPhotos ? "Full Color" : "Vintage Print"}
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              className="bg-[#e6dac0] border border-[#2b231a]/45 px-3 py-2 font-condensed text-xs uppercase tracking-wider font-bold text-[#2b231a] hover:bg-[#ddd0b2] flex items-center gap-1.5 cursor-pointer"
              title="Toggle mechanical press sound"
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-[#8f2d1f]" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
              Audio: {soundEnabled ? "On" : "Muted"}
            </button>
          </div>

          <button
            type="button"
            disabled={selectedTopics.length === 0}
            onClick={onPrint}
            className="hidden sm:flex group bg-[#1e1812] hover:bg-[#8f2d1f] disabled:opacity-45 disabled:cursor-not-allowed text-[#f5efe1] px-7 py-4 border-2 border-[#1b1611] shadow-[5px_5px_0_#8f2d1f] hover:shadow-[3px_3px_0_#1b1611] active:translate-y-0.5 transition-all items-center justify-center gap-3 cursor-pointer shrink-0"
          >
            <Printer className="w-5 h-5 group-hover:scale-110 transition-transform" />
            <span className="font-condensed text-lg sm:text-xl uppercase tracking-[0.14em] font-bold">
              Print My HeroNews ({selectedTopics.length})
            </span>
          </button>
        </footer>
      </main>

      {/* Sticky Mobile Print Action Bar */}
      <div className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-[#1a130d]/95 backdrop-blur-md border-t-2 border-[#c79545] px-3 py-2.5 shadow-[0_-8px_24px_rgba(0,0,0,0.65)]">
        <button
          type="button"
          disabled={selectedTopics.length === 0}
          onClick={onPrint}
          className="w-full bg-[#8f2d1f] active:bg-[#a63626] disabled:opacity-45 text-[#f7f1e3] py-3 px-4 border border-[#e6c278] flex items-center justify-center gap-2.5 cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span className="font-condensed text-base uppercase tracking-[0.14em] font-bold">
            Print My HeroNews ({selectedTopics.length})
          </span>
        </button>
      </div>
    </div>
  );
}
