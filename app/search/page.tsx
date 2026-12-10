import { Suspense } from "react";
import MovieSearch from "../components/MovieSearch";

export default function SearchPage() {
  return (
    <Suspense fallback={<main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10"><p role="status" className="text-text-muted">Loading search...</p></main>}>
      <MovieSearch />
    </Suspense>
  );
}
