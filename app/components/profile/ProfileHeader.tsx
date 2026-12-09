import type { ProfileData } from "./types";

interface ProfileHeaderProps {
  profile: ProfileData;
  onEdit: () => void;
  isEditing: boolean;
}

export default function ProfileHeader({
  profile,
  onEdit,
  isEditing,
}: ProfileHeaderProps) {
  const initials = profile.displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-surface">
      <div className="h-24 bg-linear-to-r from-navigation via-surface-elevated to-primary/25 sm:h-32" />
      <div className="px-5 pb-6 sm:px-8 sm:pb-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div
            aria-hidden="true"
            className="relative -mt-10 flex h-20 w-20 items-center justify-center rounded-full border-4 border-surface bg-surface-elevated text-2xl font-bold text-primary sm:-mt-12 sm:h-24 sm:w-24 sm:text-3xl"
          >
            {initials}
          </div>
          <button
            type="button"
            onClick={onEdit}
            disabled={isEditing}
            className="rounded-lg border border-border-strong bg-surface-elevated px-4 py-2.5 text-sm font-semibold transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-primary"
          >
            Edit profile
          </button>
        </div>
        <h1 className="mt-4 wrap-break-word text-3xl font-bold sm:text-4xl">
          {profile.displayName}
        </h1>
        <p className="mt-1 wrap-break-word text-sm text-text-muted">
          {profile.username ? `@${profile.username}` : "No username selected"}
        </p>
        <p className="mt-4 max-w-2xl whitespace-pre-wrap wrap-break-word leading-relaxed text-text-secondary">
          {profile.biography || "No biography added yet."}
        </p>
      </div>
    </section>
  );
}
