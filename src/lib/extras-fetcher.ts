import { WEATHER_CITIES } from "@/lib/topics";
import { HistoryEvent, MarketQuote, WeatherInfo } from "@/types/news";

const STOCK_SYMBOLS = [
  { symbol: "^GSPC", display: "S&P 500", name: "S&P 500 Index", kind: "index" as const },
  { symbol: "^IXIC", display: "NASDAQ", name: "Nasdaq Composite", kind: "index" as const },
  { symbol: "NVDA", display: "NVDA", name: "NVIDIA Corp.", kind: "stock" as const },
  { symbol: "AAPL", display: "AAPL", name: "Apple Inc.", kind: "stock" as const },
  { symbol: "MSFT", display: "MSFT", name: "Microsoft Corp.", kind: "stock" as const },
  { symbol: "TSLA", display: "TSLA", name: "Tesla Inc.", kind: "stock" as const },
  { symbol: "GOOGL", display: "GOOGL", name: "Alphabet Inc.", kind: "stock" as const },
  { symbol: "GC=F", display: "GOLD", name: "Gold Futures", kind: "commodity" as const },
];

function downsampleSparkline(values: Array<number | null | undefined>, target = 16): number[] {
  const clean = values.filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  if (clean.length <= target) return clean;
  const result: number[] = [];
  const step = (clean.length - 1) / (target - 1);
  for (let i = 0; i < target; i++) {
    result.push(clean[Math.round(i * step)]);
  }
  return result;
}

