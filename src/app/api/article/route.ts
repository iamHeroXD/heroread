import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function decodeHtml(str: string): string {
  return str
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;|&rsquo;|&lsquo;/gi, "'")
    .replace(/&ldquo;|&rdquo;/gi, '"')
    .replace(/&mdash;/gi, "—")
    .replace(/&ndash;/gi, "–")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawUrl = searchParams.get("url");

  if (!rawUrl) {
    return NextResponse.json({ paragraphs: [], image: null }, { status: 400 });
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return NextResponse.json({ paragraphs: [], image: null }, { status: 400 });
    }
  } catch {
    return NextResponse.json({ paragraphs: [], image: null }, { status: 400 });
  }

  try {
    const res = await fetch(parsed.toString(), {
      headers: {
        "User-Agent": "HeroREAD-Broadsheet/1.0 (+https://heroread.vercel.app)",
        Accept: "text/html,application/xhtml+xml",
      },
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) {
      return NextResponse.json({ paragraphs: [], image: null });
    }
    const html = await res.text();

    const ogImgMatch =
      html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
    const image = ogImgMatch?.[1]?.startsWith("http") ? ogImgMatch[1] : null;

    // Extract clean <p> paragraphs from the article body for readable preview
    const pMatches = Array.from(html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi));
    const paragraphs: string[] = [];
    for (const m of pMatches) {
      const text = decodeHtml(m[1]);
      if (
        text.length >= 65 &&
        !/cookie|subscribe|sign in|javascript|privacy policy|all rights reserved|newsletter/i.test(
          text
        )
      ) {
        paragraphs.push(text);
        if (paragraphs.length >= 5) break;
      }
    }

    return NextResponse.json(
      { paragraphs, image },
      { headers: { "Cache-Control": "public, s-maxage=300" } }
    );
  } catch {
    return NextResponse.json({ paragraphs: [], image: null });
  }
}
