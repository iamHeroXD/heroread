"use client";

import React, { useEffect, useState } from "react";
import { TOPIC_MAP } from "@/lib/topics";
import { EditionData, TopicId } from "@/types/news";

interface PrintingPressAnimationProps {
  selectedTopics: TopicId[];
  edition: EditionData | null;
  soundEnabled: boolean;
  onComplete: () => void;
}

const PRESS_STAGES = [
  { label: "THREADING 60LB NEWSPRINT WEB", pct: 22 },
  { label: "LOCKING LINOTYPE BRASS MATRICES", pct: 50 },
  { label: "INKING DUPLEX HALFTONE CYLINDERS", pct: 78 },
  { label: "IMPRESSING HERONEWS BROADSHEET", pct: 100 },
];

function GearWheel({ className = "" }: { className?: string }) {
  const teeth = Array.from({ length: 12 }, (_, i) => i * 30);
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      {teeth.map((deg) => (
        <rect
          key={deg}
          x="44"
          y="3"
          width="12"
          height="16"
          rx="2"
          fill="#b8893c"
          stroke="#1c150e"
          strokeWidth="2"
          transform={`rotate(${deg} 50 50)`}
        />
      ))}
      <circle cx="50" cy="50" r="34" fill="#3a2d20" stroke="#b8893c" strokeWidth="5" />
      <circle cx="50" cy="50" r="22" fill="#211912" stroke="#8f2d1f" strokeWidth="3" />
      <line x1="50" y1="20" x2="50" y2="80" stroke="#b8893c" strokeWidth="3" />
      <line x1="20" y1="50" x2="80" y2="50" stroke="#b8893c" strokeWidth="3" />
      <circle cx="50" cy="50" r="8" fill="#e6c278" stroke="#1c150e" strokeWidth="2.5" />
    </svg>
  );
}

