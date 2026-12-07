import AddToWatchlist from "@/app/components/AddToWatchlist";
import CreateReview from "@/app/components/CreateReview";
import Image from "next/image";
import { notFound } from "next/navigation";
import { createClient } from "../../utils/supabase/server";
import { cookies } from "next/headers";
const IMG_BASE = "https://image.tmdb.org/t/p/w342";

export default async function MoviePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const res = await fetch(`https://api.themoviedb.org/3/movie/${id}`, {
    headers: { Authorization: `Bearer ${process.env.TMDB_READ_ACCESS_TOKEN}` },
    next: { revalidate: 3600 },
  });
  if (!res.ok) notFound();
  const movie = await res.json();
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const { error } = await supabase
  .from("TMDBID")
  .upsert({ TMDBID: movie.id }, { onConflict: "TMDBID", ignoreDuplicates: true });
if (error) console.error("TMDBID upsert failed:", error);
  return (
    <div style={{ maxWidth: 800, margin: "3rem auto", padding: "0 1rem", display: "flex", gap: 24 }}>
      {movie.poster_path && (
        <Image src={IMG_BASE + movie.poster_path} alt={movie.title} width={228} height={342} />
      )}
      <div>
        <h1>{movie.title} ({movie.release_date?.slice(0, 4)})</h1>
        <p>⭐ {movie.vote_average?.toFixed(1)} / 10 · {movie.runtime} min</p>
        <p>{movie.genres?.map((g: { name: string }) => g.name).join(", ")}</p>
        <p>{movie.overview}</p>
        <AddToWatchlist id={movie.id}/>
        <CreateReview id={movie.id}/>
      </div>
    </div>
  );
}