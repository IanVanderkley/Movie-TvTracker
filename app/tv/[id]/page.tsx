import { Suspense } from "react";
import TvDetails from "@/app/components/details/TvDetails";

interface TvPageProps {
  params: Promise<{ id: string }>;
}

export default function TvPage({ params }: TvPageProps) {
  // Resolve route parameters inside Suspense for partial prerendering.
  return (
    <Suspense fallback={<main className="min-h-screen p-10">Loading TV show...</main>}>
      <TvPageContent params={params} />
    </Suspense>
  );
}

async function TvPageContent({ params }: TvPageProps) {
  const { id } = await params;
  return <TvDetails key={id} id={id} />;
}
