import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createClient } from "@/app/utils/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");

  // Exchange the confirmation code for a session and use a fixed redirect path.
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
      // Use the confirmation failure page if the session cannot be established.
    }
  }

  const response = NextResponse.redirect(new URL("/sign-in?confirmation=failed", url.origin));
  response.headers.set("Cache-Control", "no-store");
  return response;
}
