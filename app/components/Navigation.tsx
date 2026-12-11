"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/app/utils/supabase/client";
import { useAuth } from "./auth/AuthContext";

const navItems = [
  { label: "Discover", href: "/" },
  { label: "Search", href: "/search" },
  { label: "Watchlists", href: "/account/watchlist" },
  { label: "Profile", href: "/account" },
];

// Keep the server and initial browser render consistent while React hydrates.
function subscribeToHydration() {
  return () => {};
}

function getClientSnapshot() {
  return true;
}

function getServerSnapshot() {
  return false;
}

function AccountControls({ userId, fallbackName, pathname }: {
  userId: string;
  fallbackName: string;
  pathname: string;
}) {
  const router = useRouter();
  const [accountName, setAccountName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchDisplayName() {
      try {
        const { data, error } = await createClient()
          .from("account")
          .select("display_name")
          .eq("id", userId)
          .abortSignal(controller.signal)
          .maybeSingle();

        if (!controller.signal.aborted) {
          setAccountName(!error && data?.display_name ? data.display_name : null);
        }
      } catch {
        if (!controller.signal.aborted) {
          setAccountName(null);
        }
      }
    }

    // Refresh the name on navigation so profile edits appear after leaving the page.
    void fetchDisplayName();
    return () => controller.abort();
  }, [userId, pathname]);

  async function handleSignOut() {
    if (busy) return;

    setBusy(true);
    setError("");

    try {
      const { error } = await createClient().auth.signOut({
        scope: "local",
      });

      if (error) throw error;

      // AuthContext receives the sign-out event and clears account-specific content.
      router.push("/");
    } catch {
      setError("Unable to sign out. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const displayName = accountName || fallbackName;

  const initials = displayName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "U";

  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-2.5">
        <Link
          href="/account"
          aria-label="Open your profile"
          className="flex max-w-full items-center gap-2 rounded-full border border-border bg-surface py-1 pl-1.5 pr-3 transition hover:border-border-strong"
        >
          <span
            aria-hidden="true"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground"
          >
            {initials}
          </span>

          <span className="max-w-36 truncate text-xs font-medium text-foreground">
            {displayName}
          </span>
        </Link>

        <button
          type="button"
          disabled={busy}
          onClick={handleSignOut}
          className="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text-muted transition hover:border-border-strong hover:text-foreground disabled:opacity-50"
        >
          {busy ? "Signing out..." : "Sign out"}
        </button>
      </div>

      {error && (
        <p role="alert" className="text-xs text-error">
          {error}
        </p>
      )}
    </div>
  );
}

export default function Navigation() {
  const pathname = usePathname();
  const { user, loading, configured } = useAuth();

  // Wait for hydration before displaying the browser's authentication state.
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    getClientSnapshot,
    getServerSnapshot
  );

  return (
    <header className="relative z-50 border-b border-border bg-navigation/90 backdrop-blur-md xl:sticky xl:top-0">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3.5 sm:px-6"
      >
        <Link
          href="/"
          className="flex items-center gap-2 text-lg font-bold tracking-tight text-foreground"
        >
          <span
            aria-hidden="true"
            className="flex h-6 w-6 items-center justify-center rounded bg-primary text-xs font-black text-primary-foreground"
          >
            ▶
          </span>
          Qued
        </Link>

        <div className="order-last flex w-full flex-wrap items-center gap-2 text-sm lg:order-none lg:w-auto lg:flex-1">
          {navItems.map((item) => {
            const active =
              pathname === item.href ||
              (item.href === "/search" &&
                (pathname.startsWith("/movies/") ||
                  pathname.startsWith("/tv/"))) ||
              (item.href === "/account" &&
                pathname === "/account/reviews");

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={
                  pathname === item.href ? "page" : active ? "location" : undefined
                }
                className={`rounded-full px-3.5 py-1.5 font-medium transition ${
                  active
                    ? "bg-surface-elevated text-foreground"
                    : "text-text-muted hover:text-foreground"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        <form
          action="/search"
          method="get"
          role="search"
          aria-label="Quick title search"
          className="order-last flex w-full min-w-0 items-center gap-2 rounded-lg border border-border bg-surface px-3 py-1.5 focus-within:border-primary xl:order-none xl:w-64"
        >
          <label htmlFor="navigation-search" className="sr-only">Search movies and TV shows</label>
          <input
            id="navigation-search"
            name="q"
            type="search"
            maxLength={200}
            required
            placeholder="Search titles..."
            className="min-w-0 flex-1 bg-transparent text-sm text-foreground placeholder:text-text-muted focus:outline-none"
          />
          <button type="submit" className="rounded-md bg-surface-elevated px-3 py-1.5 text-xs font-semibold text-text-secondary hover:bg-primary hover:text-primary-foreground">
            Search
          </button>
        </form>

        {!hydrated || loading ? (
          <span role="status" className="text-xs text-text-muted">
            Checking session...
          </span>
        ) : configured && user ? (
          // Reset account controls when the signed-in user changes.
          <AccountControls
            key={user.id}
            userId={user.id}
            fallbackName={user.email?.split("@")[0] || "User"}
            pathname={pathname}
          />
        ) : (
          <Link
            href="/sign-in"
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
          >
            Sign in
          </Link>
        )}
      </nav>
    </header>
  );
}
