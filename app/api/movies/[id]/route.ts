import { NextResponse } from "next/server";
import { mockMovies } from "@/app/data/mockMovies";

interface RouteProps {
  params: Promise<{ id: string }>;
}

export async function GET(
  request: Request,
  { params }: RouteProps
) {
  const { id } = await params;

  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) {
    return NextResponse.json(
      { error: "Invalid movie ID." },
      { status: 400 }
    );
  }

  // Restrict sample metadata to development; production always uses TMDB.
  const useMockData =
    process.env.NODE_ENV === "development" &&
    process.env.USE_MOCK_TMDB === "true";

  if (useMockData) {
    const movie = mockMovies.find(
      (movie) => movie.id === Number(id)
    );

    if (!movie) {
      return NextResponse.json(
        { error: "Movie not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      movie,
      isDemo: true,
    });
  }

  const token = process.env.TMDB_READ_ACCESS_TOKEN;

  if (!token) {
    return NextResponse.json(
      { error: "TMDB access token is not configured." },
      { status: 500 }
    );
  }

  try {
    const response = await fetch(
      `https://api.themoviedb.org/3/movie/${id}?append_to_response=credits`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
        cache: "no-store",
      }
    );

    if (response.status === 404) {
      return NextResponse.json(
        { error: "Movie not found." },
        { status: 404 }
      );
    }

    if (!response.ok) {
      return NextResponse.json(
        { error: "Unable to retrieve movie details." },
        { status: 502 }
      );
    }

    const movie = await response.json();

    return NextResponse.json({
      movie,
      isDemo: false,
    });
  } catch (error) {
    console.error("Movie request failed:", error);

    return NextResponse.json(
      { error: "Something went wrong." },
      { status: 500 }
    );
  }
}
