import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createClient } from "@/app/utils/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");

  // Exchange the email confirmation code for a cookie-backed session.
  // Redirect only to our own sign-in page, never to a user-supplied URL.
  if (code) {
    try {
      const supabase = createClient(await cookies());
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        const response = NextResponse.redirect(new URL("/sign-in", url.origin));
        response.headers.set("Cache-Control", "no-store");
        return response;
      }
    } catch {
      // A missing or expired code can be recovered by signing in again.
    }
  }

  const response = NextResponse.redirect(new URL("/sign-in?confirmation=failed", url.origin));
  response.headers.set("Cache-Control", "no-store");
  return response;
}
