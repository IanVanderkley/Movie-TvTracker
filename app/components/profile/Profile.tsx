"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/app/components/auth/AuthContext";
import { createClient } from "@/app/utils/supabase/client";
import ProfileHeader from "./ProfileHeader";
import ProfileForm from "./ProfileForm";
import ProfileJournal from "./ProfileJournal";
import type { ProfileData } from "./types";

interface AccountRecord {
  display_name: string;
  username: string | null;
  biography: string;
}

function toProfile(account: AccountRecord): ProfileData {
  return {
    displayName: account.display_name,
    username: account.username ?? "",
    biography: account.biography,
  };
}

function ProfileStatus({ message, showSignIn = false }: {
  message: string;
  showSignIn?: boolean;
}) {
  return (
    <main className="min-h-screen bg-background px-6 py-12 text-foreground">
      <div className="mx-auto max-w-3xl rounded-xl border border-border bg-surface p-8">
        <h1 className="text-3xl font-bold">My profile</h1>
        <p role="status" className="mt-3 text-text-secondary">{message}</p>
        <Link href={showSignIn ? "/sign-in" : "/search"} className="mt-6 inline-block text-primary hover:underline">
          {showSignIn ? "Sign in" : "Back to search"}
        </Link>
      </div>
    </main>
  );
}

function AccountProfile({ userId }: { userId: string }) {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const { data, error } = await createClient()
          .from("account")
          .select("display_name, username, biography")
          .eq("id", userId)
          .single();

        if (!active) return;
        if (error || !data) {
          setError("Unable to load your profile. Please try again.");
          return;
        }
        setProfile(toProfile(data));
      } catch {
        if (active) setError("Unable to load your profile. Please try again.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadProfile();
    return () => { active = false; };
  }, [userId]);

  async function handleSave(updatedProfile: ProfileData) {
    // Use the saved record to confirm that the account update succeeded.
    const { data, error } = await createClient()
      .from("account")
      .update({
        display_name: updatedProfile.displayName,
        username: updatedProfile.username || null,
        biography: updatedProfile.biography,
      })
      .eq("id", userId)
      .select("display_name, username, biography")
      .single();

    if (error?.code === "23505") {
      throw new Error("That username is already taken. Choose another username.");
    }
    if (error || !data) {
      throw new Error("Unable to save your profile. Please try again.");
    }

    setProfile(toProfile(data));
    setIsEditing(false);
    setMessage("Profile updated successfully.");
  }

  if (loading) return <ProfileStatus message="Loading your profile..." />;
  if (error || !profile) return <ProfileStatus message={error || "Profile unavailable."} />;

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
        <div>
          <div className="flex flex-wrap gap-4 text-sm">
            <Link href="/search" className="text-text-secondary transition hover:text-primary">← Back to search</Link>
            <Link href="/account/watchlist" className="text-primary hover:underline">My watchlist</Link>
          </div>
          <p className="mt-6 text-xs font-semibold uppercase tracking-widest text-primary">Your cinematic journal</p>
          <p className="mt-1 text-sm text-text-muted">Manage your personal profile and viewing identity.</p>
        </div>
        <ProfileHeader profile={profile} onEdit={() => { setMessage(""); setIsEditing(true); }} isEditing={isEditing} />
        {message && (
          <p role="status" className="rounded-lg border border-success/30 bg-success/10 p-3 text-sm text-success">{message}</p>
        )}
        {isEditing && <ProfileForm profile={profile} onSave={handleSave} onCancel={() => setIsEditing(false)} />}
        <ProfileJournal userId={userId} />
      </div>
    </main>
  );
}

export default function Profile() {
  const { user, loading, configured } = useAuth();

  if (!configured) return <ProfileStatus message="Account services are unavailable." />;
  if (loading) return <ProfileStatus message="Checking your session..." />;
  if (!user) return <ProfileStatus message="Sign in to view and manage your profile." showSignIn />;

  // Remount the profile when the account changes to avoid retaining another user's data.
  return <AccountProfile key={user.id} userId={user.id} />;
}
