import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import CreditsFooter from "./components/CreditsFooter";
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
          {/* Allow the page to prerender while navigation resolves the current URL. */}
          <Suspense
            fallback={
              <header className="min-h-16 border-b border-border bg-navigation" />
            }
          >
            <Navigation />
          </Suspense>

          {children}

          <CreditsFooter />
        </AuthProvider>
      </body>
    </html>
  );
}