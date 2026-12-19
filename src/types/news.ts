export type TopicId =
  | "tech"
  | "ai"
  | "games"
  | "sports"
  | "financial"
  | "stocks"
  | "world"
  | "science"
  | "culture";

export interface TopicMeta {
  id: TopicId;
  label: string;
  deskName: string;
  tagline: string;
  stampCode: string;
  defaultSelected?: boolean;
}

export interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  url: string;
  image: string | null;
  source: string;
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

export interface EditionData {
  articles: NewsArticle[];
  markets: MarketQuote[];
  weather: WeatherInfo;
  history: HistoryEvent[];
  selectedTopics: TopicId[];
  generatedAt: string;
  editionNumber: string;
}
