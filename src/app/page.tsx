"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ArticleModal } from "@/components/ArticleModal";
import { NewspaperView, PaperTheme } from "@/components/NewspaperView";
import { NewsstandSelector } from "@/components/NewsstandSelector";
import { PrintingPressAnimation } from "@/components/PrintingPressAnimation";
import { TOPIC_MAP } from "@/lib/topics";
import { EditionData, NewsArticle, TopicId } from "@/types/news";

type AppPhase = "newsstand" | "printing" | "newspaper";

const SAVED_STORAGE_KEY = "heronews_saved_clippings_v1";

export default function HomePage() {
  const [phase, setPhase] = useState<AppPhase>("newsstand");
  const [selectedTopics, setSelectedTopics] = useState<TopicId[]>([
    "tech",
    "ai",
    "games",
    "stocks",
    "viral",
  ]);
  const [selectedCity, setSelectedCity] = useState<string>("new-york");
  const [fullColorPhotos, setFullColorPhotos] = useState<boolean>(false);
  const [largeText, setLargeText] = useState<boolean>(false);
  const [skimMode, setSkimMode] = useState<boolean>(true);
  const [paperTheme, setPaperTheme] = useState<PaperTheme>("warm");
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [autoSync, setAutoSync] = useState<boolean>(false);

  const [edition, setEdition] = useState<EditionData | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [activeArticle, setActiveArticle] = useState<NewsArticle | null>(null);
  const [savedArticles, setSavedArticles] = useState<NewsArticle[]>([]);
  const [initialTab, setInitialTab] = useState<"front" | "sections" | "markets" | "saved">("front");

  const fetchEdition = useCallback(async (topics: TopicId[], city: string) => {
    const query = encodeURIComponent(topics.join(","));
    const res = await fetch(`/api/news?topics=${query}&city=${encodeURIComponent(city)}`);
    if (!res.ok) {
      throw new Error(`Press wire returned ${res.status}`);
    }
    return (await res.json()) as EditionData;
  }, []);

  // Load saved clippings & optional shared edition URL params on mount
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const raw = localStorage.getItem(SAVED_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as NewsArticle[];
          if (Array.isArray(parsed)) setSavedArticles(parsed);
        }
      } catch {
        // Ignore storage errors
      }

      const params = new URLSearchParams(window.location.search);
      const urlTopics = params.get("topics");
      const urlCity = params.get("city");
      if (urlCity) setSelectedCity(urlCity);
      if (urlTopics) {
        const valid = urlTopics
          .split(",")
          .map((s) => s.trim().toLowerCase() as TopicId)
          .filter((id): id is TopicId => Boolean(TOPIC_MAP[id]));
        if (valid.length > 0) {
          setSelectedTopics(valid);
          setPhase("printing");
          fetchEdition(valid, urlCity ?? "new-york")
            .then((data) => {
              if (active) setEdition(data);
            })
            .catch(() => {
              if (active) setPhase("newsstand");
            });
        }
      }
    });
    return () => {
      active = false;
    };
  }, [fetchEdition]);

  // Optional 5-minute auto-sync when reading the paper
  useEffect(() => {
    if (!autoSync || phase !== "newspaper") return;
    const id = setInterval(() => {
      fetchEdition(selectedTopics, selectedCity)
        .then((data) => setEdition(data))
        .catch(() => {});
    }, 300000);
    return () => clearInterval(id);
  }, [autoSync, phase, selectedTopics, selectedCity, fetchEdition]);

  const persistSaved = (next: NewsArticle[]) => {
    setSavedArticles(next);
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  };

  const handleToggleSave = (article: NewsArticle) => {
    const exists = savedArticles.some((a) => a.id === article.id);
    if (exists) {
      persistSaved(savedArticles.filter((a) => a.id !== article.id));
    } else {
      persistSaved([article, ...savedArticles]);
    }
  };

  const handleToggleTopic = (id: TopicId) => {
    setSelectedTopics((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleStartPrint = async () => {
    if (selectedTopics.length === 0) return;
    setFetchError(null);
    setEdition(null);
    setInitialTab("front");
    setPhase("printing");

    const nextUrl = `?topics=${encodeURIComponent(selectedTopics.join(","))}&city=${encodeURIComponent(selectedCity)}`;
    window.history.replaceState(null, "", nextUrl);

    try {
      const data = await fetchEdition(selectedTopics, selectedCity);
      setEdition(data);
    } catch (err) {
      setFetchError(err instanceof Error ? err.message : "Failed to pull live news wire");
      setPhase("newsstand");
    }
  };

  const handleReprint = () => {
    window.history.replaceState(null, "", window.location.pathname);
    setPhase("newsstand");
  };

  const handleRefreshLive = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      const data = await fetchEdition(selectedTopics, selectedCity);
      setEdition(data);
    } catch {
      // Keep existing edition
    } finally {
      setRefreshing(false);
    }
  };

  const handleChangeCity = async (cityId: string) => {
    setSelectedCity(cityId);
    if (phase === "newspaper" && edition) {
      try {
        const res = await fetch(`/api/ticker?city=${encodeURIComponent(cityId)}`);
        if (res.ok) {
          const data = (await res.json()) as {
            weather: EditionData["weather"];
            markets: EditionData["markets"];
          };
          setEdition((prev) =>
            prev
              ? {
                  ...prev,
                  weather: data.weather,
                  markets: data.markets.length > 0 ? data.markets : prev.markets,
                }
              : prev
          );
        }
      } catch {
        // Ignore weather error
      }
    }
  };

  const handleOpenSavedFromNewsstand = () => {
    setInitialTab("saved");
    setEdition({
      articles: savedArticles,
      viralPulse: [],
      githubRepos: [],
      newApps: [],
      insights: {
        executiveBullets: [],
        trendingEntities: [],
        beatBreakdown: [],
        sentimentSplit: { bullishPct: 0, cautiousPct: 0, neutralPct: 100 },
        totalReadMinutes: savedArticles.reduce((acc, a) => acc + (a.readTimeMin || 2), 0),
        skimReadMinutes: 1,
      },
      markets: [],
      weather: {
        city: "Archive",
        temperatureC: 20,
        temperatureF: 68,
        condition: "Saved Clippings",
        windKmh: 0,
        code: 0,
      },
      history: [],
      selectedTopics: ["tech"],
      generatedAt: new Date().toISOString(),
      editionNumber: "SCRAPBOOK ARCHIVE",
    });
    setPhase("newspaper");
  };

  return (
    <>
      {fetchError && phase === "newsstand" && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-[#8f2d1f] text-[#f5efe1] px-5 py-2.5 border-2 border-[#1b1611] shadow-lg font-condensed text-sm tracking-wider uppercase">
          Press Wire Error: {fetchError} — Please try again.
        </div>
      )}

      {phase === "newsstand" && (
        <NewsstandSelector
          selectedTopics={selectedTopics}
          onToggleTopic={handleToggleTopic}
          onSelectPreset={setSelectedTopics}
          onPrint={handleStartPrint}
          selectedCity={selectedCity}
          onChangeCity={handleChangeCity}
          fullColorPhotos={fullColorPhotos}
          onTogglePhotoMode={() => setFullColorPhotos((v) => !v)}
          soundEnabled={soundEnabled}
          onToggleSound={() => setSoundEnabled((v) => !v)}
          skimMode={skimMode}
          onToggleSkimMode={() => setSkimMode((v) => !v)}
          savedCount={savedArticles.length}
          onOpenSavedShortcut={handleOpenSavedFromNewsstand}
        />
      )}

      {phase === "printing" && (
        <PrintingPressAnimation
          selectedTopics={selectedTopics}
          edition={edition}
          soundEnabled={soundEnabled}
          onComplete={() => {
            setPhase("newspaper");
            if (edition && edition.markets.length === 0) {
              fetch(`/api/ticker?city=${encodeURIComponent(selectedCity)}`)
                .then((r) => (r.ok ? r.json() : null))
                .then((data) => {
                  if (data?.markets?.length) {
                    setEdition((prev) =>
                      prev
                        ? { ...prev, markets: data.markets, weather: data.weather ?? prev.weather }
                        : prev
                    );
                  }
                })
                .catch(() => {});
            }
          }}
        />
      )}

      {phase === "newspaper" && edition && (
        <NewspaperView
          edition={edition}
          onSelectArticle={setActiveArticle}
          onReprint={handleReprint}
          onRefreshLive={handleRefreshLive}
          refreshing={refreshing}
          selectedCity={selectedCity}
          onChangeCity={handleChangeCity}
          fullColorPhotos={fullColorPhotos}
          onTogglePhotoMode={() => setFullColorPhotos((v) => !v)}
          largeText={largeText}
          onToggleLargeText={() => setLargeText((v) => !v)}
          skimMode={skimMode}
          onToggleSkimMode={() => setSkimMode((v) => !v)}
          paperTheme={paperTheme}
          onChangePaperTheme={setPaperTheme}
          autoSync={autoSync}
          onToggleAutoSync={() => setAutoSync((v) => !v)}
          savedArticles={savedArticles}
          onToggleSave={handleToggleSave}
          initialTab={initialTab}
        />
      )}

      {activeArticle && (
        <ArticleModal
          key={activeArticle.id}
          article={activeArticle}
          onClose={() => setActiveArticle(null)}
          isSaved={savedArticles.some((a) => a.id === activeArticle.id)}
          onToggleSave={handleToggleSave}
          fullColorPhotos={fullColorPhotos}
          largeText={largeText}
        />
      )}
    </>
  );
}
