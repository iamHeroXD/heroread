import { NextRequest, NextResponse } from "next/server";
import { analyzeEdition } from "@/lib/analyzer";
import { fetchLiveMarkets, fetchLiveWeather, fetchOnThisDay } from "@/lib/extras-fetcher";
import { fetchGitHubRadar, fetchNewAppsAndTools } from "@/lib/nerd-fetcher";
import { fetchNewsForTopics, fetchViralPulse } from "@/lib/news-fetcher";
import { TOPIC_MAP } from "@/lib/topics";
import { EditionData, TopicId } from "@/types/news";

export const dynamic = "force-dynamic";

function computeEditionNumber(): string {
  const now = new Date();
  const startOfYear = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
  const dayOfYear = Math.floor((now.getTime() - startOfYear.getTime()) / 86400000) + 1;
  return `VOL. I · NO. ${String(dayOfYear).padStart(3, "0")}`;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawTopics = searchParams.get("topics") ?? "tech,ai,viral,stocks,games";
  const city = searchParams.get("city") ?? "new-york";

  const selectedTopics = rawTopics
    .split(",")
    .map((s) => s.trim().toLowerCase() as TopicId)
    .filter((id): id is TopicId => Boolean(TOPIC_MAP[id]));

  const finalTopics: TopicId[] =
    selectedTopics.length > 0 ? selectedTopics : ["tech", "ai", "viral", "stocks", "games"];

  const [articles, viralPulse, githubRepos, newApps, markets, weather, history] =
    await Promise.all([
      fetchNewsForTopics(finalTopics),
      fetchViralPulse(),
      fetchGitHubRadar(),
      fetchNewAppsAndTools(),
      fetchLiveMarkets(),
      fetchLiveWeather(city),
      fetchOnThisDay(),
    ]);

  const insights = analyzeEdition(articles, finalTopics);

  const payload: EditionData = {
    articles,
    viralPulse,
    githubRepos,
    newApps,
    insights,
    markets,
    weather,
    history,
    selectedTopics: finalTopics,
    generatedAt: new Date().toISOString(),
    editionNumber: computeEditionNumber(),
  };

  return NextResponse.json(payload, {
    headers: {
      "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300",
    },
  });
}
