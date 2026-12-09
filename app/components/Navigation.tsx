"use client";

import Link from "next/link";
import { useAuth } from "./auth/AuthContext";

export default function Navigation() {
  const { user, loading } = useAuth();

  return (
    <header className="border-b border-border bg-navigation">
      <nav aria-label="Main navigation" className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-4 sm:px-6">
        <Link href="/" className="mr-2 text-2xl font-bold tracking-tight text-primary">Qued</Link>
        <div className="flex flex-1 flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium text-text-secondary">
          <Link href="/" className="hover:text-primary">Home</Link>
          <Link href="/search" className="hover:text-primary">Search</Link>
          <Link href="/account/watchlist" className="hover:text-primary">Watchlists</Link>
          <Link href="/account" className="hover:text-primary">Profile</Link>
        </div>
        {!loading && (
          <Link
            href="/sign-in"
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
          >
            {user ? "Account / sign out" : "Sign in"}
          </Link>
        )}
      </nav>
    </header>
  );
}
