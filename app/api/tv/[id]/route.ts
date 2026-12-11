import { NextResponse } from "next/server";
import { mockTvShows } from "@/app/data/mockTvShows";

interface RouteProps {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, { params }: RouteProps) {
  const { id } = await params;

  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) {
    return NextResponse.json({ error: "Invalid TV show ID." }, { status: 400 });
  }

  // Restrict sample metadata to development; production always uses TMDB.
  const useMockData =
    process.env.NODE_ENV === "development" &&
    process.env.USE_MOCK_TMDB === "true";

  if (useMockData) {
    const show = mockTvShows.find((show) => show.id === Number(id));
    if (!show) {
      return NextResponse.json({ error: "TV show not found." }, { status: 404 });
    }
    return NextResponse.json({ show, isDemo: true });
  }

  const token = process.env.TMDB_READ_ACCESS_TOKEN;
  if (!token) {
    return NextResponse.json({ error: "TMDB access token is not configured." }, { status: 500 });
  }

  try {
    const response = await fetch(
      `https://api.themoviedb.org/3/tv/${id}?append_to_response=credits`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
        next: { revalidate: 3600 },
      }
    );

    if (response.status === 404) {
      return NextResponse.json({ error: "TV show not found." }, { status: 404 });
    }
    if (!response.ok) {
      return NextResponse.json({ error: "Unable to retrieve TV show details." }, { status: 502 });
    }

    const show = await response.json();
    return NextResponse.json({ show, isDemo: false });
  } catch (error) {
    console.error("TV show request failed:", error);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}
