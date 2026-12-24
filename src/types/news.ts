export type TopicId =
  | "tech"
  | "ai"
  | "games"
  | "sports"
  | "financial"
  | "stocks"
  | "world"
  | "science"
  | "culture"
  | "viral";

export interface TopicMeta {
  id: TopicId;
  label: string;
  deskName: string;
  tagline: string;
  stampCode: string;
  defaultSelected?: boolean;
}

export type ArticleSignal =
  | "BREAKING"
  | "MARKET MOVER"
  | "LAUNCH"
  | "RESEARCH"
  | "ANALYSIS"
  | "DISPATCH";

export type ArticleSentiment = "bullish" | "cautious" | "neutral";

export interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  tldr: string;
  whyItMatters: string;
  bullets: string[];
  signal: ArticleSignal;
  sentiment: ArticleSentiment;
  metrics: string[];
  entities: string[];
  url: string;
  image: string | null;
  source: string;
  platform?: string;
  engagement?: string;
  author?: string;
  publishedAt: string;
  topic: TopicId;
  topicLabel: string;
  deskName: string;
  readTimeMin: number;
}

export interface MarketQuote {
  symbol: string;
  name: string;
  price: number;
  changePercent: number;
  currency: string;
  kind: "index" | "stock" | "crypto" | "commodity";
  sparkline: number[];
}

export interface WeatherInfo {
  city: string;
  temperatureC: number;
  temperatureF: number;
  condition: string;
  windKmh: number;
  code: number;
}

export interface HistoryEvent {
  year: number;
  text: string;
  url?: string;
}

export interface ExecutiveBullet {
  articleId: string;
  topic: TopicId;
  topicLabel: string;
  source: string;
  signal: ArticleSignal;
  headline: string;
  tldr: string;
  metric?: string;
  readTimeMin: number;
}

export interface TrendingEntity {
  term: string;
  count: number;
}

export interface BeatStat {
  topic: TopicId;
  label: string;
  count: number;
  percent: number;
}

export interface EditionInsights {
  executiveBullets: ExecutiveBullet[];
  trendingEntities: TrendingEntity[];
  beatBreakdown: BeatStat[];
  sentimentSplit: {
    bullishPct: number;
    cautiousPct: number;
    neutralPct: number;
  };
  totalReadMinutes: number;
  skimReadMinutes: number;
}

export interface ViralPost {
  id: string;
  platform:
    | "Bluesky"
    | "Hacker News"
    | "Dev.to"
    | "HuggingFace AI"
    | "Mastodon"
    | "X / IG Trends";
  author: string;
  headline: string;
  snippet: string;
  url: string;
  image: string | null;
  engagement: string;
  publishedAt: string;
}

export interface GitHubRepo {
  id: string;
  fullName: string;
  description: string;
  url: string;
  stars: number;
  forks: number;
  language: string;
  topics: string[];
  category: "famous" | "rising";
  nerdTake: string;
}

export interface NewAppLaunch {
  id: string;
  name: string;
  tagline: string;
  url: string;
  source: "Product Hunt" | "Show HN";
  badge: string;
  publishedAt: string;
}

export interface EditionData {
  articles: NewsArticle[];
  viralPulse: ViralPost[];
  githubRepos: GitHubRepo[];
  newApps: NewAppLaunch[];
  insights: EditionInsights;
  markets: MarketQuote[];
  weather: WeatherInfo;
  history: HistoryEvent[];
  selectedTopics: TopicId[];
  generatedAt: string;
  editionNumber: string;
}
