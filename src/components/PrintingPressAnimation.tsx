"use client";

import React, { useEffect, useState } from "react";
import { TOPIC_MAP } from "@/lib/topics";
import { TopicId } from "@/types/news";

interface PrintingPressAnimationProps {
  selectedTopics: TopicId[];
  dataReady: boolean;
  soundEnabled: boolean;
  onComplete: () => void;
}

const PRESS_STAGES = [
  "SETTING LEAD TYPE BLOCKS",
  "INKING ROTARY CYLINDERS",
  "PULLING LIVE WIRE DISPATCHES",
  "PRESSING HEROREAD BROADSHEET",
];

export function PrintingPressAnimation({
  selectedTopics,
  dataReady,
  soundEnabled,
  onComplete,
}: PrintingPressAnimationProps) {
  const [stageIndex, setStageIndex] = useState(0);
  const [minElapsed, setMinElapsed] = useState(false);

  // Subtle Web Audio mechanical press sound
  useEffect(() => {
    if (!soundEnabled) return;
    let ctx: AudioContext | null = null;
    let intervalId: ReturnType<typeof setInterval> | null = null;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      ctx = new AudioCtx();
      const playClick = (freq: number, dur: number, gainAmt: number) => {
        if (!ctx) return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setValueAtTime(gainAmt, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + dur);
      };
      playClick(135, 0.08, 0.06);
      intervalId = setInterval(() => {
        playClick(110 + Math.random() * 65, 0.055, 0.035);
      }, 210);
    } catch {
      // Ignore audio errors when blocked by browser autoplay policy
    }
    return () => {
      if (intervalId) clearInterval(intervalId);
      if (ctx) ctx.close().catch(() => {});
    };
  }, [soundEnabled]);

  useEffect(() => {
    const timers = [
      setTimeout(() => setStageIndex(1), 550),
      setTimeout(() => setStageIndex(2), 1150),
      setTimeout(() => setStageIndex(3), 1750),
      setTimeout(() => setMinElapsed(true), 2450),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  useEffect(() => {
    if (minElapsed && dataReady) {
      const t = setTimeout(onComplete, 320);
      return () => clearTimeout(t);
    }
  }, [minElapsed, dataReady, onComplete]);

  const topicLabels = selectedTopics
    .map((id) => TOPIC_MAP[id]?.label ?? id)
    .slice(0, 5)
    .join(" · ");

  return (
    <div className="min-h-screen py-8 px-4 flex flex-col items-center justify-center">
      <div className="w-full max-w-[760px] flex flex-col items-center">
        {/* Vintage Rotary Printing Press Machine */}
        <div className="w-full bg-[#241c15] border-4 border-[#0e0a07] shadow-[0_24px_60px_rgba(0,0,0,0.85)] rounded-t-xl p-5 sm:p-6 relative animate-press-body">
          {/* Brass nameplate */}
          <div className="flex items-center justify-between border-b border-[#5c4833] pb-3 mb-4">
            <div className="flex items-center gap-3">
              <span className="inline-block w-3 h-3 rounded-full bg-[#c94a34] animate-pulse" />
              <span className="font-condensed text-sm sm:text-base tracking-[0.24em] uppercase text-[#e6d7b8] font-bold">
                HeroREAD MODEL-IV ROTARY PRESS
              </span>
            </div>
            <span className="font-ticker text-xs text-[#c7b38b]">
              {dataReady ? "WIRE SYNCED" : "RECEIVING WIRE…"}
            </span>
          </div>

          {/* Mechanical Rollers + Oscillating Carriage */}
          <div className="bg-[#15100c] border-2 border-[#473828] p-4 rounded relative overflow-hidden">
            <div className="flex items-center justify-between gap-4">
              {/* Left spinning ink gear */}
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border-4 border-dashed border-[#a67c37] flex items-center justify-center animate-roller shrink-0">
                <div className="w-6 h-6 rounded-full bg-[#8f2d1f] border-2 border-[#e6d7b8]" />
              </div>

              {/* Center type carriage & ink rollers */}
              <div className="flex-1 flex flex-col items-center gap-2.5 overflow-hidden">
                <div className="w-full h-3 bg-[#362a1e] rounded-full relative overflow-hidden border border-[#6b563e]">
                  <div className="w-24 h-full bg-[#c79545] rounded-full mx-auto animate-carriage" />
                </div>
                <div className="font-stamp text-xs sm:text-sm text-[#f2ead9] tracking-widest text-center">
                  {PRESS_STAGES[stageIndex]}...
                </div>
                <div className="font-ticker text-[11px] text-[#b9a582] uppercase truncate max-w-full">
                  PLATES: {topicLabels}
                  {selectedTopics.length > 5 ? ` +${selectedTopics.length - 5} MORE` : ""}
                </div>
              </div>

              {/* Right spinning ink gear */}
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border-4 border-dashed border-[#a67c37] flex items-center justify-center animate-roller-reverse shrink-0">
                <div className="w-6 h-6 rounded-full bg-[#8f2d1f] border-2 border-[#e6d7b8]" />
              </div>
            </div>

            {/* Paper Exit Slot */}
            <div className="mt-4 h-3 bg-[#080604] border-t-2 border-[#5c4833] rounded-full shadow-inner" />
          </div>
        </div>

        {/* Emerging Broadsheet Paper Rolling Out from Printer Slot */}
        <div className="w-[93%] sm:w-[88%] -mt-2 relative z-10 animate-paper-unroll">
          <div className="broadsheet-paper px-6 sm:px-9 py-6 border-t-0 shadow-[0_26px_50px_rgba(0,0,0,0.75)]">
            <div className="border-b-2 border-[#2b231a] pb-3 text-center">
              <div className="font-stamp text-[10px] uppercase tracking-[0.25em] text-[#5c4d3b]">
                FRESH OFF THE PRESS · TODAY&apos;S CUSTOM EDITION
              </div>
              <div className="font-masthead text-4xl sm:text-5xl font-black text-[#1b1611] tracking-tight mt-1">
                Hero<span className="italic">READ</span>
              </div>
            </div>

            <div className="bg-[#1e1812] text-[#f2ead9] text-[10px] font-ticker uppercase tracking-[0.2em] py-1.5 px-3 mt-2 text-center">
              ★ LIVE DISPATCHES ★ MARKETS ★ WEATHER ★ IMAGES ★
            </div>

            {/* Skeleton broadsheet print preview columns */}
            <div className="grid grid-cols-12 gap-4 mt-4">
              <div className="col-span-12 sm:col-span-7 border border-[#2b231a] p-3 bg-[#f6f0e3]/70">
                <div className="h-5 bg-[#2b231a] w-4/5 mb-2" />
                <div className="h-28 bg-[#cfc1a5] border border-[#2b231a]/40 mb-2 flex items-center justify-center font-stamp text-xs text-[#4b4033]">
                  DEVELOPING HALFTONE PLATES...
                </div>
                <div className="space-y-1.5">
                  <div className="h-2.5 bg-[#2b231a]/35 w-full" />
                  <div className="h-2.5 bg-[#2b231a]/35 w-11/12" />
                  <div className="h-2.5 bg-[#2b231a]/35 w-4/5" />
                </div>
              </div>
              <div className="col-span-12 sm:col-span-5 space-y-2.5">
                <div className="bg-[#1e1812] text-[#efe7d6] p-3 font-condensed uppercase text-center tracking-wider text-sm">
                  INKING {selectedTopics.length} SELECTED SECTIONS
                </div>
                <div className="border border-[#2b231a]/60 p-2.5 space-y-1.5">
                  <div className="h-2.5 bg-[#2b231a]/40 w-3/4" />
                  <div className="h-2 bg-[#2b231a]/25 w-full" />
                  <div className="h-2 bg-[#2b231a]/25 w-5/6" />
                </div>
                <div className="border border-[#2b231a]/60 p-2.5 space-y-1.5">
                  <div className="h-2.5 bg-[#2b231a]/40 w-2/3" />
                  <div className="h-2 bg-[#2b231a]/25 w-full" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Skip / Status Footer */}
        <div className="mt-5 flex items-center gap-4">
          <span className="font-ticker text-xs text-[#d6c6a8]">
            {dataReady
              ? "Edition typeset complete — unfolding broadsheet..."
              : "Fetching live headlines, photos & market quotes..."}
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
