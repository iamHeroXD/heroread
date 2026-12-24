import { TOPIC_MAP } from "@/lib/topics";
import {
  ArticleSentiment,
  ArticleSignal,
  BeatStat,
  EditionInsights,
  ExecutiveBullet,
  NewsArticle,
  TopicId,
  TrendingEntity,
} from "@/types/news";

const STOP_WORDS = new Set([
  "The", "This", "That", "With", "From", "Into", "Over", "Under", "About", "After",
  "Before", "Between", "Against", "During", "Without", "Could", "Would", "Should",
  "There", "Their", "These", "Those", "Where", "Which", "While", "What", "When",
  "Why", "How", "Says", "Said", "New", "More", "Most", "Some", "Many", "First",
  "Last", "Year", "Years", "Week", "Month", "Today", "Live", "News", "Report",
  "Reports", "Update", "Updates", "Here", "Just", "Make", "Makes", "Made", "Will",
  "Been", "Have", "Has", "Being", "Also", "Than", "Then", "Only", "Very", "Even",
  "Still", "Back", "Down", "Full", "Best", "Top", "Big", "High", "Watch", "Read",
  "Guardian", "BBC", "CNBC", "GameSpot", "CoinDesk", "Monday", "Tuesday", "Wednesday",
  "Thursday", "Friday", "Saturday", "Sunday", "January", "February", "March", "April",
  "May", "June", "July", "August", "September", "October", "November", "December",
]);

const BULLISH_TERMS = [
  "surge", "soar", "rally", "record", "breakthrough", "launch", "wins", "win",
  "growth", "profit", "beat", "beats", "boost", "gain", "gains", "upgrade",
  "approve", "approved", "milestone", "expand", "expands", "rise", "rises", "high",
];

const CAUTIOUS_TERMS = [
  "drop", "drops", "fall", "falls", "plunge", "crash", "warning", "warn", "warns",
  "risk", "cut", "cuts", "layoff", "layoffs", "ban", "probe", "lawsuit", "breach",
  "hack", "flaw", "loss", "losses", "decline", "delay", "delayed", "slump", "crisis",
  "concern", "concerns", "feared", "downgrade", "fine", "fined", "threat",
];

function splitSentences(text: string): string[] {
  return text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"'])/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 24);
}

function classifySignal(title: string, summary: string, publishedAt: string): ArticleSignal {
  const combined = `${title} ${summary}`.toLowerCase();
  const ageMins = (Date.now() - new Date(publishedAt).getTime()) / 60000;

  if (/\b(breaking|urgent|alert|just in|live)\b/.test(combined) || ageMins <= 45) {
    return "BREAKING";
  }
  if (/(\$|%|billion|million|stock|shares|fed|rate|earnings|rally|market|ipo|etf|btc|bitcoin)/.test(combined)) {
    return "MARKET MOVER";
  }
  if (/\b(launch|launches|release|releases|unveil|unveils|announce|announces|debut|reveal|reveals|trailer|update)\b/.test(combined)) {
    return "LAUNCH";
  }
  if (/\b(study|research|scientists|mit|paper|discover|discovery|mission|nasa|orbit|quantum)\b/.test(combined)) {
    return "RESEARCH";
  }
  if (/\b(why|how|analysis|opinion|review|inside|explained|guide)\b/.test(combined)) {
    return "ANALYSIS";
  }
  return "DISPATCH";
}

function classifySentiment(title: string, summary: string): ArticleSentiment {
  const words = `${title} ${summary}`.toLowerCase().split(/[^a-z]+/);
  let score = 0;
  for (const w of words) {
    if (BULLISH_TERMS.includes(w)) score++;
    if (CAUTIOUS_TERMS.includes(w)) score--;
  }
  if (score >= 1) return "bullish";
  if (score <= -1) return "cautious";
  return "neutral";
}

function extractMetrics(title: string, summary: string): string[] {
  const text = `${title} ${summary}`;
  const matches = text.match(
    /(?:\$\d+(?:\.\d+)?(?:\s?(?:billion|million|trillion|bn|mn|k|B|M))?|\b\d+(?:\.\d+)?%|\b\d+(?:\.\d+)?\s?(?:nm|GB|TB|fps|km\/h|GHz)\b)/gi
  );
  if (!matches) return [];
  const unique = Array.from(new Set(matches.map((m) => m.trim())));
  return unique.slice(0, 3);
}

