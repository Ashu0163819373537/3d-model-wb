import { NextRequest, NextResponse } from "next/server";

function toSpotifyUrl(uriOrUrl: string): string | null {
  const trimmed = uriOrUrl.trim();
  if (trimmed.startsWith("https://open.spotify.com/")) {
    return trimmed;
  }
  const match = trimmed.match(/^spotify:(track|playlist|album|episode):([a-zA-Z0-9]+)$/);
  if (match) {
    return `https://open.spotify.com/${match[1]}/${match[2]}`;
  }
  return null;
}

export async function GET(req: NextRequest) {
  const input = req.nextUrl.searchParams.get("uri") ?? req.nextUrl.searchParams.get("url") ?? "";
  const spotifyUrl = toSpotifyUrl(input);
  if (!spotifyUrl) {
    return NextResponse.json({ error: "Invalid Spotify URI or URL" }, { status: 400 });
  }

  try {
    const res = await fetch(
      `https://open.spotify.com/oembed?url=${encodeURIComponent(spotifyUrl)}`,
      { next: { revalidate: 3600 } }
    );
    if (!res.ok) {
      return NextResponse.json({ title: null, thumbnailUrl: null }, { status: 200 });
    }
    const data = (await res.json()) as { title?: string; thumbnail_url?: string };
    return NextResponse.json({
      title: data.title ?? null,
      thumbnailUrl: data.thumbnail_url ?? null,
    });
  } catch {
    return NextResponse.json({ title: null, thumbnailUrl: null }, { status: 200 });
  }
}
