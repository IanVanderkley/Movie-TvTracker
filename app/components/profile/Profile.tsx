"use client";

import { useState } from "react";
import Link from "next/link";
import ProfileHeader from "./ProfileHeader";
import ProfileForm from "./ProfileForm";
import ProfileJournal from "./ProfileJournal";
import type { ProfileData } from "./types";

const initialProfile: ProfileData = {
  displayName: "Demo User",
  username: "demouser",
  biography: "Always looking for something worth watching.",
};

export default function Profile() {
  const [profile, setProfile] = useState<ProfileData>(initialProfile);
  const [isEditing, setIsEditing] = useState(false);
  const [message, setMessage] = useState("");

  function handleEdit() {
    setMessage("");
    setIsEditing(true);
  }

  function handleSave(updatedProfile: ProfileData) {
    setProfile(updatedProfile);
    setIsEditing(false);
    setMessage("Profile updated for this session.");
  }

  function handleCancel() {
    setIsEditing(false);
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="border-b border-primary/30 bg-primary/10 px-6 py-2 text-center text-xs text-primary">
        Development mode — sample profile. Changes reset when this page reloads.
      </div>
      <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
        <div>
          <Link href="/search" className="text-sm text-text-secondary transition hover:text-primary">← Back to search</Link>
          <p className="mt-6 text-xs font-semibold uppercase tracking-widest text-primary">Your cinematic journal</p>
          <p className="mt-1 text-sm text-text-muted">Manage your personal profile and viewing identity.</p>
        </div>
        <ProfileHeader profile={profile} onEdit={handleEdit} isEditing={isEditing} />
        {message && (
          <p role="status" className="rounded-lg border border-success/30 bg-success/10 p-3 text-sm text-success">{message}</p>
        )}
        {isEditing && <ProfileForm profile={profile} onSave={handleSave} onCancel={handleCancel} />}
        <ProfileJournal />
      </div>
    </main>
  );
}
