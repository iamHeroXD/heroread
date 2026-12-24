import { TopicId, TopicMeta } from "@/types/news";

export const TOPICS: TopicMeta[] = [
  {
    id: "tech",
    label: "Tech",
    deskName: "SILICON & WIRE",
    tagline: "Hardware, software, gadgets & internet culture",
    stampCode: "SEC-01",
    defaultSelected: true,
  },
  {
    id: "ai",
    label: "AI & Future",
    deskName: "AUTOMATON DESK",
    tagline: "Machine intelligence, models, chips & labs",
    stampCode: "SEC-02",
    defaultSelected: true,
  },
  {
    id: "games",
    label: "Games",
    deskName: "ARCADE & CONSOLE",
    tagline: "PC, console releases, esports & studios",
    stampCode: "SEC-03",
    defaultSelected: true,
  },
  {
    id: "sports",
    label: "Sports",
    deskName: "SPORTING GAZETTE",
    tagline: "Scores, championships, leagues & athletes",
    stampCode: "SEC-04",
  },
  {
    id: "financial",
    label: "Financial",
    deskName: "COMMERCE & LEDGER",
    tagline: "Global economy, banking, policy & trade",
    stampCode: "SEC-05",
  },
  {
    id: "stocks",
    label: "Stocks & Crypto",
    deskName: "WALL ST. EXCHANGE",
    tagline: "Equities, earnings, indices & digital assets",
    stampCode: "SEC-06",
    defaultSelected: true,
  },
  {
    id: "world",
    label: "World",
    deskName: "FOREIGN DISPATCH",
    tagline: "International affairs & breaking headlines",
    stampCode: "SEC-07",
  },
  {
    id: "science",
    label: "Science & Space",
    deskName: "COSMOS & LAB",
    tagline: "Spaceflight, physics, climate & discoveries",
    stampCode: "SEC-08",
  },
  {
    id: "culture",
    label: "Culture & Film",
    deskName: "ARTS & MARQUEE",
    tagline: "Cinema, music, television & media",
    stampCode: "SEC-09",
  },
  {
    id: "viral",
    label: "Social & Viral",
    deskName: "TRENDING PULSE",
    tagline: "Top buzz from Bluesky, Hacker News & Dev.to",
    stampCode: "SEC-10",
    defaultSelected: true,
  },
];

export const TOPIC_MAP: Record<TopicId, TopicMeta> = Object.fromEntries(
  TOPICS.map((t) => [t.id, t])
) as Record<TopicId, TopicMeta>;

export interface EditionPreset {
  id: string;
  label: string;
  description: string;
  topics: TopicId[];
}

export const EDITION_PRESETS: EditionPreset[] = [
  {
    id: "morning-mix",
    label: "Morning Front Mix",
    description: "Tech, AI, Stocks & World",
    topics: ["tech", "ai", "stocks", "world"],
  },
  {
    id: "silicon-gamer",
    label: "Silicon & Arcade",
    description: "Tech, AI & Games",
    topics: ["tech", "ai", "games"],
  },
  {
    id: "wall-street",
    label: "Ticker & Ledger",
    description: "Financial, Stocks & Tech",
    topics: ["financial", "stocks", "tech"],
  },
  {
    id: "full-broadsheet",
    label: "The Full Broadsheet",
    description: "Every desk in print",
    topics: ["tech", "ai", "games", "sports", "financial", "stocks", "world", "science", "viral"],
  },
];

export interface FeedSource {
  name: string;
  url: string;
  type: "rss" | "spaceflight" | "hn" | "devto" | "hf" | "bluesky";
}

export const TOPIC_SOURCES: Record<TopicId, FeedSource[]> = {
  tech: [
    { name: "The Guardian", url: "https://www.theguardian.com/uk/technology/rss", type: "rss" },
    { name: "BBC Tech", url: "https://feeds.bbci.co.uk/news/technology/rss.xml", type: "rss" },
    { name: "Hacker News", url: "https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=10", type: "hn" },
    { name: "Dev.to Top", url: "https://dev.to/api/articles?top=1&per_page=8", type: "devto" },
  ],
  ai: [
    { name: "Guardian AI", url: "https://www.theguardian.com/technology/artificialintelligenceai/rss", type: "rss" },
    { name: "MIT News AI", url: "https://news.mit.edu/rss/topic/artificial-intelligence2", type: "rss" },
    { name: "HuggingFace AI", url: "https://huggingface.co/api/daily_papers?limit=8", type: "hf" },
  ],
  games: [
    { name: "GameSpot", url: "https://www.gamespot.com/feeds/news/", type: "rss" },
    { name: "Rock Paper Shotgun", url: "https://www.rockpapershotgun.com/feed", type: "rss" },
    { name: "Guardian Games", url: "https://www.theguardian.com/games/rss", type: "rss" },
  ],
  sports: [
    { name: "BBC Sport", url: "https://feeds.bbci.co.uk/sport/rss.xml", type: "rss" },
    { name: "Guardian Sport", url: "https://www.theguardian.com/sport/rss", type: "rss" },
  ],
  financial: [
    { name: "Guardian Business", url: "https://www.theguardian.com/business/rss", type: "rss" },
    { name: "BBC Business", url: "https://feeds.bbci.co.uk/news/business/rss.xml", type: "rss" },
    { name: "CNBC Finance", url: "https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=10000664", type: "rss" },
  ],
  stocks: [
    { name: "CNBC Markets", url: "https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=15839069", type: "rss" },
    { name: "CoinDesk", url: "https://www.coindesk.com/arc/outboundfeeds/rss/", type: "rss" },
    { name: "BBC Markets", url: "https://feeds.bbci.co.uk/news/business/rss.xml", type: "rss" },
  ],
  world: [
    { name: "BBC World", url: "https://feeds.bbci.co.uk/news/world/rss.xml", type: "rss" },
    { name: "Guardian World", url: "https://www.theguardian.com/world/rss", type: "rss" },
  ],
  science: [
    { name: "Spaceflight News", url: "https://api.spaceflightnewsapi.net/v4/articles/?limit=10", type: "spaceflight" },
    { name: "Guardian Science", url: "https://www.theguardian.com/science/rss", type: "rss" },
    { name: "BBC Science", url: "https://feeds.bbci.co.uk/news/science_and_environment/rss.xml", type: "rss" },
  ],
  culture: [
    { name: "BBC Arts", url: "https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml", type: "rss" },
  ],
  viral: [
    {
      name: "Bluesky Hot",
      url: "https://public.api.bsky.app/xrpc/app.bsky.feed.getFeed?feed=at://did:plc:z72i7hdynmk6r22z27h6tvur/app.bsky.feed.generator/whats-hot&limit=10",
      type: "bluesky",
    },
    { name: "Hacker News", url: "https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=10", type: "hn" },
    { name: "Dev.to Top", url: "https://dev.to/api/articles?top=1&per_page=8", type: "devto" },
    { name: "HuggingFace AI", url: "https://huggingface.co/api/daily_papers?limit=6", type: "hf" },
  ],
};

export interface WeatherCity {
  id: string;
  label: string;
  lat: number;
  lon: number;
}

export const WEATHER_CITIES: WeatherCity[] = [
  { id: "new-york", label: "New York", lat: 40.7128, lon: -74.006 },
  { id: "london", label: "London", lat: 51.5072, lon: -0.1276 },
  { id: "san-francisco", label: "San Francisco", lat: 37.7749, lon: -122.4194 },
  { id: "tokyo", label: "Tokyo", lat: 35.6762, lon: 139.6503 },
  { id: "mumbai", label: "Mumbai", lat: 19.076, lon: 72.8777 },
];
