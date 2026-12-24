import { XMLParser } from "fast-xml-parser";
import { GitHubRepo, NewAppLaunch } from "@/types/news";

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  trimValues: true,
});

function cleanSnippet(raw: unknown, maxLen = 140): string {
  if (!raw) return "";
  const str = typeof raw === "string" ? raw : String(raw);
  const clean = str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
  if (clean.length <= maxLen) return clean;
  const cut = clean.slice(0, maxLen);
  const space = cut.lastIndexOf(" ");
  return (space > 60 ? cut.slice(0, space) : cut) + "…";
}

function buildNerdTake(repo: {
  stargazers_count?: number;
  language?: string | null;
  topics?: string[];
  category: "famous" | "rising";
}): string {
  const lang = repo.language || "Multi-lang";
  const stars = repo.stargazers_count ?? 0;
  const topTopic = repo.topics?.[0] ? ` · #${repo.topics[0]}` : "";
  if (repo.category === "famous") {
    return `${(stars / 1000).toFixed(1)}k★ ${lang} flagship${topTopic} — actively updated this week.`;
  }
  return `Fast-rising ${lang} repo (${stars.toLocaleString()}★ in 7 days)${topTopic}.`;
}

export async function fetchGitHubRadar(): Promise<GitHubRepo[]> {
  const sevenDaysAgo = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);

  const famousUrl = `https://api.github.com/search/repositories?q=${encodeURIComponent(
    `topic:ai stars:>15000 pushed:>${sevenDaysAgo}`
  )}&sort=stars&order=desc&per_page=5`;

  const risingUrl = `https://api.github.com/search/repositories?q=${encodeURIComponent(
    `created:>${sevenDaysAgo} stars:>30`
  )}&sort=stars&order=desc&per_page=5`;

  type GhResponse = {
    items?: Array<{
      id: number;
      full_name: string;
      description?: string | null;
      html_url: string;
      stargazers_count?: number;
      forks_count?: number;
      language?: string | null;
      topics?: string[];
    }>;
  };

  const fetchList = async (url: string, category: "famous" | "rising"): Promise<GitHubRepo[]> => {
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": "HeroNews-Broadsheet/1.0",
          Accept: "application/vnd.github+json",
        },
        next: { revalidate: 600 },
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) return [];
      const data = (await res.json()) as GhResponse;
      return (data.items ?? []).slice(0, 4).map((r) => ({
        id: `gh-${r.id}`,
        fullName: r.full_name,
        description: cleanSnippet(r.description, 150) || "Active open-source repository on GitHub.",
        url: r.html_url,
        stars: r.stargazers_count ?? 0,
        forks: r.forks_count ?? 0,
        language: r.language || "Code",
        topics: (r.topics ?? []).slice(0, 3),
        category,
        nerdTake: buildNerdTake({
          stargazers_count: r.stargazers_count,
          language: r.language,
          topics: r.topics,
          category,
        }),
      }));
    } catch {
      return [];
    }
  };

  const [famous, rising] = await Promise.all([
    fetchList(famousUrl, "famous"),
    fetchList(risingUrl, "rising"),
  ]);

  return [...famous, ...rising];
}

export async function fetchNewAppsAndTools(): Promise<NewAppLaunch[]> {
  const fetchProductHunt = async (): Promise<NewAppLaunch[]> => {
    try {
      const res = await fetch("https://www.producthunt.com/feed", {
        headers: { "User-Agent": "HeroNews-Broadsheet/1.0" },
        next: { revalidate: 600 },
        signal: AbortSignal.timeout(4500),
      });
      if (!res.ok) return [];
      const xml = await res.text();
      const parsed = xmlParser.parse(xml) as {
        feed?: {
          entry?: Array<{
            id?: string;
            title?: string;
            published?: string;
            content?: unknown;
            link?: { "@_href"?: string } | Array<{ "@_href"?: string }>;
          }>;
        };
      };
      const entries = parsed.feed?.entry ?? [];
      const list = Array.isArray(entries) ? entries : [entries];
      return list.slice(0, 4).map((e, i) => {
        const href = Array.isArray(e.link) ? e.link[0]?.["@_href"] : e.link?.["@_href"];
        return {
          id: `ph-${i}-${e.id ?? e.title}`,
          name: cleanSnippet(e.title, 70),
          tagline: cleanSnippet(e.content, 110) || "Newly launched product on Product Hunt.",
          url: href || "https://www.producthunt.com",
          source: "Product Hunt",
          badge: "NEW APP",
          publishedAt: e.published || new Date().toISOString(),
        };
      });
    } catch {
      return [];
    }
  };

  const fetchShowHn = async (): Promise<NewAppLaunch[]> => {
    try {
      const res = await fetch("https://hn.algolia.com/api/v1/search?tags=show_hn&hitsPerPage=6", {
        headers: { "User-Agent": "HeroNews-Broadsheet/1.0" },
        next: { revalidate: 300 },
        signal: AbortSignal.timeout(4500),
      });
      if (!res.ok) return [];
      const data = (await res.json()) as {
        hits?: Array<{
          objectID: string;
          title?: string;
          url?: string;
          points?: number;
          created_at?: string;
        }>;
      };
      return (data.hits ?? []).slice(0, 4).map((h) => ({
        id: `showhn-${h.objectID}`,
        name: cleanSnippet((h.title ?? "").replace(/^Show HN:\s*/i, ""), 80),
        tagline: `Show HN launch · ▲ ${h.points ?? 0} developer upvotes today.`,
        url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
        source: "Show HN",
        badge: "MAKER LAUNCH",
        publishedAt: h.created_at || new Date().toISOString(),
      }));
    } catch {
      return [];
    }
  };

  const [ph, showHn] = await Promise.all([fetchProductHunt(), fetchShowHn()]);
  const mixed: NewAppLaunch[] = [];
  for (let i = 0; i < Math.max(ph.length, showHn.length); i++) {
    if (ph[i]) mixed.push(ph[i]);
    if (showHn[i]) mixed.push(showHn[i]);
  }
  return mixed.slice(0, 6);
}
