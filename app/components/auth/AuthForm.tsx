"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/app/utils/supabase/client";
import { useAuth } from "./AuthContext";

// Verify that the signed-in user can actually read their own account row.
// This also detects missing account provisioning or Data API permissions.
function AccountStatus({ userId }: { userId: string }) {
  const [status, setStatus] = useState("Checking your account...");
  useEffect(() => {
    let active = true;

    async function checkAccount() {
      try {
        const { data, error } = await createClient()
          .from("account")
          .select("id")
          .eq("id", userId)
          .maybeSingle();
        if (active) {
          setStatus(error ? "Unable to verify your account." : data
            ? "Your account is connected."
            : "Your account record is missing.");
        }
      } catch {
        if (active) setStatus("Unable to verify your account.");
      }
    }

    void checkAccount();
    return () => { active = false; };
  }, [userId]);

  return <p role="status" className="text-sm text-text-secondary">{status}</p>;
}

const inputClass = "w-full rounded-lg border border-border bg-background px-3 py-3 text-foreground focus:border-primary focus:outline-none";
const buttonClass = "w-full rounded-lg bg-primary px-4 py-3 font-semibold text-primary-foreground hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50";

export default function AuthForm() {
  const { user, loading, configured } = useAuth();
  const searchParams = useSearchParams();
  const [registering, setRegistering] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !configured) return;
    setError("");
    setMessage("");

    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    if (registering && password.length < 8) {
      setError("Choose a password with at least 8 characters.");
      return;
    }
    if (registering && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const supabase = createClient();
      if (registering) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
        });
        if (error) throw error;
        // Depending on project settings, registration may require an email
        // confirmation before Supabase returns an authenticated session.
        if (!data.session) {
          setMessage("If registration is available for this email, check your inbox for a confirmation link. Then sign in.");
          setRegistering(false);
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      }
      setPassword("");
      setConfirmPassword("");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Authentication failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    if (busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const { error } = await createClient().auth.signOut({ scope: "local" });
      if (error) throw error;
      setEmail("");
      setPassword("");
      setConfirmPassword("");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Unable to sign out.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5 rounded-2xl border border-border bg-surface p-6 sm:p-8">
      <Link href="/search" className="text-sm text-text-secondary hover:text-primary">← Back to search</Link>
      <p className="text-sm font-semibold uppercase tracking-widest text-primary">Qued</p>
      <h1 className="text-3xl font-bold">{user ? "Your account" : registering ? "Create an account" : "Sign in"}</h1>
      {!configured ? (
        <p role="alert" className="text-sm text-error">Supabase is not configured. Check the project environment variables.</p>
      ) : loading ? (
        <p role="status" className="text-text-muted">Checking your session...</p>
      ) : user ? (
        <div className="space-y-4">
          <p className="wrap-break-word text-text-secondary">Signed in as {user.email}</p>
          <AccountStatus key={user.id} userId={user.id} />
          <button type="button" disabled={busy} onClick={handleSignOut} className={buttonClass}>
            {busy ? "Please wait..." : "Sign out"}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {searchParams.get("confirmation") === "failed" && (
            <p className="text-sm text-text-secondary">The confirmation session could not be opened. Try signing in with your confirmed email, or request a new registration link if needed.</p>
          )}
          <div>
            <label htmlFor="email" className="mb-2 block text-sm font-medium">Email</label>
            <input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} className={inputClass} disabled={busy} />
          </div>
          <div>
            <label htmlFor="password" className="mb-2 block text-sm font-medium">Password</label>
            <input id="password" type="password" autoComplete={registering ? "new-password" : "current-password"} required value={password} onChange={(event) => setPassword(event.target.value)} className={inputClass} disabled={busy} />
          </div>
          {registering && (
            <div>
              <label htmlFor="confirm-password" className="mb-2 block text-sm font-medium">Confirm password</label>
              <input id="confirm-password" type="password" autoComplete="new-password" required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className={inputClass} disabled={busy} />
              <p className="mt-2 text-xs text-text-muted">At least 8 characters.</p>
            </div>
          )}
          <button type="submit" disabled={busy} className={buttonClass}>
            {busy ? "Please wait..." : registering ? "Create account" : "Sign in"}
          </button>
          <button type="button" disabled={busy} className="text-sm text-primary hover:underline disabled:opacity-50" onClick={() => {
            setRegistering(!registering);
            setPassword("");
            setConfirmPassword("");
            setError("");
            setMessage("");
          }}>
            {registering ? "Already have an account? Sign in" : "New to Qued? Create an account"}
          </button>
        </form>
      )}
      {error && <p role="alert" className="rounded-lg border border-error/40 bg-error/10 p-3 text-sm text-error">{error}</p>}
      {message && <p role="status" className="rounded-lg border border-primary/30 bg-primary/10 p-3 text-sm text-text-secondary">{message}</p>}
    </div>
  );
}
