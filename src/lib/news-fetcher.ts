import { XMLParser } from "fast-xml-parser";
import { enrichArticleIntelligence } from "@/lib/analyzer";
import { FeedSource, TOPIC_MAP, TOPIC_SOURCES } from "@/lib/topics";
import { NewsArticle, TopicId, ViralPost } from "@/types/news";

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  trimValues: true,
});

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;|&rsquo;|&lsquo;/gi, "'")
    .replace(/&ldquo;|&rdquo;/gi, '"')
    .replace(/&mdash;/gi, "—")
    .replace(/&ndash;/gi, "–")
    .replace(/&hellip;/gi, "…")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function cleanText(raw: unknown, maxLen = 360): string {
  if (!raw) return "";
  const str =
    typeof raw === "string"
      ? raw
      : typeof raw === "object" && raw !== null && "#text" in raw
        ? String((raw as Record<string, unknown>)["#text"] ?? "")
        : String(raw);

  const stripped = decodeHtmlEntities(str)
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (stripped.length <= maxLen) return stripped;
  const cut = stripped.slice(0, maxLen);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 80 ? cut.slice(0, lastSpace) : cut).trim() + "…";
}

function normalizeImageUrl(url: string | null | undefined): string | null {
  if (!url || typeof url !== "string") return null;
  let cleaned = url.trim();
  if (!cleaned.startsWith("http://") && !cleaned.startsWith("https://")) return null;
  if (/pixel|doubleclick|1x1|spacer|feedburner|avatar|badge|images\.nintendolife\.com/i.test(cleaned)) {
    return null;
  }

  if (cleaned.startsWith("http://")) {
    cleaned = cleaned.replace(/^http:\/\//i, "https://");
  }
  // Upgrade BBC thumbnail resolution to crisp broadsheet quality
  if (cleaned.includes("ichef.bbci.co.uk/ace/standard/")) {
    cleaned = cleaned.replace(/\/ace\/standard\/\d+\//, "/ace/standard/976/");
  }
  return cleaned;
}

function pickBestMediaUrl(node: unknown): string | null {
  if (!node) return null;
  const list = Array.isArray(node) ? node : [node];
  let bestUrl: string | null = null;
  let bestWidth = -1;

  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const url = typeof obj["@_url"] === "string" ? obj["@_url"] : typeof obj["@_href"] === "string" ? obj["@_href"] : null;
    const medium = typeof obj["@_medium"] === "string" ? obj["@_medium"] : "";
    const type = typeof obj["@_type"] === "string" ? obj["@_type"] : "";
    if (!url) continue;
    if (medium && medium !== "image" && !type.startsWith("image")) continue;

    const width = Number(obj["@_width"] ?? 0) || 0;
    const normalized = normalizeImageUrl(url);
    if (normalized && width >= bestWidth) {
      bestWidth = width;
      bestUrl = normalized;
    }
  }
  return bestUrl;
}

function extractImgFromHtml(raw: unknown): string | null {
  if (!raw) return null;
  const str = typeof raw === "string" ? raw : JSON.stringify(raw);
  const match = str.match(/<img[^>]+src=["']([^"']+)["']/i);
  return match?.[1] ? normalizeImageUrl(decodeHtmlEntities(match[1])) : null;
}

function extractArticleImage(item: Record<string, unknown>): string | null {
  return (
    pickBestMediaUrl(item["media:content"]) ||
    pickBestMediaUrl(item["media:thumbnail"]) ||
    pickBestMediaUrl((item["media:group"] as Record<string, unknown> | undefined)?.["media:content"]) ||
    pickBestMediaUrl(item["enclosure"]) ||
    extractImgFromHtml(item["content:encoded"]) ||
    extractImgFromHtml(item["description"]) ||
    extractImgFromHtml(item["content"]) ||
    extractImgFromHtml(item["summary"]) ||
    null
  );
}

function extractLink(rawLink: unknown): string {
  if (typeof rawLink === "string") return rawLink.trim();
  if (Array.isArray(rawLink)) {
    const alt = rawLink.find(
      (l) => typeof l === "object" && l !== null && (l as Record<string, unknown>)["@_rel"] === "alternate"
    ) as Record<string, unknown> | undefined;
    if (alt && typeof alt["@_href"] === "string") return alt["@_href"];
    for (const l of rawLink) {
      if (typeof l === "string") return l;
      if (typeof l === "object" && l !== null && typeof (l as Record<string, unknown>)["@_href"] === "string") {
        return String((l as Record<string, unknown>)["@_href"]);
      }
    }
  }
  if (typeof rawLink === "object" && rawLink !== null) {
    const obj = rawLink as Record<string, unknown>;
    if (typeof obj["@_href"] === "string") return obj["@_href"];
    if (typeof obj["#text"] === "string") return obj["#text"];
  }
  return "";
}

function makeId(topic: TopicId, url: string, title: string): string {
  const seed = `${topic}:${url || title}`;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `${topic}-${(hash >>> 0).toString(36)}`;
}

async function fetchRssSource(source: FeedSource, topic: TopicId): Promise<NewsArticle[]> {
  try {
    const res = await fetch(source.url, {
      headers: {
        "User-Agent": "HeroNews-Broadsheet/1.0 (+https://heronews.vercel.app)",
        Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9",
      },
      next: { revalidate: 180 },
      signal: AbortSignal.timeout(5500),
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const parsed = xmlParser.parse(xml) as Record<string, unknown>;

    const rssChannel = (parsed?.rss as Record<string, unknown> | undefined)?.channel as
      | Record<string, unknown>
      | undefined;
    const atomFeed = parsed?.feed as Record<string, unknown> | undefined;

    const rawItems = rssChannel?.item ?? atomFeed?.entry ?? [];
    const items: Record<string, unknown>[] = Array.isArray(rawItems) ? rawItems : [rawItems];
    const meta = TOPIC_MAP[topic];

    const articles: NewsArticle[] = [];
    for (const item of items.slice(0, 12)) {
      if (!item || typeof item !== "object") continue;
      const title = cleanText(item.title, 180);
      const url = extractLink(item.link);
      if (!title || !url) continue;

      const summary =
        cleanText(item.description, 320) ||
        cleanText(item.summary, 320) ||
        cleanText(item["content:encoded"], 320) ||
        cleanText(item.content, 320) ||
        `${meta.label} dispatch from ${source.name}. Open the clipping to read the complete story.`;

      const rawDate = item.pubDate || item.published || item.updated || item["dc:date"];
      const parsedDate = rawDate ? new Date(String(rawDate)) : new Date();
      const publishedAt = Number.isNaN(parsedDate.getTime())
        ? new Date().toISOString()
        : parsedDate.toISOString();

      const author = cleanText(item["dc:creator"] ?? item.author?.toString(), 60) || undefined;
      const image = extractArticleImage(item);
      const words = summary.split(/\s+/).length;

      articles.push(
        enrichArticleIntelligence({
          id: makeId(topic, url, title),
          title,
          summary,
          url,
          image,
          source: source.name,
          author: author && author !== "[object Object]" ? author : undefined,
          publishedAt,
          topic,
          topicLabel: meta.label,
          deskName: meta.deskName,
          readTimeMin: Math.max(2, Math.min(8, Math.ceil(words / 35) + 2)),
        })
      );
    }
    return articles;
  } catch {
    return [];
  }
}

async function fetchSpaceflightSource(source: FeedSource, topic: TopicId): Promise<NewsArticle[]> {
  try {
    const res = await fetch(source.url, {
      headers: { "User-Agent": "HeroNews-Broadsheet/1.0" },
      next: { revalidate: 180 },
      signal: AbortSignal.timeout(5500),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      results?: Array<{
        id: number;
        title: string;
        summary: string;
        url: string;
        image_url?: string;
        news_site?: string;
        published_at?: string;
      }>;
    };
    const meta = TOPIC_MAP[topic];
    return (data.results ?? []).slice(0, 8).map((item) =>
      enrichArticleIntelligence({
        id: makeId(topic, item.url, item.title),
        title: cleanText(item.title, 180),
        summary: cleanText(item.summary, 320),
        url: item.url,
        image: normalizeImageUrl(item.image_url),
        source: item.news_site || source.name,
        publishedAt: item.published_at || new Date().toISOString(),
        topic,
        topicLabel: meta.label,
        deskName: meta.deskName,
        readTimeMin: 3,
      })
    );
  } catch {
    return [];
  }
}

async function fetchHnSource(source: FeedSource, topic: TopicId): Promise<NewsArticle[]> {
  try {
    const res = await fetch(source.url, {
      headers: { "User-Agent": "HeroNews-Broadsheet/1.0" },
      next: { revalidate: 180 },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      hits?: Array<{
        objectID: string;
        title?: string;
        url?: string;
        author?: string;
        points?: number;
        num_comments?: number;
        created_at?: string;
      }>;
    };
    const meta = TOPIC_MAP[topic];
    return (data.hits ?? [])
      .filter((h) => h.title && (h.url || h.objectID))
      .slice(0, 8)
      .map((h) => {
        const url = h.url || `https://news.ycombinator.com/item?id=${h.objectID}`;
        const pts = h.points ?? 0;
        const comments = h.num_comments ?? 0;
        const title = cleanText(h.title, 180);
        return enrichArticleIntelligence({
          id: makeId(topic, url, title),
          title,
          summary: `Trending on Hacker News with ${pts} points and ${comments} community comments. Submitted by ${h.author ?? "contributor"}.`,
          url,
          image: null,
          source: "Hacker News",
          platform: "Hacker News",
          engagement: `▲ ${pts} pts · ${comments} replies`,
          author: h.author,
          publishedAt: h.created_at || new Date().toISOString(),
          topic,
          topicLabel: meta.label,
          deskName: meta.deskName,
          readTimeMin: 3,
        });
      });
  } catch {
    return [];
  }
}

async function fetchDevtoSource(source: FeedSource, topic: TopicId): Promise<NewsArticle[]> {
  try {
    const res = await fetch(source.url, {
      headers: { "User-Agent": "HeroNews-Broadsheet/1.0" },
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return [];
    const items = (await res.json()) as Array<{
      id: number;
      title: string;
      description?: string;
      url: string;
      cover_image?: string | null;
      social_image?: string | null;
      public_reactions_count?: number;
      published_at?: string;
      user?: { name?: string };
    }>;
    const meta = TOPIC_MAP[topic];
    return (Array.isArray(items) ? items : []).slice(0, 6).map((item) =>
      enrichArticleIntelligence({
        id: makeId(topic, item.url, item.title),
        title: cleanText(item.title, 180),
        summary: cleanText(item.description, 300) || "Top trending developer post today on Dev.to.",
        url: item.url,
        image: normalizeImageUrl(item.cover_image || item.social_image),
        source: "Dev.to",
        platform: "Dev.to",
        engagement: `♥ ${item.public_reactions_count ?? 0} reactions`,
        author: item.user?.name,
        publishedAt: item.published_at || new Date().toISOString(),
        topic,
        topicLabel: meta.label,
        deskName: meta.deskName,
        readTimeMin: 4,
      })
    );
  } catch {
    return [];
  }
}

async function fetchHuggingFaceSource(source: FeedSource, topic: TopicId): Promise<NewsArticle[]> {
  try {
    const res = await fetch(source.url, {
      headers: { "User-Agent": "HeroNews-Broadsheet/1.0" },
      next: { revalidate: 600 },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return [];
    const list = (await res.json()) as Array<{
      title?: string;
      thumbnail?: string;
      publishedAt?: string;
      paper?: { id?: string; title?: string; summary?: string; upvotes?: number };
    }>;
    const meta = TOPIC_MAP[topic];
    return (Array.isArray(list) ? list : [])
      .filter((item) => item.paper?.id && (item.title || item.paper?.title))
      .slice(0, 6)
      .map((item) => {
        const paperId = item.paper?.id ?? "";
        const url = `https://huggingface.co/papers/${paperId}`;
        const title = cleanText(item.title || item.paper?.title, 180);
        const upvotes = item.paper?.upvotes ?? 0;
        return enrichArticleIntelligence({
          id: makeId(topic, url, title),
          title,
          summary: cleanText(item.paper?.summary, 320),
          url,
          image: normalizeImageUrl(item.thumbnail),
          source: "HuggingFace AI",
          platform: "HuggingFace AI",
          engagement: `▲ ${upvotes} paper upvotes`,
          publishedAt: item.publishedAt || new Date().toISOString(),
          topic,
          topicLabel: meta.label,
          deskName: meta.deskName,
          readTimeMin: 5,
        });
      });
  } catch {
    return [];
  }
}

async function fetchBlueskySource(source: FeedSource, topic: TopicId): Promise<NewsArticle[]> {
  try {
    const res = await fetch(source.url, {
      headers: { "User-Agent": "HeroNews-Broadsheet/1.0" },
      next: { revalidate: 180 },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      feed?: Array<{
        post?: {
          uri?: string;
          author?: { handle?: string; displayName?: string };
          record?: { text?: string; createdAt?: string };
          likeCount?: number;
          repostCount?: number;
          embed?: {
            images?: Array<{ thumb?: string; fullsize?: string }>;
            external?: { thumb?: string; title?: string };
          };
        };
      }>;
    };
    const meta = TOPIC_MAP[topic];
    const items: NewsArticle[] = [];
    for (const entry of data.feed ?? []) {
      const p = entry.post;
      const text = cleanText(p?.record?.text, 280);
      if (!p?.uri || !p.author?.handle || text.length < 36) continue;
      const rkey = p.uri.split("/").pop() ?? "";
      const url = `https://bsky.app/profile/${p.author.handle}/post/${rkey}`;
      const headline = cleanText(p.embed?.external?.title || text, 115);
      const thumb =
        p.embed?.images?.[0]?.fullsize ||
        p.embed?.images?.[0]?.thumb ||
        p.embed?.external?.thumb ||
        null;
      const likes = p.likeCount ?? 0;
      const reposts = p.repostCount ?? 0;
      items.push(
        enrichArticleIntelligence({
          id: makeId(topic, url, headline),
          title: headline,
          summary: text,
          url,
          image: normalizeImageUrl(thumb),
          source: `@${p.author.handle}`,
          platform: "Bluesky",
          engagement: `♥ ${likes.toLocaleString()} · ↻ ${reposts.toLocaleString()}`,
          author: p.author.displayName || p.author.handle,
          publishedAt: p.record?.createdAt || new Date().toISOString(),
          topic,
          topicLabel: meta.label,
          deskName: meta.deskName,
          readTimeMin: 1,
        })
      );
      if (items.length >= 6) break;
    }
    return items;
  } catch {
    return [];
  }
}

async function fetchLobstersSource(source: FeedSource, topic: TopicId): Promise<NewsArticle[]> {
  try {
    const res = await fetch(source.url, {
      headers: { "User-Agent": "HeroNews-Broadsheet/1.0" },
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return [];
    const list = (await res.json()) as Array<{
      short_id: string;
      title: string;
      url?: string;
      short_id_url?: string;
      score?: number;
      comment_count?: number;
      submitter_user?: string;
      tags?: string[];
      created_at?: string;
    }>;
    const meta = TOPIC_MAP[topic];
    return (Array.isArray(list) ? list : []).slice(0, 6).map((item) => {
      const url = item.url || item.short_id_url || "https://lobste.rs";
      const title = cleanText(item.title, 180);
      const tagStr = (item.tags ?? []).slice(0, 3).map((t) => `#${t}`).join(" ");
      return enrichArticleIntelligence({
        id: makeId(topic, url, title),
        title,
        summary: `Deep engineering discussion on Lobste.rs (${item.score ?? 0} pts, ${item.comment_count ?? 0} comments). Tags: ${tagStr || "#tech"}.`,
        url,
        image: null,
        source: "Lobste.rs",
        platform: "Hacker News",
        engagement: `▲ ${item.score ?? 0} · ${item.comment_count ?? 0} comments`,
        author: item.submitter_user,
        publishedAt: item.created_at || new Date().toISOString(),
        topic,
        topicLabel: meta.label,
        deskName: meta.deskName,
        readTimeMin: 4,
      });
    });
  } catch {
    return [];
  }
}

async function fetchMastodonSource(source: FeedSource, topic: TopicId): Promise<NewsArticle[]> {
  try {
    const res = await fetch(source.url, {
      headers: { "User-Agent": "HeroNews-Broadsheet/1.0" },
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return [];
    const list = (await res.json()) as Array<{
      url?: string;
      title?: string;
      description?: string;
      image?: string | null;
      provider_name?: string;
      history?: Array<{ uses?: string; accounts?: string }>;
    }>;
    const meta = TOPIC_MAP[topic];
    return (Array.isArray(list) ? list : [])
      .filter((item) => item.url && item.title)
      .slice(0, 6)
      .map((item) => {
        const uses = Number(item.history?.[0]?.uses ?? 0);
        const accounts = Number(item.history?.[0]?.accounts ?? 0);
        return enrichArticleIntelligence({
          id: makeId(topic, item.url!, item.title!),
          title: cleanText(item.title, 180),
          summary: cleanText(item.description, 280) || "Trending link across Mastodon today.",
          url: item.url!,
          image: normalizeImageUrl(item.image),
          source: item.provider_name || "Mastodon",
          platform: "Mastodon",
          engagement: `↻ ${uses || accounts || 50}+ shares`,
          publishedAt: new Date().toISOString(),
          topic,
          topicLabel: meta.label,
          deskName: meta.deskName,
          readTimeMin: 3,
        });
      });
  } catch {
    return [];
  }
}

async function fetchSourceDispatch(source: FeedSource, topic: TopicId): Promise<NewsArticle[]> {
  switch (source.type) {
    case "spaceflight":
      return fetchSpaceflightSource(source, topic);
    case "hn":
      return fetchHnSource(source, topic);
    case "devto":
      return fetchDevtoSource(source, topic);
    case "hf":
      return fetchHuggingFaceSource(source, topic);
    case "bluesky":
      return fetchBlueskySource(source, topic);
    case "lobsters":
      return fetchLobstersSource(source, topic);
    case "mastodon":
      return fetchMastodonSource(source, topic);
    default:
      return fetchRssSource(source, topic);
  }
}

export async function fetchViralPulse(): Promise<ViralPost[]> {
  const [bsky, xIgTrends, mastodon, hn, hf] = await Promise.all([
    fetchBlueskySource(TOPIC_SOURCES.viral[0], "viral"),
    fetchRssSource(TOPIC_SOURCES.viral[1], "viral"),
    fetchMastodonSource(TOPIC_SOURCES.viral[2], "viral"),
    fetchHnSource(TOPIC_SOURCES.viral[3], "viral"),
    fetchHuggingFaceSource(TOPIC_SOURCES.ai[0], "ai"),
  ]);

  const taggedXIg = xIgTrends.map((a) => ({
    ...a,
    platform: "X / IG Trends",
    engagement: "Social Trend",
  }));

  const interleaved: NewsArticle[] = [];
  const pools = [taggedXIg, bsky, hn, mastodon, hf];
  for (let i = 0; i < 2; i++) {
    for (const pool of pools) {
      if (pool[i]) interleaved.push(pool[i]);
    }
  }

  return interleaved.slice(0, 8).map((art) => ({
    id: art.id,
    platform: (art.platform as ViralPost["platform"]) ?? "Hacker News",
    author: art.author || art.source,
    headline: art.title,
    snippet: art.tldr,
    url: art.url,
    image: art.image,
    engagement: art.engagement || "Trending Today",
    publishedAt: art.publishedAt,
  }));
}

async function enrichMissingOgImage(article: NewsArticle): Promise<NewsArticle> {
  if (article.image) return article;
  try {
    const res = await fetch(article.url, {
      headers: { "User-Agent": "HeroNews-Broadsheet/1.0" },
      signal: AbortSignal.timeout(1800),
    });
    if (!res.ok) return article;
    const html = await res.text();
    const ogMatch =
      html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i) ||
      html.match(/<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i);
    const img = normalizeImageUrl(ogMatch?.[1] ? decodeHtmlEntities(ogMatch[1]) : null);
    return img ? { ...article, image: img } : article;
  } catch {
    return article;
  }
}

export async function fetchNewsForTopics(topics: TopicId[]): Promise<NewsArticle[]> {
  const uniqueTopics = Array.from(new Set(topics)).filter((t) => Boolean(TOPIC_SOURCES[t]));
  const activeTopics: TopicId[] = uniqueTopics.length > 0 ? uniqueTopics : ["tech", "ai", "stocks"];

  const perTopicResults = await Promise.all(
    activeTopics.map(async (topic) => {
      const sources = TOPIC_SOURCES[topic];
      const settled = await Promise.all(
        sources.map((src) => fetchSourceDispatch(src, topic))
      );
      const merged = settled.flat().sort(
        (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      );
      return { topic, articles: merged };
    })
  );

  // Deduplicate globally while interleaving round-robin across topics so every chosen beat gets top placement
  const seenKeys = new Set<string>();
  const buckets: NewsArticle[][] = perTopicResults.map((group) => {
    const clean: NewsArticle[] = [];
    for (const art of group.articles) {
      const normTitle = art.title.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 60);
      if (!normTitle || seenKeys.has(normTitle) || seenKeys.has(art.url)) continue;
      seenKeys.add(normTitle);
      seenKeys.add(art.url);
      clean.push(art);
    }
    return clean;
  });

  const interleaved: NewsArticle[] = [];
  const maxLen = Math.max(0, ...buckets.map((b) => b.length));
  for (let i = 0; i < maxLen; i++) {
    for (const bucket of buckets) {
      if (bucket[i]) interleaved.push(bucket[i]);
    }
  }

  // Enrich up to 4 imageless top articles via fast og:image lookup
  const capped = interleaved.slice(0, 42);
  let enrichCount = 0;
  const enriched = await Promise.all(
    capped.map(async (art) => {
      if (!art.image && enrichCount < 4) {
        enrichCount++;
        return enrichMissingOgImage(art);
      }
      return art;
    })
  );

  return enriched;
}
