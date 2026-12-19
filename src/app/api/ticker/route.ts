import { NextRequest, NextResponse } from "next/server";
import { fetchLiveMarkets, fetchLiveWeather } from "@/lib/extras-fetcher";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const city = searchParams.get("city") ?? "new-york";

  const [markets, weather] = await Promise.all([
    fetchLiveMarkets(),
    fetchLiveWeather(city),
  ]);

  return NextResponse.json(
    { markets, weather, updatedAt: new Date().toISOString() },
    {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
      },
    }
  );
}
