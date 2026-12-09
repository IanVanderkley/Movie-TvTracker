import { Suspense } from "react";
import MovieDetails from "@/app/components/details/MovieDetails";

interface MoviePageProps {
  params: Promise<{ id: string }>;
}

export default function MoviePage({
  params,
}: MoviePageProps) {
  // Resolve route parameters inside Suspense for partial prerendering.
  return (
    <Suspense
      fallback={
        <main className="min-h-screen p-10">
          <p>Loading movie...</p>
        </main>
      }
    >
      <MoviePageContent params={params} />
    </Suspense>
  );
}

async function MoviePageContent({
  params,
}: MoviePageProps) {
  const { id } = await params;

  return <MovieDetails key={id} id={id} />;
}