async function fetchYahooQuote(item: (typeof STOCK_SYMBOLS)[number]): Promise<MarketQuote | null> {
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
      item.symbol
    )}?interval=1h&range=5d`;
    const res = await fetch(url, {
      headers: { "User-Agent": "HeroREAD-Broadsheet/1.0" },
      next: { revalidate: 120 },
      signal: AbortSignal.timeout(5500),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      chart?: {
        result?: Array<{
          meta?: {
            regularMarketPrice?: number;
            chartPreviousClose?: number;
            previousClose?: number;
            currency?: string;
          };
          indicators?: {
            quote?: Array<{ close?: Array<number | null> }>;
          };
        }>;
      };
    };
    const result = json.chart?.result?.[0];
    const meta = result?.meta;
    if (!meta?.regularMarketPrice) return null;
    const price = meta.regularMarketPrice;
    const prev = meta.chartPreviousClose ?? meta.previousClose ?? price;
    const changePercent = prev ? ((price - prev) / prev) * 100 : 0;
    const closes = result?.indicators?.quote?.[0]?.close ?? [];
    const sparkline = downsampleSparkline(closes, 16);

    return {
      symbol: item.display,
      name: item.name,
      price,
      changePercent,
      currency: meta.currency ?? "USD",
      kind: item.kind,
      sparkline: sparkline.length >= 2 ? sparkline : [prev, price],
    };
  } catch {
    return null;
  }
}

async function fetchCryptoQuotes(): Promise<MarketQuote[]> {
  try {
    const res = await fetch(
      "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=bitcoin,ethereum,solana&sparkline=true&price_change_percentage=24h",
      {
        headers: { "User-Agent": "HeroREAD-Broadsheet/1.0" },
        next: { revalidate: 120 },
        signal: AbortSignal.timeout(5500),
      }
    );
    if (res.ok) {
      const list = (await res.json()) as Array<{
        id: string;
        symbol: string;
        name: string;
        current_price?: number;
        price_change_percentage_24h?: number;
        sparkline_in_7d?: { price?: number[] };
      }>;
      if (Array.isArray(list) && list.length > 0) {
        return list
          .filter((c) => typeof c.current_price === "number")
          .map((c) => {
            const pts = downsampleSparkline(c.sparkline_in_7d?.price ?? [], 16);
            const price = c.current_price ?? 0;
            return {
              symbol: c.symbol.toUpperCase(),
              name: c.name,
              price,
              changePercent: c.price_change_percentage_24h ?? 0,
              currency: "USD",
              kind: "crypto" as const,
              sparkline: pts.length >= 2 ? pts : [price * 0.99, price],
            };
          });
      }
    }
  } catch {
    // Fall through to simple price endpoint
  }

  try {
    const res = await fetch(
      "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana&vs_currencies=usd&include_24hr_change=true",
      {
        headers: { "User-Agent": "HeroREAD-Broadsheet/1.0" },
        next: { revalidate: 120 },
        signal: AbortSignal.timeout(5500),
      }
    );
    if (!res.ok) return [];
    const data = (await res.json()) as Record<
      string,
      { usd?: number; usd_24h_change?: number }
    >;
    const mapping = [
      { id: "bitcoin", symbol: "BTC", name: "Bitcoin" },
      { id: "ethereum", symbol: "ETH", name: "Ethereum" },
      { id: "solana", symbol: "SOL", name: "Solana" },
    ];
    return mapping
      .filter((m) => data[m.id]?.usd !== undefined)
      .map((m) => {
        const price = data[m.id].usd ?? 0;
        const pct = data[m.id].usd_24h_change ?? 0;
        const prev = price / (1 + pct / 100);
        return {
          symbol: m.symbol,
          name: m.name,
          price,
          changePercent: pct,
          currency: "USD",
          kind: "crypto" as const,
          sparkline: [prev, price],
        };
      });
  } catch {
    return [];
  }
}

export async function fetchLiveMarkets(): Promise<MarketQuote[]> {
  const [stocks, crypto] = await Promise.all([
    Promise.all(STOCK_SYMBOLS.map(fetchYahooQuote)),
    fetchCryptoQuotes(),
  ]);
  const validStocks = stocks.filter((q): q is MarketQuote => q !== null);
  return [...validStocks, ...crypto];
}

function describeWeatherCode(code: number): string {
  if (code === 0) return "Clear Skies";
  if (code <= 3) return "Partly Cloudy";
  if (code <= 48) return "Misty Fog";
  if (code <= 57) return "Light Drizzle";
  if (code <= 67) return "Steady Rain";
  if (code <= 77) return "Snowfall";
  if (code <= 82) return "Passing Showers";
  if (code <= 99) return "Thunderstorms";
  return "Fair";
}

export async function fetchLiveWeather(cityId = "new-york"): Promise<WeatherInfo> {
  const city = WEATHER_CITIES.find((c) => c.id === cityId) ?? WEATHER_CITIES[0];
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&current=temperature_2m,weather_code,wind_speed_10m`;
    const res = await fetch(url, {
      next: { revalidate: 600 },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) throw new Error("Weather unavailable");
    const data = (await res.json()) as {
      current?: { temperature_2m?: number; weather_code?: number; wind_speed_10m?: number };
    };
    const tempC = Math.round(data.current?.temperature_2m ?? 18);
    const code = data.current?.weather_code ?? 1;
    const wind = Math.round(data.current?.wind_speed_10m ?? 12);
    return {
      city: city.label,
      temperatureC: tempC,
      temperatureF: Math.round((tempC * 9) / 5 + 32),
      condition: describeWeatherCode(code),
      windKmh: wind,
      code,
    };
  } catch {
    return {
      city: city.label,
      temperatureC: 16,
      temperatureF: 61,
      condition: "Crisp & Clear",
      windKmh: 11,
      code: 1,
    };
  }
}

export async function fetchOnThisDay(): Promise<HistoryEvent[]> {
  try {
    const now = new Date();
    const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(now.getUTCDate()).padStart(2, "0");
    const res = await fetch(
      `https://en.wikipedia.org/api/rest_v1/feed/onthisday/events/${mm}/${dd}`,
      {
        headers: { "User-Agent": "HeroREAD-Broadsheet/1.0" },
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(4500),
      }
    );
    if (!res.ok) return [];
    const json = (await res.json()) as {
      events?: Array<{
        year: number;
        text: string;
        pages?: Array<{ content_urls?: { desktop?: { page?: string } } }>;
      }>;
    };
    const events = json.events ?? [];
    const picked = events
      .filter((e) => e.year > 1700 && e.text && e.text.length < 220)
      .slice(0, 12);
    const step = Math.max(1, Math.floor(picked.length / 4));
    const result: HistoryEvent[] = [];
    for (let i = 0; i < picked.length && result.length < 4; i += step) {
      const ev = picked[i];
      result.push({
        year: ev.year,
        text: ev.text,
        url: ev.pages?.[0]?.content_urls?.desktop?.page,
      });
    }
    return result;
  } catch {
    return [];
  }
}
