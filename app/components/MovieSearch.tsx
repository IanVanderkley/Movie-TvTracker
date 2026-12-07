'use client';

import { useState } from "react";
import AddToWatchlistButton from "./AddToWatchlist";
import CreateReviewButton from "./CreateReview";
import Link from "next/link";
import Image from "next/image";
const IMG_BASE = "https://image.tmdb.org/t/p/w185";

interface Movie {
  id: number;
  title: string;
  overview: string;
  release_date?: string;
  poster_path?: string | null;
  vote_average?: number;
}
export default function MovieSearch() {
    const [movies,setMovies] = useState<Movie[]>([]);
    const [query,setQuery] = useState("");
    const [loading,setLoading] = useState(false);
    const [error,setError] = useState<string | null>(null);

    async function searchHandler(e: React.SubmitEvent) {
        e.preventDefault();
        if (!query.trim()) return;
        setLoading(true);
        setError(null);
        try {
            const res = await fetch(`/api/movies?title=${encodeURIComponent(query)}`);
            if (!res.ok) throw new Error(`Request failed (${res.status})`);
            const data = await res.json();
            setMovies(data.results);
        }catch (err) {
            setError(err instanceof Error ? err.message : "Something went wrong");
            setMovies([]);
        } finally {
            setLoading(false)
        }
    }

    return (
        <div style={{ maxWidth: 640, margin: "3rem auto", padding: "0 1rem" }}>
            <h1>Search Movies</h1>
            <form onSubmit={searchHandler} style={{ display: "flex", gap: 8 }}>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Blade Runner"
          style={{ flex: 1, padding: 8 }}
        />
        <button type="submit" disabled={loading}>
          {loading ? "Searching…" : "Search"}
        </button>
        </form>
        {error && <p style={{ color: "crimson" }}>{error}</p>}
        <ul>
        {movies.map((movie) => (
          <li key={movie.id} style={{ display: "flex", gap: 12, marginBottom: 16 }}>
            {movie.poster_path ? (
                <Image src={IMG_BASE + movie.poster_path} alt={movie.title} width={92} height={138} />
                ) : (
                <div style={{ width: 92, height: 138, background: "#333" }} />
                )}
            <div>
                <Link href={`/movie/${movie.id}`}>
                    <strong>{movie.title}</strong>
                </Link>
            {movie.release_date ? ` (${movie.release_date.slice(0, 4)})` : ""}
            <div>⭐ {movie.vote_average ? movie.vote_average.toFixed(1) : "N/A"} / 10</div>
  </div>
</li>
         ))}
        </ul>
        </div>
    )
}