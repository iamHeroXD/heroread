"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Bookmark,
  Check,
  CloudSun,
  Eye,
  Newspaper,
  Printer,
  RefreshCw,
  Search,
  Share2,
  Sparkles,
  Sun,
  TrendingUp,
  Type,
  Zap,
} from "lucide-react";
import { ExecutiveBrief } from "@/components/ExecutiveBrief";
import { HeroCrest } from "@/components/HeroCrest";
import { NerdRadarSection } from "@/components/NerdRadarSection";
import { NewsImage } from "@/components/NewsImage";
import { Sparkline } from "@/components/Sparkline";
import { ViralPulseStrip } from "@/components/ViralPulseStrip";
import { TOPIC_MAP, WEATHER_CITIES } from "@/lib/topics";
import { ArticleSignal, EditionData, NewsArticle, TopicId } from "@/types/news";

export type PaperTheme = "warm" | "daylight" | "sepia";

interface NewspaperViewProps {
  edition: EditionData;
  onSelectArticle: (article: NewsArticle) => void;
  onReprint: () => void;
  onRefreshLive: () => void;
  refreshing: boolean;
  selectedCity: string;
  onChangeCity: (cityId: string) => void;
  fullColorPhotos: boolean;
  onTogglePhotoMode: () => void;
  largeText: boolean;
  onToggleLargeText: () => void;
  skimMode: boolean;
  onToggleSkimMode: () => void;
  paperTheme: PaperTheme;
  onChangePaperTheme: (theme: PaperTheme) => void;
  autoSync: boolean;
  onToggleAutoSync: () => void;
  savedArticles: NewsArticle[];
  onToggleSave: (article: NewsArticle) => void;
  initialTab?: "front" | "sections" | "github" | "markets" | "saved";
}

type TabId = "front" | "sections" | "github" | "markets" | "saved";

const SIGNAL_BADGE: Record<ArticleSignal, string> = {
  BREAKING: "bg-[#8f2d1f] text-[#f7f1e3]",
  "MARKET MOVER": "bg-[#1e1812] text-[#e6c278]",
  LAUNCH: "bg-[#234d32] text-[#f2f7f2]",
  RESEARCH: "bg-[#2e3d59] text-[#f0f4fa]",
  ANALYSIS: "bg-[#5a4326] text-[#f7f1e3]",
  DISPATCH: "bg-[#3f3529] text-[#efe7d6]",
};

function formatTimeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function formatPrice(price: number): string {
  if (price >= 1000) return price.toLocaleString("en-US", { maximumFractionDigits: 2 });
  if (price >= 10) return price.toFixed(2);
  return price.toFixed(3);
}

const DAILY_TRIVIA = [
  {
    q: "Which 19th-century invention allowed newspapers like HeroNews to print thousands of sheets per hour on continuous paper rolls?",
    options: ["Rotary Printing Press", "Daguerreotype", "Linotype Telegraph"],
    answer: 0,
    fact: "Richard March Hoe's rotary printing press (1843) revolutionized mass-market daily broadsheets!",
  },
  {
    q: "In classic newspaper terminology, what is the large headline banner across the very top of the front page called?",
    options: ["A Footnote", "A Masthead / Skyline", "A Gutter"],
    answer: 1,
    fact: "The masthead & skyline announce the paper's identity and biggest breaking story of the day.",
  },
];

