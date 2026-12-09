import type { Metadata } from "next";
import Image from "next/image";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navigation from "./components/Navigation";
import { AuthProvider } from "@/app/components/auth/AuthContext";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Qued | Movie & TV Tracker",
  description:
    "Discover movies and TV shows, track your watchlist, and share your ratings.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AuthProvider>
          <Navigation />

          {children}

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
                    className="h-auto w-16"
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
        </AuthProvider>
      </body>
    </html>
  );
}