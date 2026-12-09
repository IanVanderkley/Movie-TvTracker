import { Suspense } from "react";
import AuthForm from "@/app/components/auth/AuthForm";

export default function SignInPage() {
  return (
    <main className="min-h-screen bg-background px-4 py-12 text-foreground">
      <div className="mx-auto max-w-md">
        <Suspense fallback={<p className="text-text-muted">Loading authentication...</p>}>
          <AuthForm />
        </Suspense>
      </div>
    </main>
  );
}