export function NewspaperView({
  edition,
  onSelectArticle,
  onReprint,
  onRefreshLive,
  refreshing,
  selectedCity,
  onChangeCity,
  fullColorPhotos,
  onTogglePhotoMode,
  largeText,
  onToggleLargeText,
  skimMode,
  onToggleSkimMode,
  paperTheme,
  onChangePaperTheme,
  autoSync,
  onToggleAutoSync,
  savedArticles,
  onToggleSave,
  initialTab = "front",
}: NewspaperViewProps) {
  const [activeTab, setActiveTab] = useState<TabId>(initialTab);
  const [topicFilter, setTopicFilter] = useState<TopicId | "all">("all");
  const [activeEntity, setActiveEntity] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [triviaChoice, setTriviaChoice] = useState<number | null>(null);
  const [subscriberEmail, setSubscriberEmail] = useState("");
  const [subscribedMsg, setSubscribedMsg] = useState(false);
  const [sharedCopied, setSharedCopied] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Power keyboard shortcuts for fast navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT")) {
        return;
      }
      if (e.key === "/") {
        e.preventDefault();
        setActiveTab("front");
        setTimeout(() => searchInputRef.current?.focus(), 20);
      } else if (e.key.toLowerCase() === "s") {
        onToggleSkimMode();
      } else if (e.key.toLowerCase() === "m") {
        setActiveTab("markets");
      } else if (e.key.toLowerCase() === "f") {
        setActiveTab("front");
      } else if (e.key.toLowerCase() === "r") {
        onReprint();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onToggleSkimMode, onReprint]);

  const cyclePaperTheme = () => {
    const order: PaperTheme[] = ["warm", "daylight", "sepia"];
    const next = order[(order.indexOf(paperTheme) + 1) % order.length];
    onChangePaperTheme(next);
  };

  const handleShareEdition = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setSharedCopied(true);
      setTimeout(() => setSharedCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const savedIds = useMemo(() => new Set(savedArticles.map((a) => a.id)), [savedArticles]);

  const filteredArticles = useMemo(() => {
    return edition.articles.filter((art) => {
      if (topicFilter !== "all" && art.topic !== topicFilter) return false;
      if (activeEntity) {
        const needle = activeEntity.toLowerCase();
        const matchesEntity =
          art.entities.some((e) => e.toLowerCase() === needle) ||
          art.title.toLowerCase().includes(needle) ||
          art.summary.toLowerCase().includes(needle);
        if (!matchesEntity) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          art.title.toLowerCase().includes(q) ||
          art.tldr.toLowerCase().includes(q) ||
          art.summary.toLowerCase().includes(q) ||
          art.source.toLowerCase().includes(q) ||
          art.topicLabel.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [edition.articles, topicFilter, activeEntity, searchQuery]);

  const photoArticles = useMemo(
    () => filteredArticles.filter((a) => Boolean(a.image)),
    [filteredArticles]
  );

  const leadArticle = photoArticles[0] ?? filteredArticles[0] ?? null;
  const usedIds = new Set<string>(leadArticle ? [leadArticle.id] : []);

  const takeNext = (count: number, preferPhoto = false): NewsArticle[] => {
    const pool = preferPhoto ? [...photoArticles, ...filteredArticles] : filteredArticles;
    const picked: NewsArticle[] = [];
    for (const art of pool) {
      if (usedIds.has(art.id)) continue;
      usedIds.add(art.id);
      picked.push(art);
      if (picked.length >= count) break;
    }
    return picked;
  };

  const rankedList = takeNext(5, false);
  const wireFeaturePhoto = takeNext(1, true)[0] ?? null;
  const wireDispatches = takeNext(3, false);
  const fourPanelStrip = takeNext(4, true);
  const pictureGallery = takeNext(5, true);
  const briefHighlights = takeNext(4, false);

  const todayFormatted = new Date(edition.generatedAt).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const trivia = DAILY_TRIVIA[new Date().getDate() % DAILY_TRIVIA.length];
  const bodySizeClass = largeText ? "text-[17px] leading-[1.7]" : "text-[15.5px] leading-[1.62]";

  const tickerItems = useMemo(() => {
    const quoteStrings = edition.markets.map(
      (q) =>
        `${q.symbol} $${formatPrice(q.price)} (${q.changePercent >= 0 ? "+" : ""}${q.changePercent.toFixed(2)}%)`
    );
    const headlineStrings = edition.articles
      .slice(0, 8)
      .map((a) => `${a.topicLabel.toUpperCase()}: ${a.title}`);
    return [...quoteStrings, ...headlineStrings];
  }, [edition.markets, edition.articles]);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subscriberEmail.trim()) return;
    setSubscribedMsg(true);
    setSubscriberEmail("");
    setTimeout(() => setSubscribedMsg(false), 4000);
  };

  const renderCardSummary = (art: NewsArticle) => {
    if (skimMode) {
      return (
        <div className="mt-2 bg-[#efe7d6]/85 border-l-2 border-[#8f2d1f] pl-2.5 py-1">
          <span className="font-condensed text-[10px] uppercase tracking-wider font-bold text-[#8f2d1f] mr-1.5">
            KEY POINT:
          </span>
          <span className={`font-body text-[#1b1611] ${largeText ? "text-[15.5px]" : "text-sm"}`}>
            {art.tldr}
          </span>
        </div>
      );
    }
    return (
      <p className={`font-body text-[#3b3126] mt-1.5 line-clamp-3 ${largeText ? "text-base" : "text-sm"}`}>
        {art.summary}
      </p>
    );
  };

  return (
    <div className="min-h-screen py-2 sm:py-9 px-1.5 sm:px-6 lg:pl-14 flex flex-col items-center">
      {/* Sticky Mobile Bookmark Navigation */}
      <nav
        className="no-print lg:hidden sticky top-0 z-30 w-full max-w-[1140px] bg-[#1a130d]/95 backdrop-blur-md border-b-2 border-[#c79545] px-2 py-2 mb-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar shadow-lg"
        aria-label="Newspaper sections"
      >
        {(
          [
            ["front", "Front"],
            ["sections", "Beats"],
            ["github", "GitHub & Apps"],
            ["markets", "Markets"],
            ["saved", `Saved (${savedArticles.length})`],
          ] as Array<[TabId, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`shrink-0 px-3 py-1.5 font-condensed text-xs uppercase tracking-wider border cursor-pointer ${
              activeTab === id
                ? "bg-[#efe7d6] text-[#8f2d1f] border-[#e6c278] font-bold"
                : "bg-[#2c231a] text-[#e6dac0] border-[#4e3f2f]"
            }`}
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          onClick={onReprint}
          className="shrink-0 px-3 py-1.5 font-condensed text-xs uppercase tracking-wider bg-[#8f2d1f] text-[#f5efe1] border border-[#e6c278] cursor-pointer"
        >
          Reprint
        </button>
      </nav>

      {/* Main Weathered Broadsheet Container */}
      <div className="relative w-full max-w-[1140px]">
        {/* Left Spine Bookmark Tabs (Desktop) */}
        <aside
          className="no-print hidden lg:flex flex-col gap-2.5 absolute -left-[44px] top-44 z-20"
          aria-label="Broadsheet spine tabs"
        >
          {(
            [
              ["front", "FRONT"],
              ["sections", "BEATS"],
              ["github", "GITHUB"],
              ["markets", "MARKETS"],
              ["saved", `SAVED (${savedArticles.length})`],
            ] as Array<[TabId, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`w-[44px] py-4 rounded-l-md border border-r-0 font-condensed text-[11px] font-bold tracking-[0.2em] uppercase transition-all cursor-pointer flex items-center justify-center shadow-[-3px_3px_8px_rgba(0,0,0,0.45)] ${
                activeTab === id
                  ? "bg-[#efe7d6] text-[#8f2d1f] border-[#2b231a] -translate-x-1"
                  : "bg-[#3a2f24] text-[#e5d9c0] border-[#1c1610] hover:bg-[#4c3e30]"
              }`}
            >
              <span className="vertical-label">{label}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={onReprint}
            title="Choose different topics & reprint"
            className="w-[44px] py-4 rounded-l-md border border-r-0 border-[#1c1610] bg-[#8f2d1f] hover:bg-[#a63626] text-[#f6efe0] font-condensed text-[11px] font-bold tracking-[0.2em] uppercase transition-all cursor-pointer flex items-center justify-center shadow-[-3px_3px_8px_rgba(0,0,0,0.45)]"
          >
            <span className="vertical-label">REPRINT</span>
          </button>
        </aside>

        <main
          className={`broadsheet-paper px-3 sm:px-9 py-4 sm:py-8 ${
            paperTheme === "daylight"
              ? "paper-daylight"
              : paperTheme === "sepia"
                ? "paper-sepia"
                : ""
          }`}
        >
          {/* ================= MASTHEAD ================= */}
          <header className="border-b-2 border-[#2b231a] pb-3 sm:pb-3.5">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 sm:gap-4">
              <div className="flex items-center gap-3 sm:gap-5">
                <HeroCrest className="w-12 h-12 sm:w-20 sm:h-20 shrink-0" />
                <div>
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 font-stamp text-[10px] sm:text-[11px] uppercase tracking-[0.16em] sm:tracking-[0.2em] text-[#5c4d3b]">
                    <span>EST. 2026</span>
                    <span>·</span>
                    <span>{edition.editionNumber}</span>
                    <span className="hidden sm:inline">·</span>
                    <span className="text-[#8f2d1f] font-bold">
                      {skimMode ? "FAST-SCAN" : "BROADSHEET"}
                    </span>
                  </div>
                  <h1 className="font-masthead text-4xl sm:text-7xl font-black tracking-tight text-[#1b1611] leading-[0.95] mt-0.5 sm:mt-1">
                    Hero<span className="italic font-bold">News</span>
                  </h1>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="h-[1px] w-4 sm:w-6 bg-[#2b231a]" />
                    <p className="font-body italic text-xs sm:text-sm text-[#4b4033] line-clamp-1">
                      {edition.selectedTopics.map((t) => TOPIC_MAP[t]?.label).join(", ")}
                    </p>
                  </div>
                </div>
              </div>

              <div className="ink-box w-full md:w-auto bg-[#f7f1e3]/90 px-3 sm:px-4 py-2 sm:py-2.5 flex md:flex-col items-center md:items-end justify-between text-left md:text-right shrink-0 md:min-w-[220px]">
                <div className="font-condensed text-[11px] uppercase tracking-[0.14em] sm:tracking-[0.18em] font-bold text-[#1b1611]">
                  {todayFormatted}
                </div>
                <div className="flex items-center gap-1.5 text-xs sm:text-sm font-body font-semibold text-[#2b231a]">
                  <CloudSun className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#8f2d1f]" />
                  <span>
                    {edition.weather.city}: {edition.weather.temperatureC}°C
                  </span>
                </div>
                <div className="hidden md:block font-ticker text-[10px] text-[#5c4d3b] uppercase mt-0.5">
                  {edition.weather.condition} · WIND {edition.weather.windKmh} KM/H
                </div>
              </div>
            </div>
          </header>

          {/* ================= DARK STAR TICKER STRIP ================= */}
          <div className="bg-[#1c1610] text-[#f2ead9] py-2 px-3 mt-2.5 flex items-center gap-3 overflow-hidden border-y border-[#1b1611]">
            <span className="shrink-0 bg-[#8f2d1f] text-[#f5efe1] px-2 py-0.5 font-condensed text-[11px] uppercase tracking-[0.18em] font-bold">
              ★ LIVE WIRE
            </span>
            <div className="flex-1 overflow-hidden">
              <div className="animate-ticker font-ticker text-xs tracking-wide whitespace-nowrap">
                {[...tickerItems, ...tickerItems].map((item, idx) => (
                  <span key={idx} className="inline-flex items-center gap-3 mr-6">
                    <span>{item}</span>
                    <span className="text-[#c79545]">★</span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* ================= 4-COLUMN UTILITY & MODE STRIP ================= */}
          <section className="no-print grid grid-cols-2 lg:grid-cols-4 border-b-2 border-[#2b231a] divide-y sm:divide-y-0 sm:divide-x divide-[#2b231a]/35 py-2 sm:py-3">
            {/* Col 1: Fast-Scan Mode Switcher */}
            <div className="px-2 sm:px-3 py-1.5 flex flex-col justify-center gap-1 border-r border-[#2b231a]/25 sm:border-r-0">
              <div className="font-condensed text-xs uppercase tracking-[0.16em] font-bold text-[#4b4033]">
                ANALYSIS MODE
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => !skimMode && onToggleSkimMode()}
                  className={`flex-1 px-2 py-1.5 text-[11px] font-condensed uppercase tracking-wider border cursor-pointer flex items-center justify-center gap-1 ${
                    skimMode
                      ? "bg-[#1e1812] text-[#e6c278] border-[#1e1812] font-bold"
                      : "bg-[#f7f1e3] text-[#1b1611] border-[#2b231a]/45 hover:bg-[#e5dac2]"
                  }`}
                >
                  <Zap className="w-3 h-3" /> Skim Briefs
                </button>
                <button
                  type="button"
                  onClick={() => skimMode && onToggleSkimMode()}
                  className={`flex-1 px-2 py-1.5 text-[11px] font-condensed uppercase tracking-wider border cursor-pointer flex items-center justify-center gap-1 ${
                    !skimMode
                      ? "bg-[#1e1812] text-[#e6c278] border-[#1e1812] font-bold"
                      : "bg-[#f7f1e3] text-[#1b1611] border-[#2b231a]/45 hover:bg-[#e5dac2]"
                  }`}
                >
                  <Newspaper className="w-3 h-3" /> Full Prose
                </button>
              </div>
            </div>

            {/* Col 2: Market Snapshot + Mini Sparkline */}
            <button
              type="button"
              onClick={() => setActiveTab("markets")}
              className="px-3 py-1.5 text-left hover:bg-[#e7dbc2]/70 transition-colors cursor-pointer flex items-center justify-between gap-2"
            >
              <div>
                <div className="font-condensed text-xs uppercase tracking-[0.16em] font-bold text-[#4b4033] flex items-center gap-1.5">
                  <span>EXCHANGE DESK</span>
                  <TrendingUp className="w-3.5 h-3.5 text-[#8f2d1f]" />
                </div>
                <div className="font-masthead text-lg font-black text-[#1b1611] leading-tight mt-0.5">
                  {edition.markets[0]
                    ? `${edition.markets[0].symbol}: $${formatPrice(edition.markets[0].price)}`
                    : "Markets"}
                </div>
                <div className="font-ticker text-[10px] text-[#5c4d3b]">
                  {edition.markets[0]
                    ? `${edition.markets[0].changePercent >= 0 ? "+" : ""}${edition.markets[0].changePercent.toFixed(2)}% · Full floor →`
                    : "Open ticker →"}
                </div>
              </div>
              {edition.markets[0]?.sparkline && (
                <Sparkline
                  points={edition.markets[0].sparkline}
                  positive={edition.markets[0].changePercent >= 0}
                  width={72}
                  height={28}
                />
              )}
            </button>

            {/* Col 3: Reading Comfort & Weather */}
            <div className="col-span-2 lg:col-span-1 px-2 sm:px-3 py-2 sm:py-1.5 flex flex-col justify-center gap-1.5 border-t border-[#2b231a]/25 lg:border-t-0">
              <div className="flex items-center justify-between">
                <span className="font-condensed text-xs uppercase tracking-[0.16em] font-bold text-[#4b4033]">
                  READABILITY &amp; CITY
                </span>
                <select
                  value={selectedCity}
                  onChange={(e) => onChangeCity(e.target.value)}
                  className="bg-transparent font-ticker text-[10px] text-[#8f2d1f] font-bold cursor-pointer focus:outline-none"
                  aria-label="Select weather city"
                >
                  {WEATHER_CITIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onToggleLargeText}
                  className={`flex-1 px-2 py-1 text-[11px] font-condensed uppercase tracking-wider border cursor-pointer flex items-center justify-center gap-1 ${
                    largeText
                      ? "bg-[#1e1812] text-[#f2ead9] border-[#1e1812]"
                      : "bg-[#f7f1e3] text-[#1b1611] border-[#2b231a]/45 hover:bg-[#e5dac2]"
                  }`}
                >
                  <Type className="w-3 h-3" /> {largeText ? "Large" : "Std"}
                </button>
                <button
                  type="button"
                  onClick={onTogglePhotoMode}
                  className={`flex-1 px-2 py-1 text-[11px] font-condensed uppercase tracking-wider border cursor-pointer flex items-center justify-center gap-1 ${
                    fullColorPhotos
                      ? "bg-[#1e1812] text-[#f2ead9] border-[#1e1812]"
                      : "bg-[#f7f1e3] text-[#1b1611] border-[#2b231a]/45 hover:bg-[#e5dac2]"
                  }`}
                >
                  <Eye className="w-3 h-3" /> {fullColorPhotos ? "Color" : "Vintage"}
                </button>
                <button
                  type="button"
                  onClick={cyclePaperTheme}
                  className="flex-1 px-2 py-1 text-[11px] font-condensed uppercase tracking-wider border border-[#2b231a]/45 bg-[#f7f1e3] hover:bg-[#e5dac2] text-[#1b1611] flex items-center justify-center gap-1 cursor-pointer"
                  title="Switch paper reading tint"
                >
                  <Sun className="w-3 h-3" /> {paperTheme}
                </button>
              </div>
            </div>

            {/* Col 4: Refresh, Share & Reprint */}
            <div className="col-span-2 lg:col-span-1 px-2 sm:px-3 py-2 sm:py-1.5 flex flex-col justify-center gap-1.5 border-t border-[#2b231a]/25 lg:border-t-0">
              <div className="flex items-center justify-between">
                <span className="font-condensed text-xs uppercase tracking-[0.16em] font-bold text-[#4b4033]">
                  PRESS CONTROLS
                </span>
                <button
                  type="button"
                  onClick={onToggleAutoSync}
                  className={`font-ticker text-[10px] cursor-pointer ${
                    autoSync ? "text-[#1f592c] font-bold" : "text-[#6b5b47]"
                  }`}
                  title="Toggle 5-minute live auto-refresh"
                >
                  {autoSync ? "● AUTO 5M" : "○ MANUAL"}
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onRefreshLive}
                  disabled={refreshing}
                  className="flex-1 px-2 py-1 text-[11px] font-condensed uppercase tracking-wider border border-[#2b231a] bg-[#f7f1e3] hover:bg-[#e5dac2] text-[#1b1611] flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3 h-3 ${refreshing ? "animate-spin" : ""}`} />
                  {refreshing ? "Sync" : "Sync"}
                </button>
                <button
                  type="button"
                  onClick={handleShareEdition}
                  className="flex-1 px-2 py-1 text-[11px] font-condensed uppercase tracking-wider border border-[#2b231a] bg-[#f7f1e3] hover:bg-[#e5dac2] text-[#1b1611] flex items-center justify-center gap-1 cursor-pointer"
                  title="Copy shareable link to this custom edition"
                >
                  {sharedCopied ? <Check className="w-3 h-3 text-[#1f592c]" /> : <Share2 className="w-3 h-3" />}
                  {sharedCopied ? "Copied" : "Share"}
                </button>
                <button
                  type="button"
                  onClick={onReprint}
                  className="flex-1 px-2 py-1 text-[11px] font-condensed uppercase tracking-wider border border-[#1b1611] bg-[#8f2d1f] hover:bg-[#a63626] text-[#f5efe1] flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Printer className="w-3 h-3" /> Topics
                </button>
              </div>
            </div>
          </section>

          {/* ================= 30-SECOND EXECUTIVE BRIEF (ON FRONT & BEATS) ================= */}
          {(activeTab === "front" || activeTab === "sections") && edition.articles.length > 0 && (
            <ExecutiveBrief
              insights={edition.insights}
              articles={edition.articles}
              activeEntity={activeEntity}
              onSelectEntity={setActiveEntity}
              onSelectArticle={onSelectArticle}
            />
          )}

          {/* ================= VIRAL ACROSS PLATFORMS TODAY ================= */}
          {activeTab === "front" && edition.viralPulse && edition.viralPulse.length > 0 && (
            <ViralPulseStrip posts={edition.viralPulse} />
          )}

          {/* ================= FILTER & SEARCH BAR ================= */}
          {(activeTab === "front" || activeTab === "sections") && (
            <section className="no-print py-2.5 sm:py-3 mt-2 border-b border-[#2b231a]/30 flex flex-col md:flex-row md:items-center justify-between gap-2.5">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 md:pb-0 md:flex-wrap">
                <button
                  type="button"
                  onClick={() => setTopicFilter("all")}
                  className={`shrink-0 px-2.5 py-1 font-condensed text-xs uppercase tracking-wider border cursor-pointer ${
                    topicFilter === "all"
                      ? "bg-[#1e1812] text-[#f2ead9] border-[#1e1812]"
                      : "bg-transparent text-[#2b231a] border-[#2b231a]/40 hover:bg-[#e4d7bd]"
                  }`}
                >
                  All ({edition.articles.length})
                </button>
                {edition.selectedTopics.map((id) => {
                  const meta = TOPIC_MAP[id];
                  const count = edition.articles.filter((a) => a.topic === id).length;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setTopicFilter(id)}
                      className={`shrink-0 px-2.5 py-1 font-condensed text-xs uppercase tracking-wider border cursor-pointer ${
                        topicFilter === id
                          ? "bg-[#8f2d1f] text-[#f5efe1] border-[#8f2d1f]"
                          : "bg-transparent text-[#2b231a] border-[#2b231a]/40 hover:bg-[#e4d7bd]"
                      }`}
                    >
                      {meta?.label} ({count})
                    </button>
                  );
                })}
                {activeEntity && (
                  <button
                    type="button"
                    onClick={() => setActiveEntity(null)}
                    className="px-2.5 py-1 font-ticker text-[11px] bg-[#8f2d1f] text-[#f5efe1] cursor-pointer"
                  >
                    Topic: {activeEntity} ×
                  </button>
                )}
              </div>

              <div className="relative w-full md:w-64">
                <Search className="w-3.5 h-3.5 text-[#5c4d3b] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter dispatches (/ to focus)..."
                  className="w-full pl-8 pr-3 py-1.5 bg-[#f7f1e3] border border-[#2b231a]/50 font-body text-sm text-[#1b1611] placeholder:text-[#756754] focus:outline-none focus:border-[#1b1611]"
                />
              </div>
            </section>
          )}

          {/* ================= TAB 1: FRONT PAGE ================= */}
          {activeTab === "front" && (
            <>
              {filteredArticles.length === 0 ? (
                <div className="py-14 text-center border-2 border-dashed border-[#2b231a]/40 my-6">
                  <p className="font-masthead text-2xl font-bold text-[#1b1611]">
                    No dispatches match your active filter
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setTopicFilter("all");
                      setActiveEntity(null);
                    }}
                    className="mt-3 px-4 py-2 bg-[#1e1812] text-[#f2ead9] font-condensed text-xs uppercase tracking-wider cursor-pointer"
                  >
                    Reset All Filters
                  </button>
                </div>
              ) : (
                <>
                  {/* BOX 1: LEAD HERO STORY + RANKED WIRE + DARK STAMP BRIEF */}
                  {leadArticle && (
                    <section className="ink-box mt-4 bg-[#f5efe1]/75 p-3.5 sm:p-5 relative">
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                        {/* Left/Main Lead Story (7 cols) */}
                        <div className="lg:col-span-7 flex gap-2.5">
                          <div className="hidden sm:flex items-center justify-center border-r border-[#2b231a]/30 pr-2">
                            <span className="vertical-label font-condensed text-[11px] font-bold uppercase text-[#5c4d3b]">
                              FRONT PAGE · {leadArticle.deskName}
                            </span>
                          </div>

                          <div
                            className="flex-1 group cursor-pointer"
                            onClick={() => onSelectArticle(leadArticle)}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#2b231a] pb-2 mb-3">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`px-2 py-0.5 font-condensed text-xs uppercase tracking-[0.16em] ${
                                    SIGNAL_BADGE[leadArticle.signal]
                                  }`}
                                >
                                  ★ {leadArticle.signal}
                                </span>
                                <span className="font-condensed text-xs uppercase tracking-wider font-bold text-[#8f2d1f]">
                                  {leadArticle.topicLabel}
                                </span>
                              </div>
                              <span className="font-ticker text-xs text-[#5c4d3b]">
                                {leadArticle.source} · {formatTimeAgo(leadArticle.publishedAt)}
                              </span>
                            </div>

                            <h2 className="font-condensed text-3xl sm:text-5xl font-bold uppercase tracking-tight text-[#1b1611] leading-[1.02] group-hover:text-[#8f2d1f] transition-colors">
                              {leadArticle.title}
                            </h2>

                            <div className="mt-3.5 relative">
                              <NewsImage
                                src={leadArticle.image}
                                alt={leadArticle.title}
                                topic={leadArticle.topic}
                                fullColor={fullColorPhotos}
                                className="w-full h-56 sm:h-76"
                              />
                              <div className="flex items-center justify-between mt-1.5 text-[11px] font-stamp text-[#5c4d3b]">
                                <span>FIG 1. {leadArticle.source.toUpperCase()} WIRE PLATE</span>
                                <span>{leadArticle.readTimeMin} MIN FULL READ</span>
                              </div>
                            </div>

                            {skimMode ? (
                              <div className="mt-3 border-2 border-[#1b1611] bg-[#efe7d6] p-3 space-y-1.5">
                                <div className="font-condensed text-[11px] uppercase tracking-[0.16em] font-bold text-[#8f2d1f]">
                                  ⚡ INSTANT TAKEAWAY
                                </div>
                                <p className={`font-body font-semibold text-[#1b1611] ${bodySizeClass}`}>
                                  {leadArticle.tldr}
                                </p>
                                <p className="font-body text-xs text-[#4b4033] pt-1 border-t border-[#2b231a]/20">
                                  <strong className="uppercase font-condensed tracking-wider text-[#1b1611]">
                                    Why it matters:
                                  </strong>{" "}
                                  {leadArticle.whyItMatters}
                                </p>
                              </div>
                            ) : (
                              <p className={`mt-3 font-body text-[#241d15] drop-cap ${bodySizeClass}`}>
                                {leadArticle.summary}
                              </p>
                            )}

                            <div className="mt-3 flex items-center justify-between">
                              <span className="font-condensed text-xs uppercase tracking-[0.16em] font-bold text-[#8f2d1f] group-hover:underline">
                                Open 15s Brief &amp; Full Story →
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onToggleSave(leadArticle);
                                }}
                                className="font-stamp text-xs text-[#4b4033] hover:text-[#1b1611] flex items-center gap-1 cursor-pointer"
                              >
                                <Bookmark
                                  className="w-3.5 h-3.5"
                                  fill={savedIds.has(leadArticle.id) ? "currentColor" : "none"}
                                />
                                {savedIds.has(leadArticle.id) ? "Saved" : "Clip"}
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Right Column: Ranked Top Bulletins + Dark Stamp Callout (5 cols) */}
                        <div className="lg:col-span-5 flex flex-col justify-between gap-4 lg:border-l lg:border-[#2b231a]/30 lg:pl-5">
                          <div className="space-y-3">
                            <div className="flex items-center justify-between border-b border-[#2b231a]/40 pb-1.5">
                              <span className="font-condensed text-sm uppercase tracking-[0.16em] font-bold text-[#1b1611]">
                                TOP EDITION BULLETINS
                              </span>
                              <span className="font-ticker text-[10px] text-[#5c4d3b]">
                                RANKED LIVE
                              </span>
                            </div>

                            {rankedList.map((art, i) => (
                              <div
                                key={art.id}
                                onClick={() => onSelectArticle(art)}
                                className="group cursor-pointer border-b border-[#2b231a]/20 pb-2.5 last:border-b-0"
                              >
                                <div className="flex items-baseline gap-2.5">
                                  <span className="font-masthead text-2xl font-black text-[#1b1611] leading-none shrink-0">
                                    {rankedList.length - i}.
                                  </span>
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-1.5 font-ticker text-[10px] uppercase text-[#8f2d1f] mb-0.5">
                                      <span className="font-bold">{art.topicLabel}</span>
                                      <span className="text-[#5c4d3b]">
                                        · {art.source} · {formatTimeAgo(art.publishedAt)}
                                      </span>
                                    </div>
                                    <h3 className="font-body font-bold text-[15px] leading-snug text-[#1b1611] group-hover:text-[#8f2d1f] transition-colors">
                                      {art.title}
                                    </h3>
                                    {skimMode && (
                                      <p className="font-body text-xs text-[#4b4033] mt-0.5 line-clamp-1">
                                        → {art.tldr}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* Dark Ink Stamp Box */}
                          <div className="bg-[#1e1812] text-[#f2ead9] p-4 border-2 border-[#1b1611] text-center shadow-[4px_4px_0_rgba(43,35,26,0.35)]">
                            <div className="font-stamp text-[11px] tracking-[0.22em] text-[#e6c278] uppercase">
                              EXCLUSIVE EDITION INTEL:
                            </div>
                            <div className="font-masthead text-2xl sm:text-3xl font-black tracking-tight mt-1">
                              {edition.articles.length} Stories → {edition.insights.skimReadMinutes}m Skim
                            </div>
                            <div className="font-body italic text-xs text-[#d6cab2] mt-1">
                              {edition.selectedTopics.length} selected beats ·{" "}
                              {edition.markets.length} live sparkline quotes
                            </div>
                            <div className="mt-2.5 flex justify-center gap-2">
                              <button
                                type="button"
                                onClick={() => setActiveTab("sections")}
                                className="px-3 py-1 bg-[#f2ead9] text-[#1b1611] font-condensed text-xs uppercase tracking-wider font-bold hover:bg-[#e6c278] cursor-pointer"
                              >
                                Browse By Beat
                              </button>
                              <button
                                type="button"
                                onClick={() => setActiveTab("markets")}
                                className="px-3 py-1 border border-[#e6c278] text-[#e6c278] font-condensed text-xs uppercase tracking-wider font-bold hover:bg-[#2f251b] cursor-pointer"
                              >
                                Market Charts
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </section>
                  )}

                  {/* BOX 2: "NEWS & WIRE" 3-COLUMN FEATURE BLOCK */}
                  {(wireDispatches.length > 0 || wireFeaturePhoto) && (
                    <section className="ink-box mt-5 p-4 sm:p-5 bg-[#efe7d6]/85 relative">
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                        <div className="lg:col-span-4 space-y-3.5">
                          {wireDispatches.map((art) => (
                            <div
                              key={art.id}
                              onClick={() => onSelectArticle(art)}
                              className="group cursor-pointer border-b border-[#2b231a]/25 pb-3 last:border-b-0"
                            >
                              <div className="flex items-center gap-1.5">
                                <span className="inline-block bg-[#1e1812] text-[#f2ead9] px-2 py-0.5 font-ticker text-[10px] uppercase tracking-wider">
                                  » {art.topicLabel} · {formatTimeAgo(art.publishedAt)}
                                </span>
                                {art.metrics[0] && (
                                  <span className="font-ticker text-[10px] font-bold text-[#8f2d1f]">
                                    {art.metrics[0]}
                                  </span>
                                )}
                              </div>
                              <h3 className="font-masthead font-bold text-base sm:text-lg text-[#1b1611] leading-snug mt-1.5 group-hover:text-[#8f2d1f]">
                                {art.title}
                              </h3>
                              <p className="font-body text-sm text-[#42372b] line-clamp-2 mt-1">
                                {skimMode ? art.tldr : art.summary}
                              </p>
                            </div>
                          ))}
                        </div>

                        <div className="lg:col-span-3 flex flex-col items-center justify-center text-center border-y lg:border-y-0 lg:border-x border-[#2b231a]/30 py-4 px-2 select-none">
                          <div className="font-condensed text-5xl sm:text-6xl font-bold tracking-tight text-[#1b1611] leading-none">
                            NEWS
                          </div>
                          <div className="font-masthead italic text-7xl sm:text-8xl font-black text-[#8f2d1f] leading-[0.8] my-1">
                            &amp;
                          </div>
                          <div className="font-condensed text-5xl sm:text-6xl font-bold tracking-tight text-[#1b1611] leading-none">
                            WIRE
                          </div>
                          <div className="font-stamp text-[10px] uppercase tracking-[0.2em] text-[#5c4d3b] mt-2">
                            HOURLY DISPATCHES
                          </div>
                        </div>

                        {wireFeaturePhoto && (
                          <div
                            className="lg:col-span-5 flex gap-2.5 group cursor-pointer"
                            onClick={() => onSelectArticle(wireFeaturePhoto)}
                          >
                            <div className="flex-1 flex flex-col justify-between">
                              <div>
                                <NewsImage
                                  src={wireFeaturePhoto.image}
                                  alt={wireFeaturePhoto.title}
                                  topic={wireFeaturePhoto.topic}
                                  fullColor={fullColorPhotos}
                                  className="w-full h-52 sm:h-56"
                                />
                                <div className="font-ticker text-[10px] uppercase text-[#8f2d1f] mt-2">
                                  {wireFeaturePhoto.topicLabel} · {wireFeaturePhoto.source}
                                </div>
                                <h3 className="font-masthead text-xl font-black text-[#1b1611] leading-snug mt-1 group-hover:text-[#8f2d1f]">
                                  {wireFeaturePhoto.title}
                                </h3>
                                <p className="font-body text-sm text-[#3d3326] mt-1.5 line-clamp-2">
                                  {skimMode ? wireFeaturePhoto.tldr : wireFeaturePhoto.summary}
                                </p>
                              </div>
                              <span className="font-condensed text-xs uppercase tracking-wider font-bold text-[#8f2d1f] mt-2 inline-block">
                                Open Brief →
                              </span>
                            </div>
                            <div className="hidden sm:flex items-center justify-center border-l border-[#2b231a]/30 pl-2">
                              <span className="vertical-label-right font-condensed text-[11px] font-bold uppercase text-[#5c4d3b]">
                                FEATURED REPORT
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    </section>
                  )}

                  {/* BOX 3: 4-PANEL QUICK WIRE STRIP */}
                  {fourPanelStrip.length > 0 && (
                    <section className="ink-box mt-5 p-3.5 sm:p-4 bg-[#f5efe1]/80">
                      <div className="flex gap-3">
                        <div className="hidden sm:flex items-center justify-center border-r-2 border-[#2b231a] pr-2.5">
                          <span className="vertical-label font-condensed text-xs font-bold uppercase text-[#1b1611]">
                            QUICK WIRE · 4-PANEL
                          </span>
                        </div>

                        <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                          {fourPanelStrip.map((art) => (
                            <article
                              key={art.id}
                              onClick={() => onSelectArticle(art)}
                              className="group cursor-pointer border-2 border-[#2b231a] bg-[#efe7d6] p-2.5 flex flex-col justify-between hover:-translate-y-0.5 transition-transform shadow-[2px_2px_0_#2b231a]"
                            >
                              <div>
                                <div className="flex items-center justify-between text-[10px] font-ticker uppercase text-[#5c4d3b] mb-1.5">
                                  <span className="font-bold text-[#8f2d1f]">{art.topicLabel}</span>
                                  <span>{formatTimeAgo(art.publishedAt)}</span>
                                </div>
                                <NewsImage
                                  src={art.image}
                                  alt={art.title}
                                  topic={art.topic}
                                  fullColor={fullColorPhotos}
                                  className="w-full h-32"
                                />
                                <h3 className="font-masthead font-bold text-sm leading-snug text-[#1b1611] mt-2 group-hover:text-[#8f2d1f] line-clamp-2">
                                  {art.title}
                                </h3>
                                {skimMode && (
                                  <p className="font-body text-xs text-[#4b4033] mt-1 line-clamp-2">
                                    {art.tldr}
                                  </p>
                                )}
                              </div>
                              <div className="font-stamp text-[10px] text-[#5c4d3b] mt-2 pt-1.5 border-t border-[#2b231a]/20 flex justify-between">
                                <span>{art.source}</span>
                                <span>BRIEF →</span>
                              </div>
                            </article>
                          ))}
                        </div>
                      </div>
                    </section>
                  )}

                  {/* BOX 4: 3-COLUMN LEDGER WITH SPARKLINES, ON THIS DAY & BEAT BRIEFS */}
                  <section className="ink-box mt-5 p-4 sm:p-5 bg-[#efe7d6]/95">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 divide-y md:divide-y-0 md:divide-x divide-[#2b231a]/30">
                      {/* Column 1: Live Markets Ledger with Sparklines */}
                      <div className="md:pr-4">
                        <h3 className="font-condensed text-lg uppercase tracking-wider font-bold text-[#1b1611] border-b border-[#2b231a] pb-1">
                          ◆ WALL ST. &amp; CRYPTO LEDGER
                        </h3>
                        <p className="font-body text-xs italic text-[#4b4033] mt-1.5">
                          5-day price trajectory &amp; live exchange wire.
                        </p>

                        <div className="bg-[#1e1812] text-[#f2ead9] p-3 mt-3 space-y-2">
                          {edition.markets.slice(0, 6).map((q) => {
                            const up = q.changePercent >= 0;
                            return (
                              <div
                                key={q.symbol}
                                className="flex items-center justify-between gap-2 font-ticker text-xs border-b border-[#3a2f24] pb-1.5 last:border-b-0 last:pb-0"
                              >
                                <span className="font-semibold w-16 shrink-0">{q.symbol}</span>
                                <Sparkline
                                  points={q.sparkline}
                                  positive={up}
                                  darkBg
                                  width={54}
                                  height={18}
                                />
                                <div className="text-right shrink-0">
                                  <div>${formatPrice(q.price)}</div>
                                  <div
                                    className={`text-[10px] inline-flex items-center ${
                                      up ? "text-[#7ad68f]" : "text-[#ef7d6f]"
                                    }`}
                                  >
                                    {up ? (
                                      <ArrowUpRight className="w-3 h-3" />
                                    ) : (
                                      <ArrowDownRight className="w-3 h-3" />
                                    )}
                                    {Math.abs(q.changePercent).toFixed(2)}%
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab("markets")}
                          className="mt-2.5 font-condensed text-xs uppercase tracking-wider font-bold text-[#8f2d1f] hover:underline cursor-pointer"
                        >
                          Open Full Market Charts →
                        </button>
                      </div>

                      {/* Column 2: On This Day in History */}
                      <div className="pt-4 md:pt-0 md:px-4">
                        <h3 className="font-condensed text-lg uppercase tracking-wider font-bold text-[#1b1611] border-b border-[#2b231a] pb-1">
                          ◆ ON THIS DAY IN HISTORY
                        </h3>
                        <div className="space-y-2.5 mt-3">
                          {edition.history.length > 0 ? (
                            edition.history.map((ev, idx) => (
                              <div key={idx} className="font-body text-sm leading-snug text-[#241d15]">
                                <span className="font-masthead font-black text-[#8f2d1f] mr-1.5">
                                  {ev.year}:
                                </span>
                                <span>{ev.text}</span>
                              </div>
                            ))
                          ) : (
                            <p className="font-body text-sm text-[#4b4033]">
                              Historical wire archives are resting for today&apos;s edition.
                            </p>
                          )}
                        </div>
                        <div className="font-condensed text-xl uppercase font-bold tracking-tight text-[#1b1611] mt-4 pt-2 border-t border-[#2b231a]/30 text-center">
                          ALMANAC <span className="font-masthead italic font-normal">of</span> RECORD
                        </div>
                      </div>

                      {/* Column 3: Quick Read Highlights */}
                      <div className="pt-4 md:pt-0 md:pl-4">
                        <h3 className="font-condensed text-lg uppercase tracking-wider font-bold text-[#1b1611] border-b border-[#2b231a] pb-1">
                          ◆ WIRE BRIEFS IN PRINT
                        </h3>
                        <div className="space-y-3 mt-3">
                          {briefHighlights.map((art) => (
                            <div
                              key={art.id}
                              onClick={() => onSelectArticle(art)}
                              className="group cursor-pointer border-b border-[#2b231a]/20 pb-2 last:border-b-0"
                            >
                              <div className="font-ticker text-[10px] uppercase text-[#8f2d1f]">
                                {art.topicLabel} · {art.source}
                              </div>
                              <h4 className="font-body font-bold text-sm text-[#1b1611] group-hover:text-[#8f2d1f] leading-snug mt-0.5">
                                {art.title}
                              </h4>
                              {skimMode && (
                                <p className="font-body text-xs text-[#4b4033] mt-0.5 line-clamp-1">
                                  → {art.tldr}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* BOX 5: "TODAY IN PICTURES" 5-PHOTO GALLERY */}
                  {pictureGallery.length > 0 && (
                    <section className="ink-box mt-5 p-4 sm:p-5 bg-[#f5efe1]/80">
                      <div className="border-b-2 border-[#2b231a] pb-2 mb-4 flex flex-wrap items-baseline justify-between gap-2">
                        <h2 className="font-condensed text-3xl sm:text-4xl font-bold uppercase tracking-tight text-[#1b1611]">
                          TODAY IN <span className="font-masthead italic font-black text-[#8f2d1f]">Pictures</span>
                        </h2>
                        <span className="font-stamp text-xs text-[#5c4d3b] uppercase">
                          CLICK ANY PLATE FOR 15-SEC SUMMARY
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
                        {pictureGallery.map((art) => (
                          <div
                            key={art.id}
                            onClick={() => onSelectArticle(art)}
                            className="group cursor-pointer flex flex-col"
                          >
                            <NewsImage
                              src={art.image}
                              alt={art.title}
                              topic={art.topic}
                              fullColor={fullColorPhotos}
                              className="w-full h-36 sm:h-40"
                            />
                            <div className="font-stamp text-[10px] text-[#8f2d1f] uppercase mt-1.5 text-center">
                              {art.topicLabel} · {art.source}
                            </div>
                            <h3 className="font-body font-bold text-xs sm:text-sm text-center text-[#1b1611] leading-snug mt-0.5 line-clamp-3 group-hover:text-[#8f2d1f]">
                              {art.title}
                            </h3>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* BOX 6: SCANNABLE EDITION DIRECTORY */}
                  <section className="mt-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-y-2 border-[#2b231a] py-2 mb-4">
                      <h2 className="font-condensed text-2xl font-bold uppercase tracking-wider text-[#1b1611] flex items-center gap-2">
                        <Newspaper className="w-5 h-5 text-[#8f2d1f]" />
                        {topicFilter === "all"
                          ? "All Stories In Your Edition"
                          : `${TOPIC_MAP[topicFilter]?.label} Section`}
                        {activeEntity ? ` · "${activeEntity}"` : ""}
                      </h2>
                      <span className="font-ticker text-xs text-[#5c4d3b]">
                        {filteredArticles.length} DISPATCHES · {skimMode ? "SKIM MODE" : "PROSE MODE"}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {filteredArticles.slice(0, 18).map((art) => (
                        <article
                          key={art.id}
                          onClick={() => onSelectArticle(art)}
                          className="group cursor-pointer border border-[#2b231a]/45 bg-[#f7f1e3]/85 p-3.5 flex flex-col justify-between hover:border-[#1b1611] hover:shadow-[4px_4px_0_#2b231a] transition-all"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 text-[10px] font-ticker uppercase text-[#5c4d3b] mb-2">
                              <div className="flex items-center gap-1.5">
                                <span className={`px-1.5 py-0.5 font-condensed tracking-wider ${SIGNAL_BADGE[art.signal]}`}>
                                  {art.signal}
                                </span>
                                <span className="font-bold text-[#8f2d1f]">{art.topicLabel}</span>
                              </div>
                              <span>
                                {art.source} · {formatTimeAgo(art.publishedAt)}
                              </span>
                            </div>

                            {art.image && (
                              <NewsImage
                                src={art.image}
                                alt={art.title}
                                topic={art.topic}
                                fullColor={fullColorPhotos}
                                className="w-full h-36 mb-2.5"
                              />
                            )}

                            <h3 className="font-masthead font-bold text-lg text-[#1b1611] leading-snug group-hover:text-[#8f2d1f]">
                              {art.title}
                            </h3>

                            {renderCardSummary(art)}

                            {art.metrics.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-2">
                                {art.metrics.slice(0, 2).map((m) => (
                                  <span
                                    key={m}
                                    className="font-ticker text-[10px] font-bold px-1.5 py-0.5 bg-[#e5d8bd] text-[#1b1611]"
                                  >
                                    {m}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="mt-3 pt-2 border-t border-[#2b231a]/20 flex items-center justify-between text-xs">
                            <span className="font-condensed uppercase tracking-wider font-bold text-[#8f2d1f]">
                              {art.readTimeMin}m Brief →
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleSave(art);
                              }}
                              className="font-stamp text-[11px] text-[#4b4033] hover:text-[#1b1611] flex items-center gap-1 cursor-pointer"
                            >
                              <Bookmark
                                className="w-3.5 h-3.5"
                                fill={savedIds.has(art.id) ? "currentColor" : "none"}
                              />
                              {savedIds.has(art.id) ? "Saved" : "Save"}
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  </section>

                  {/* BOX 7: GITHUB FAMOUS & RISING REPOS + NEW APPS */}
                  <NerdRadarSection
                    repos={edition.githubRepos ?? []}
                    apps={edition.newApps ?? []}
                  />
                </>
              )}
            </>
          )}

          {/* ================= TAB: GITHUB RADAR & NEW APPS ================= */}
          {activeTab === "github" && (
            <div className="mt-5 space-y-5">
              <NerdRadarSection
                repos={edition.githubRepos ?? []}
                apps={edition.newApps ?? []}
                expanded
              />
              {edition.viralPulse && edition.viralPulse.length > 0 && (
                <ViralPulseStrip posts={edition.viralPulse} />
              )}
            </div>
          )}

          {/* ================= TAB 2: ALL BEATS BY SECTION ================= */}
          {activeTab === "sections" && (
            <section className="mt-5 space-y-8">
              {(topicFilter === "all" ? edition.selectedTopics : [topicFilter]).map((topicId) => {
                const meta = TOPIC_MAP[topicId];
                const group = filteredArticles.filter((a) => a.topic === topicId);
                if (group.length === 0) return null;
                return (
                  <div key={topicId} className="ink-box p-4 sm:p-5 bg-[#f4ecda]/80">
                    <div className="flex flex-wrap items-baseline justify-between border-b-2 border-[#2b231a] pb-2 mb-4 gap-2">
                      <div>
                        <span className="font-ticker text-xs uppercase text-[#8f2d1f]">
                          {meta.stampCode} · {meta.deskName}
                        </span>
                        <h2 className="font-masthead text-3xl font-black text-[#1b1611]">
                          {meta.label}
                        </h2>
                      </div>
                      <span className="font-stamp text-xs text-[#5c4d3b]">
                        {group.length} LIVE DISPATCHES
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {group.map((art) => (
                        <article
                          key={art.id}
                          onClick={() => onSelectArticle(art)}
                          className="group cursor-pointer border border-[#2b231a]/40 bg-[#efe7d6] p-3 flex flex-col justify-between hover:border-[#1b1611]"
                        >
                          <div>
                            <NewsImage
                              src={art.image}
                              alt={art.title}
                              topic={art.topic}
                              fullColor={fullColorPhotos}
                              className="w-full h-36 mb-2.5"
                            />
                            <div className="flex items-center justify-between text-[10px] font-ticker text-[#5c4d3b] uppercase">
                              <span>
                                {art.source} · {formatTimeAgo(art.publishedAt)}
                              </span>
                              <span className={`px-1.5 py-0.5 font-condensed ${SIGNAL_BADGE[art.signal]}`}>
                                {art.signal}
                              </span>
                            </div>
                            <h3 className="font-masthead font-bold text-base text-[#1b1611] leading-snug mt-1.5 group-hover:text-[#8f2d1f]">
                              {art.title}
                            </h3>
                            {renderCardSummary(art)}
                          </div>
                          <span className="font-condensed text-xs uppercase font-bold text-[#8f2d1f] mt-2 inline-block">
                            Open Brief →
                          </span>
                        </article>
                      ))}
                    </div>
                  </div>
                );
              })}
            </section>
          )}

          {/* ================= TAB 3: MARKETS & EXCHANGE WITH SPARKLINES ================= */}
          {activeTab === "markets" && (
            <section className="mt-5 space-y-6">
              <div className="ink-box p-4 sm:p-6 bg-[#f5efe1]/85">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#2b231a] pb-3">
                  <div>
                    <span className="font-stamp text-xs text-[#8f2d1f] uppercase">
                      REAL-TIME FINANCIAL TICKER &amp; 5-DAY CHARTS
                    </span>
                    <h2 className="font-masthead text-3xl sm:text-4xl font-black text-[#1b1611]">
                      Wall Street, Indices &amp; Digital Assets
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={onRefreshLive}
                    className="px-3.5 py-1.5 bg-[#1e1812] text-[#f2ead9] font-condensed text-xs uppercase tracking-wider cursor-pointer flex items-center gap-1.5"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
                    Update Quotes
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mt-5">
                  {edition.markets.map((q) => {
                    const up = q.changePercent >= 0;
                    return (
                      <div
                        key={q.symbol}
                        className="border-2 border-[#2b231a] bg-[#efe7d6] p-3.5 shadow-[3px_3px_0_#2b231a] flex flex-col justify-between"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-[10px] font-ticker uppercase text-[#5c4d3b]">
                              {q.kind} · {q.currency}
                            </div>
                            <div className="font-condensed text-2xl font-bold text-[#1b1611] leading-tight mt-0.5">
                              {q.symbol}
                            </div>
                            <div className="font-body text-xs text-[#4b4033]">{q.name}</div>
                          </div>
                          <Sparkline
                            points={q.sparkline}
                            positive={up}
                            width={82}
                            height={32}
                          />
                        </div>

                        <div className="mt-3 pt-2 border-t border-[#2b231a]/20 flex items-baseline justify-between">
                          <span className="font-ticker text-lg font-bold text-[#1b1611]">
                            ${formatPrice(q.price)}
                          </span>
                          <span
                            className={`font-ticker text-xs font-bold px-1.5 py-0.5 border ${
                              up
                                ? "bg-[#dfeadf] text-[#1f592c] border-[#1f592c]/40"
                                : "bg-[#f2dedb] text-[#8f2d1f] border-[#8f2d1f]/40"
                            }`}
                          >
                            {up ? "+" : ""}
                            {q.changePercent.toFixed(2)}%
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="ink-box p-4 sm:p-5 bg-[#efe7d6]">
                <h3 className="font-condensed text-2xl font-bold uppercase text-[#1b1611] border-b border-[#2b231a] pb-2 mb-4">
                  Market-Moving Headlines
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {edition.articles
                    .filter((a) => a.topic === "financial" || a.topic === "stocks" || a.signal === "MARKET MOVER")
                    .concat(edition.articles.slice(0, 6))
                    .slice(0, 6)
                    .map((art) => (
                      <div
                        key={art.id}
                        onClick={() => onSelectArticle(art)}
                        className="group cursor-pointer border border-[#2b231a]/40 p-3 bg-[#f7f1e3] hover:border-[#1b1611]"
                      >
                        <div className="font-ticker text-[10px] text-[#8f2d1f] uppercase">
                          {art.topicLabel} · {art.source} · {formatTimeAgo(art.publishedAt)}
                        </div>
                        <h4 className="font-masthead font-bold text-lg text-[#1b1611] mt-1 group-hover:text-[#8f2d1f]">
                          {art.title}
                        </h4>
                        <p className="font-body text-sm text-[#42372b] line-clamp-2 mt-1">
                          {art.tldr}
                        </p>
                      </div>
                    ))}
                </div>
              </div>
            </section>
          )}

          {/* ================= TAB 4: SAVED CLIPPINGS ================= */}
          {activeTab === "saved" && (
            <section className="mt-5 ink-box p-5 sm:p-6 bg-[#f5efe1]/85">
              <div className="border-b-2 border-[#2b231a] pb-3 mb-4 flex items-center justify-between">
                <div>
                  <span className="font-stamp text-xs text-[#8f2d1f] uppercase">
                    PERSONAL SCRAPBOOK
                  </span>
                  <h2 className="font-masthead text-3xl font-black text-[#1b1611]">
                    Saved Newspaper Clippings ({savedArticles.length})
                  </h2>
                </div>
              </div>

              {savedArticles.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="font-body text-lg text-[#4b4033]">
                    You haven&apos;t clipped any stories yet. Click &ldquo;Save&rdquo; or &ldquo;Clip&rdquo; on any dispatch to keep it in your scrapbook!
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab("front")}
                    className="mt-4 px-5 py-2 bg-[#1e1812] text-[#f2ead9] font-condensed text-xs uppercase tracking-wider cursor-pointer"
                  >
                    Return to Front Page
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {savedArticles.map((art) => (
                    <article
                      key={art.id}
                      onClick={() => onSelectArticle(art)}
                      className="group cursor-pointer border-2 border-[#2b231a] bg-[#efe7d6] p-3.5 flex flex-col justify-between"
                    >
                      <div>
                        <NewsImage
                          src={art.image}
                          alt={art.title}
                          topic={art.topic}
                          fullColor={fullColorPhotos}
                          className="w-full h-36 mb-2.5"
                        />
                        <div className="font-ticker text-[10px] uppercase text-[#8f2d1f]">
                          {art.topicLabel} · {art.source}
                        </div>
                        <h3 className="font-masthead font-bold text-lg text-[#1b1611] mt-1 group-hover:text-[#8f2d1f]">
                          {art.title}
                        </h3>
                        {art.tldr && (
                          <p className="font-body text-xs text-[#4b4033] mt-1 line-clamp-2">
                            {art.tldr}
                          </p>
                        )}
                      </div>
                      <div className="mt-3 pt-2 border-t border-[#2b231a]/25 flex justify-between items-center">
                        <span className="font-condensed text-xs uppercase font-bold text-[#8f2d1f]">
                          Read →
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleSave(art);
                          }}
                          className="font-stamp text-xs text-[#5c4d3b] hover:text-[#8f2d1f] cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ================= BOTTOM BROADSHEET STRIP ================= */}
          <section className="ink-box mt-6 p-4 sm:p-5 bg-[#ebe1cb]/85">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#2b231a]/30 pb-4 lg:pb-0 lg:pr-4">
                <div className="bg-[#1e1812] text-[#f2ead9] px-3 py-1.5 font-condensed text-sm uppercase tracking-wider inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#d6b376]" /> Daily Press Trivia
                </div>
                <p className="font-body font-semibold text-sm text-[#1b1611] mt-2.5 leading-snug">
                  {trivia.q}
                </p>
                <div className="space-y-1.5 mt-2.5">
                  {trivia.options.map((opt, idx) => {
                    const chosen = triviaChoice === idx;
                    const correct = idx === trivia.answer;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setTriviaChoice(idx)}
                        className={`w-full text-left px-2.5 py-1.5 text-xs font-body border cursor-pointer transition-colors ${
                          triviaChoice === null
                            ? "bg-[#f7f1e3] border-[#2b231a]/45 hover:bg-[#e1d4b7]"
                            : correct
                              ? "bg-[#d6e8d7] border-[#245c2d] font-bold text-[#143d1b]"
                              : chosen
                                ? "bg-[#f2d6d2] border-[#8f2d1f] text-[#6d1e13]"
                                : "bg-[#f7f1e3]/60 border-[#2b231a]/25 text-[#5c4d3b]"
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {triviaChoice !== null && (
                  <p className="font-stamp text-[11px] text-[#4b4033] mt-2">{trivia.fact}</p>
                )}
              </div>

              <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#2b231a]/30 pb-4 lg:pb-0 lg:px-4">
                <h3 className="font-condensed text-xl uppercase font-bold tracking-wide text-[#1b1611]">
                  ✦ LIVE EDITION COLOPHON
                </h3>
                <p className="font-body text-xs sm:text-sm text-[#3d3326] mt-2 leading-relaxed">
                  <strong>HeroNews</strong> distills live RSS &amp; open dispatches from The
                  Guardian, BBC, CNBC, GameSpot, Rock Paper Shotgun, MIT AI, CoinDesk,
                  Spaceflight News, Yahoo Finance, CoinGecko, Open-Meteo &amp; Wikipedia.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="no-print px-3 py-1.5 bg-[#1e1812] hover:bg-[#8f2d1f] text-[#f2ead9] font-condensed text-xs uppercase tracking-wider cursor-pointer"
                  >
                    Print / Save PDF
                  </button>
                  <button
                    type="button"
                    onClick={onReprint}
                    className="no-print px-3 py-1.5 border border-[#1b1611] bg-[#f7f1e3] hover:bg-[#e1d4b7] text-[#1b1611] font-condensed text-xs uppercase tracking-wider cursor-pointer"
                  >
                    Select New Topics
                  </button>
                </div>
              </div>

              <div className="lg:col-span-4 no-print">
                <div className="font-condensed text-sm uppercase tracking-wider font-bold text-[#1b1611] mb-1.5">
                  MORNING EDITION DISPATCH LOG
                </div>
                <form onSubmit={handleSubscribe} className="space-y-2">
                  <input
                    type="email"
                    value={subscriberEmail}
                    onChange={(e) => setSubscriberEmail(e.target.value)}
                    placeholder="Reader Email (for bookmark sync)"
                    className="w-full px-3 py-1.5 bg-[#8a7962] text-[#f7f1e3] placeholder:text-[#e6dac0]/80 font-body text-sm border border-[#1b1611] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="w-full py-2 bg-[#1e1812] hover:bg-[#8f2d1f] text-[#f2ead9] font-condensed text-sm uppercase tracking-[0.2em] font-bold cursor-pointer transition-colors"
                  >
                    ★ LOG SUBSCRIPTION ★
                  </button>
                </form>
                {subscribedMsg && (
                  <p className="font-stamp text-xs text-[#245c2d] mt-2">
                    ✓ Registered in today&apos;s HeroNews press ledger!
                  </p>
                )}
              </div>
            </div>
          </section>

          <footer className="mt-4 pt-3 border-t border-[#2b231a]/40 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-body text-[#4b4033]">
            <div>
              © {new Date().getFullYear()} <strong>HeroNews</strong> Broadsheet ·{" "}
              <button
                type="button"
                onClick={() => setActiveTab("front")}
                className="underline cursor-pointer hover:text-[#1b1611]"
              >
                FRONT
              </button>
              {" · "}
              <button
                type="button"
                onClick={() => setActiveTab("sections")}
                className="underline cursor-pointer hover:text-[#1b1611]"
              >
                BEATS
              </button>
              {" · "}
              <button
                type="button"
                onClick={() => setActiveTab("markets")}
                className="underline cursor-pointer hover:text-[#1b1611]"
              >
                MARKETS
              </button>
              {" · "}
              <button
                type="button"
                onClick={onReprint}
                className="underline cursor-pointer hover:text-[#1b1611]"
              >
                REPRINT
              </button>
            </div>
            <div className="font-stamp text-[11px]">
              LAST PRESSED: {new Date(edition.generatedAt).toLocaleTimeString()}
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}