function extractEntities(title: string, summary: string): string[] {
  const text = `${title}. ${summary}`;
  const rawMatches = text.match(/\b(?:[A-Z][a-zA-Z0-9]{2,}(?:\s+[A-Z][a-zA-Z0-9]{2,})?|[A-Z]{2,5})\b/g) ?? [];
  const counts = new Map<string, number>();

  for (const raw of rawMatches) {
    const clean = raw.trim();
    const firstWord = clean.split(/\s+/)[0];
    if (STOP_WORDS.has(clean) || STOP_WORDS.has(firstWord)) continue;
    if (/^\d+$/.test(clean) || clean.length > 26) continue;
    counts.set(clean, (counts.get(clean) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([term]) => term)
    .slice(0, 4);
}

function buildTldr(title: string, summary: string): string {
  const sentences = splitSentences(summary);
  const candidate = sentences[0] ?? summary;
  const clean = candidate.replace(/…$/, "").trim();
  if (!clean || clean.toLowerCase() === title.toLowerCase()) {
    return `${title.slice(0, 118)}${title.length > 118 ? "…" : ""}`;
  }
  if (clean.length <= 135) return clean;
  const cut = clean.slice(0, 132);
  const space = cut.lastIndexOf(" ");
  return (space > 70 ? cut.slice(0, space) : cut) + "…";
}

function buildBullets(summary: string, tldr: string): string[] {
  const sentences = splitSentences(summary);
  const bullets: string[] = [];
  for (const s of sentences) {
    if (s.slice(0, 30) === tldr.slice(0, 30) && bullets.length === 0) {
      bullets.push(s);
    } else if (!bullets.some((b) => b.slice(0, 30) === s.slice(0, 30))) {
      bullets.push(s);
    }
    if (bullets.length >= 3) break;
  }
  if (bullets.length === 0 && summary) bullets.push(summary);
  return bullets;
}

function buildWhyItMatters(
  signal: ArticleSignal,
  topic: TopicId,
  metrics: string[],
  entities: string[]
): string {
  const ent = entities[0] ? `involving ${entities[0]}` : "";
  const stat = metrics[0] ? ` (${metrics[0]})` : "";
  if (signal === "MARKET MOVER") {
    return `Market impact${stat}: watch how this moves prices, valuations, or sentiment ${ent}.`.trim();
  }
  if (signal === "LAUNCH") {
    return `New release ${ent}${stat} — signals where product & user attention is shifting today.`.trim();
  }
  if (signal === "RESEARCH") {
    return `Fresh breakthrough ${ent}${stat} — highlights next-wave capabilities & discoveries.`.trim();
  }
  if (signal === "BREAKING") {
    return `Developing story ${ent}${stat} — unfolding right now on the live wire.`.trim();
  }
  if (topic === "viral") {
    return `High community traction ${ent}${stat} — one of today's most-shared topics online.`.trim();
  }
  return `Key update ${ent}${stat} — worth knowing to stay current on ${TOPIC_MAP[topic]?.label ?? "this beat"}.`.trim();
}

export function enrichArticleIntelligence(
  raw: Omit<
    NewsArticle,
    "tldr" | "whyItMatters" | "bullets" | "signal" | "sentiment" | "metrics" | "entities"
  >
): NewsArticle {
  const tldr = buildTldr(raw.title, raw.summary);
  const bullets = buildBullets(raw.summary, tldr);
  const signal = classifySignal(raw.title, raw.summary, raw.publishedAt);
  const sentiment = classifySentiment(raw.title, raw.summary);
  const metrics = extractMetrics(raw.title, raw.summary);
  const entities = extractEntities(raw.title, raw.summary);
  const whyItMatters = buildWhyItMatters(signal, raw.topic, metrics, entities);

  return {
    ...raw,
    tldr,
    whyItMatters,
    bullets,
    signal,
    sentiment,
    metrics,
    entities,
  };
}

export function analyzeEdition(
  articles: NewsArticle[],
  selectedTopics: TopicId[]
): EditionInsights {
  // 1. One crisp executive bullet per selected beat (up to 6)
  const executiveBullets: ExecutiveBullet[] = [];
  const usedIds = new Set<string>();

  for (const topic of selectedTopics) {
    const best =
      articles.find((a) => a.topic === topic && a.signal !== "DISPATCH") ??
      articles.find((a) => a.topic === topic);
    if (best && !usedIds.has(best.id)) {
      usedIds.add(best.id);
      executiveBullets.push({
        articleId: best.id,
        topic: best.topic,
        topicLabel: best.topicLabel,
        source: best.source,
        signal: best.signal,
        headline: best.title,
        tldr: best.tldr,
        metric: best.metrics[0],
        readTimeMin: best.readTimeMin,
      });
    }
  }

  // Ensure at least 4 bullets if fewer topics were selected
  for (const art of articles) {
    if (executiveBullets.length >= 5) break;
    if (usedIds.has(art.id)) continue;
    usedIds.add(art.id);
    executiveBullets.push({
      articleId: art.id,
      topic: art.topic,
      topicLabel: art.topicLabel,
      source: art.source,
      signal: art.signal,
      headline: art.title,
      tldr: art.tldr,
      metric: art.metrics[0],
      readTimeMin: art.readTimeMin,
    });
  }

  // 2. Trending entities across the entire wire
  const entityMap = new Map<string, number>();
  for (const art of articles) {
    const seenInArticle = new Set<string>();
    for (const ent of art.entities) {
      if (seenInArticle.has(ent)) continue;
      seenInArticle.add(ent);
      entityMap.set(ent, (entityMap.get(ent) ?? 0) + 1);
    }
  }
  const trendingEntities: TrendingEntity[] = Array.from(entityMap.entries())
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([term, count]) => ({ term, count }));

  // 3. Beat coverage breakdown
  const total = Math.max(1, articles.length);
  const beatBreakdown: BeatStat[] = selectedTopics
    .map((topic) => {
      const count = articles.filter((a) => a.topic === topic).length;
      return {
        topic,
        label: TOPIC_MAP[topic]?.label ?? topic,
        count,
        percent: Math.round((count / total) * 100),
      };
    })
    .filter((b) => b.count > 0);

  // 4. Sentiment split
  let bullish = 0;
  let cautious = 0;
  for (const art of articles) {
    if (art.sentiment === "bullish") bullish++;
    else if (art.sentiment === "cautious") cautious++;
  }
  const bullishPct = Math.round((bullish / total) * 100);
  const cautiousPct = Math.round((cautious / total) * 100);
  const neutralPct = Math.max(0, 100 - bullishPct - cautiousPct);

  // 5. Time saved calculation
  const totalReadMinutes = articles.reduce((acc, a) => acc + a.readTimeMin, 0);
  const skimReadMinutes = Math.max(1, Math.round(articles.length * 0.12));

  return {
    executiveBullets: executiveBullets.slice(0, 6),
    trendingEntities,
    beatBreakdown,
    sentimentSplit: { bullishPct, cautiousPct, neutralPct },
    totalReadMinutes,
    skimReadMinutes,
  };
}
