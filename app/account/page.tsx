import Link from "next/link";
import Profile from "@/app/components/profile/Profile";

export default function AccountPage() {
  if (process.env.NODE_ENV === "development") {
    return <Profile />;
  }

  return (
    <main className="min-h-screen bg-background px-6 py-12 text-foreground">
      <div className="mx-auto max-w-3xl rounded-xl border border-border bg-surface p-8">
        <h1 className="text-3xl font-bold">My profile</h1>
        <p className="mt-3 text-text-secondary">
          Account profiles are not connected to the database yet.
        </p>
        <Link href="/search" className="mt-6 inline-block text-primary hover:underline">
          Back to search
        </Link>
      </div>
    </main>
  );
}