export function PrintingPressAnimation({
  selectedTopics,
  edition,
  soundEnabled,
  onComplete,
}: PrintingPressAnimationProps) {
  const [stageIndex, setStageIndex] = useState(0);
  const [minElapsed, setMinElapsed] = useState(false);
  const dataReady = Boolean(edition);

  useEffect(() => {
    if (!soundEnabled) return;
    let ctx: AudioContext | null = null;
    let intervalId: ReturnType<typeof setInterval> | null = null;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      ctx = new AudioCtx();

      const playMechanicalClack = (freq: number, dur: number, gainAmt: number) => {
        if (!ctx) return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(48, ctx.currentTime + dur);
        gain.gain.setValueAtTime(gainAmt, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + dur);
      };

      playMechanicalClack(145, 0.09, 0.045);
      let tick = 0;
      intervalId = setInterval(() => {
        tick++;
        if (tick % 2 === 0) {
          playMechanicalClack(92 + Math.random() * 20, 0.075, 0.035);
        } else {
          playMechanicalClack(185 + Math.random() * 45, 0.045, 0.022);
        }
      }, 185);
    } catch {
      // Ignore audio errors
    }
    return () => {
      if (intervalId) clearInterval(intervalId);
      if (ctx) ctx.close().catch(() => {});
    };
  }, [soundEnabled]);

  useEffect(() => {
    const timers = [
      setTimeout(() => setStageIndex(1), 580),
      setTimeout(() => setStageIndex(2), 1200),
      setTimeout(() => setStageIndex(3), 1850),
      setTimeout(() => setMinElapsed(true), 2550),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  useEffect(() => {
    if (minElapsed && dataReady) {
      const t = setTimeout(onComplete, 380);
      return () => clearTimeout(t);
    }
  }, [minElapsed, dataReady, onComplete]);

  const leadHeadline = edition?.articles[0]?.title;
  const stage = PRESS_STAGES[stageIndex];

  return (
    <div className="min-h-screen py-6 sm:py-10 px-3 sm:px-6 flex flex-col items-center justify-center">
      <div className="w-full max-w-[840px] flex flex-col items-center">
        {/* TOP NEWSPRINT SUPPLY SPOOL + PAPER WEB FEED */}
        <div className="flex flex-col items-center relative z-0 -mb-2">
          <div className="w-48 sm:w-80 h-9 sm:h-11 bg-gradient-to-b from-[#d8ccb2] via-[#f4ecdc] to-[#bfb091] border-2 border-[#2b231a] rounded-full shadow-lg flex items-center justify-between px-3 sm:px-4">
            <div className="w-3 h-3 sm:w-4 sm:h-4 rounded-full bg-[#3a2d20] border border-[#b8893c]" />
            <span className="font-stamp text-[9px] sm:text-[10px] tracking-[0.16em] sm:tracking-[0.2em] text-[#4b4033] uppercase">
              NEWSPRINT · 60LB
            </span>
            <div className="w-3 h-3 sm:w-4 sm:h-4 rounded-full bg-[#3a2d20] border border-[#b8893c]" />
          </div>
          {/* Continuous Paper Web traveling into the press */}
          <div className="w-40 sm:w-64 h-5 sm:h-6 bg-[#efe7d6] border-x-2 border-[#2b231a] relative overflow-hidden">
            <div
              className="absolute inset-0 opacity-25 animate-ink-feed"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(180deg, #8b7b63 0px, #8b7b63 1px, transparent 1px, transparent 8px)",
              }}
            />
          </div>
        </div>

        {/* CAST-IRON & BRASS ROTARY PRINTING PRESS MACHINE */}
        <div className="w-full bg-gradient-to-b from-[#2c2219] via-[#211912] to-[#17110c] border-4 border-[#0b0806] shadow-[0_28px_70px_rgba(0,0,0,0.88)] rounded-t-2xl p-4 sm:p-6 relative z-10 animate-press-body">
          {/* Top Brass Nameplate & Analog Pressure Gauge */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#4d3c2a] pb-3 mb-4">
            <div className="flex items-center gap-3">
              <span className="w-3.5 h-3.5 rounded-full bg-[#d94a38] shadow-[0_0_10px_#d94a38] animate-pulse" />
              <div>
                <div className="font-condensed text-sm sm:text-base tracking-[0.24em] uppercase text-[#e6c278] font-bold leading-none">
                  HeroNews MODEL-IV DUPLEX ROTARY PRESS
                </div>
                <div className="font-ticker text-[10px] text-[#a89677] mt-1">
                  {stage.label}...
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Analog Brass Pressure Gauge */}
              <div className="w-11 h-11 rounded-full bg-[#f5efe1] border-2 border-[#b8893c] relative flex items-end justify-center overflow-hidden shadow-inner">
                <div className="w-0.5 h-4 bg-[#8f2d1f] mb-1.5 rounded-full animate-gauge" />
                <div className="w-2 h-2 rounded-full bg-[#1b1611] absolute bottom-0.5" />
              </div>

              <div className="text-right">
                <div className="font-ticker text-[11px] text-[#e6c278] font-bold">
                  {dataReady ? "WIRE LOCKED" : "SYNCING WIRE"}
                </div>
                <div className="w-28 h-2 bg-[#0f0b08] border border-[#5c4833] mt-1 overflow-hidden">
                  <div
                    className="h-full bg-[#c79545] transition-all duration-500"
                    style={{ width: `${stage.pct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Linotype Brass Matrix Keys Lighting Up */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 mb-3">
            {selectedTopics.map((id, idx) => {
              const locked = stageIndex >= 1 || idx <= stageIndex;
              return (
                <span
                  key={id}
                  className={`px-2 py-0.5 font-ticker text-[10px] uppercase border transition-all duration-300 ${
                    locked
                      ? "bg-[#b8893c] text-[#17110c] border-[#f2ead9] font-bold shadow-[0_0_8px_rgba(230,194,120,0.4)]"
                      : "bg-[#1a130e] text-[#7a6852] border-[#3d3023]"
                  }`}
                >
                  {TOPIC_MAP[id]?.label ?? id}
                </span>
              );
            })}
          </div>

          {/* Mechanical Cylinder & Gear Bay */}
          <div className="bg-[#120d09] border-2 border-[#473828] p-3.5 sm:p-4 rounded-lg relative overflow-hidden">
            <div className="flex items-center justify-between gap-3 sm:gap-5">
              {/* Left Interlocking Brass Gears */}
              <div className="flex items-center -space-x-2 shrink-0">
                <GearWheel className="w-10 h-10 sm:w-18 sm:h-18 animate-roller" />
                <GearWheel className="w-10 h-10 sm:w-12 sm:h-12 animate-roller-reverse hidden sm:block" />
              </div>

              {/* Center Impression Cylinder + Reciprocating Ink Carriage */}
              <div className="flex-1 flex flex-col items-center gap-2 min-w-0">
                <div className="flex items-center justify-center gap-6 w-full">
                  <div className="w-3 h-4 bg-[#b8893c] border border-[#0e0a07] rounded-b animate-piston" />
                  <div className="w-3 h-4 bg-[#8f2d1f] border border-[#0e0a07] rounded-b animate-piston" />
                  <div className="w-3 h-4 bg-[#b8893c] border border-[#0e0a07] rounded-b animate-piston" />
                </div>

                {/* Steel Impression Roller Cylinder with Ink Sheen */}
                <div className="w-full h-8 bg-gradient-to-b from-[#6e6254] via-[#d8cfc2] to-[#3d342a] rounded-full border-2 border-[#0e0a07] relative overflow-hidden flex items-center justify-center shadow-inner">
                  <div className="w-32 h-full bg-gradient-to-r from-[#8f2d1f] via-[#c79545] to-[#8f2d1f] border-x-2 border-[#1b1611] animate-carriage flex items-center justify-center shadow-md">
                    <span className="font-ticker text-[9px] font-bold text-[#f7f1e3] tracking-widest">
                      INK &amp; TYPE-HEAD
                    </span>
                  </div>
                </div>

                <div className="font-ticker text-[10px] text-[#b9a582] uppercase">
                  DAILY EDITION PRESS · {new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                </div>
              </div>

              {/* Right Interlocking Brass Gears */}
              <div className="flex items-center -space-x-2 shrink-0">
                <GearWheel className="w-10 h-10 sm:w-12 sm:h-12 animate-roller hidden sm:block" />
                <GearWheel className="w-10 h-10 sm:w-18 sm:h-18 animate-roller-reverse" />
              </div>
            </div>

            {/* Paper Exit Nip Slot */}
            <div className="mt-3.5 h-3.5 bg-[#050403] border-y-2 border-[#6b543b] rounded-full shadow-[inset_0_3px_6px_rgba(0,0,0,0.95)]" />
          </div>
        </div>

        {/* EMERGING HERONEWS BROADSHEET UNROLLING FROM PRESS */}
        <div className="w-[92%] sm:w-[88%] -mt-2.5 relative z-20 animate-paper-unroll">
          <div className="h-4 bg-gradient-to-b from-black/55 to-transparent pointer-events-none" />

          <div className="broadsheet-paper px-5 sm:px-9 pb-6 pt-3 border-t-0 shadow-[0_28px_55px_rgba(0,0,0,0.78)] relative overflow-hidden">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-[#2b231a]/10 to-transparent animate-ink-feed" />

            <div className="border-b-2 border-[#2b231a] pb-2.5 text-center">
              <div className="font-stamp text-[10px] uppercase tracking-[0.25em] text-[#5c4d3b]">
                FRESH OFF THE PRESS · DAILY LIVE EDITION
              </div>
              <div className="font-masthead text-4xl sm:text-5xl font-black text-[#1b1611] tracking-tight mt-0.5">
                Hero<span className="italic">News</span>
              </div>
            </div>

            <div className="bg-[#1e1812] text-[#f2ead9] text-[10px] font-ticker uppercase tracking-[0.2em] py-1.5 px-3 mt-2 text-center">
              ★ 30-SEC BRIEF ★ BLUESKY &amp; HN VIRAL PULSE ★ SPARKLINES ★ LIVE WIRE ★
            </div>

            <div className="grid grid-cols-12 gap-4 mt-4">
              <div className="col-span-12 sm:col-span-7 border border-[#2b231a] p-3 bg-[#f7f1e3]/85">
                <div className="font-condensed text-[10px] uppercase tracking-widest text-[#8f2d1f] font-bold mb-1">
                  LEAD DISPATCH SETTING ON PLATE…
                </div>
                {leadHeadline ? (
                  <div className="font-condensed text-lg sm:text-xl font-bold uppercase text-[#1b1611] leading-tight mb-2">
                    {leadHeadline}
                  </div>
                ) : (
                  <div className="h-5 bg-[#2b231a] w-4/5 mb-2" />
                )}
                <div className="h-20 bg-[#cfc1a5] border border-[#2b231a]/40 mb-2 flex items-center justify-center font-stamp text-xs text-[#4b4033]">
                  ETCHING HALFTONE PLATES &amp; SPARKLINES...
                </div>
                <div className="space-y-1.5">
                  <div className="h-2 bg-[#2b231a]/30 w-full" />
                  <div className="h-2 bg-[#2b231a]/30 w-4/5" />
                </div>
              </div>

              <div className="col-span-12 sm:col-span-5 space-y-2.5">
                <div className="bg-[#1e1812] text-[#e6c278] p-3 font-condensed uppercase text-center tracking-wider text-sm">
                  DISTILLING {selectedTopics.length} BEATS + VIRAL PULSE
                </div>
                <div className="border border-[#2b231a]/55 p-2.5 space-y-1.5 bg-[#f7f1e3]/60">
                  <div className="font-ticker text-[10px] text-[#5c4d3b]">
                    {edition ? `${edition.articles.length} DISPATCHES READY` : "PULLING WIRE…"}
                  </div>
                  <div className="h-2 bg-[#2b231a]/30 w-full" />
                  <div className="h-2 bg-[#2b231a]/30 w-5/6" />
                </div>
                <div className="border border-[#2b231a]/55 p-2.5 space-y-1.5 bg-[#f7f1e3]/60">
                  <div className="font-ticker text-[10px] text-[#5c4d3b]">
                    {edition ? `${edition.viralPulse.length} VIRAL POSTS · ${edition.markets.length} QUOTES` : "SYNCING PLATFORMS…"}
                  </div>
                  <div className="h-2 bg-[#2b231a]/30 w-full" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Status Footer */}
        <div className="mt-5 flex items-center gap-4">
          <span className="font-ticker text-xs text-[#d6c6a8]">
            {dataReady
              ? "Edition inked & analyzed — unfolding HeroNews..."
              : "Pulling headlines, Bluesky/HN viral buzz & sparklines..."}
          </span>
          {dataReady && (
            <button
              type="button"
              onClick={onComplete}
              className="font-condensed text-xs uppercase tracking-widest text-[#f2ead9] underline underline-offset-4 hover:text-[#e6b36b] cursor-pointer"
            >
              Open Now →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
