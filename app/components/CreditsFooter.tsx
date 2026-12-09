import Image from "next/image";

export default function CreditsFooter() {
  return (
    <footer className="mt-auto border-t border-border bg-navigation px-6 py-6">
      <section
        aria-label="Credits"
        className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6"
      >
        <div>
          <p className="text-lg font-bold text-primary">
            Qued
          </p>
          <p className="text-sm text-text-muted">
            Discover. Watch. Review.
          </p>
        </div>

        <div className="max-w-md space-y-2">
          <h2 className="text-sm font-semibold">
            Credits
          </h2>

          <a
            href="https://www.themoviedb.org"
            target="_blank"
            rel="noopener noreferrer"
          >
            <Image
              src="/blue_square_1-5bdc75aaebeb75dc7ae79426ddd9be3b2be1e342510f8202baf6bffa71d7f5c4.svg"
              alt="The Movie Database (TMDB)"
              width={64}
              height={64}
              style={{ width: "64px", height: "auto" }}
              unoptimized
            />
          </a>

          <p className="text-xs text-text-muted">
            This product uses the TMDB API but is not
            endorsed or certified by TMDB.
          </p>
        </div>
      </section>
    </footer>
  );
}