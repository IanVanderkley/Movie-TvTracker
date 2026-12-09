import { useState, type FormEvent } from "react";
import type { ProfileData } from "./types";

interface ProfileFormProps {
  profile: ProfileData;
  onSave: (profile: ProfileData) => Promise<void>;
  onCancel: () => void;
}

export default function ProfileForm({
  profile,
  onSave,
  onCancel,
}: ProfileFormProps) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [username, setUsername] = useState(profile.username);
  const [biography, setBiography] = useState(profile.biography);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setError("");

    if (displayName.trim().length < 2 || displayName.trim().length > 40) {
      setError("Display name must contain 2 to 40 characters.");
      return;
    }

    if (username.trim() && !/^[a-zA-Z0-9_]{3,24}$/.test(username.trim())) {
      setError("Username must contain 3 to 24 letters, numbers or underscores.");
      return;
    }

    if (biography.length > 300) {
      setError("Biography cannot exceed 300 characters.");
      return;
    }

    setSaving(true);
    try {
      await onSave({
        displayName: displayName.trim(),
        username: username.trim(),
        biography: biography.trim(),
      });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Unable to save your profile.");
    } finally {
      setSaving(false);
    }
  }

  const inputClasses = "w-full rounded-lg border border-border bg-background px-4 py-3 text-foreground outline-none transition focus:border-primary focus:ring-1 focus:ring-primary";

  return (
    <form onSubmit={handleSubmit} className="space-y-5 rounded-xl border border-border bg-surface p-5 sm:p-6">
      <div>
        <h2 className="text-xl font-bold">Edit profile</h2>
        <p className="mt-1 text-sm text-text-muted">
          Make your profile feel like your own.
        </p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="profile-display-name" className="mb-2 block text-sm font-medium">Display name</label>
          <input
            id="profile-display-name"
            value={displayName}
            maxLength={40}
            disabled={saving}
            onChange={(event) => {
              setDisplayName(event.target.value);
              setError("");
            }}
            className={inputClasses}
          />
        </div>
        <div>
          <label htmlFor="profile-username" className="mb-2 block text-sm font-medium">Username</label>
          <input
            id="profile-username"
            value={username}
            maxLength={24}
            disabled={saving}
            autoCapitalize="none"
            spellCheck={false}
            aria-describedby="username-help"
            onChange={(event) => {
              setUsername(event.target.value);
              setError("");
            }}
            className={inputClasses}
          />
          <p id="username-help" className="mt-2 text-xs text-text-muted">Optional; 3–24 letters, numbers or underscores.</p>
        </div>
      </div>
      <div>
        <label htmlFor="profile-biography" className="mb-2 block text-sm font-medium">Biography</label>
        <textarea
          id="profile-biography"
          value={biography}
          maxLength={300}
          disabled={saving}
          rows={4}
          onChange={(event) => {
            setBiography(event.target.value);
            setError("");
          }}
          className={`${inputClasses} resize-y`}
          placeholder="Tell other viewers a little about yourself..."
        />
        <p className="mt-2 text-right text-xs text-text-muted">{biography.length}/300 characters</p>
      </div>
      {error && <p role="alert" className="rounded-lg border border-error/40 bg-error/10 p-3 text-sm text-error">{error}</p>}
      <div className="flex flex-wrap justify-end gap-3">
        <button type="button" disabled={saving} onClick={onCancel} className="rounded-lg border border-border px-5 py-3 text-sm font-medium hover:bg-surface-elevated">Cancel</button>
        <button type="submit" disabled={saving} className="rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover">{saving ? "Saving..." : "Save changes"}</button>
      </div>
    </form>
  );
}
