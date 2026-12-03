"use client";

import { useState } from "react";
import Link from "next/link";
import ProfileHeader from "./ProfileHeader";
import ProfileForm from "./ProfileForm";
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
        <section className="space-y-4">
          <div className="border-l-4 border-primary pl-4">
            <h2 className="text-2xl font-bold">Your viewing journal</h2>
            <p className="mt-1 text-sm text-text-muted">A home for your favourite titles, activity and reviews.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { title: "Favourites", description: "Keep the movies and TV shows you love in one place." },
              { title: "Viewing activity", description: "Explore what you have watched and your viewing habits." },
              { title: "Your reviews", description: "Revisit your ratings and thoughts on the titles you have watched." },
            ].map((section) => (
              <article key={section.title} className="rounded-xl border border-border bg-surface p-5">
                <h3 className="font-semibold">{section.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-text-muted">{section.description}</p>
                <p className="mt-4 text-xs text-primary">Not connected yet</p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
