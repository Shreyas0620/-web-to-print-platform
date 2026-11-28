import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

function getPublicOrigin(request: Request): string {
  const url = new URL(request.url);
  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto") || "https";
  if (forwardedHost && !forwardedHost.includes("localhost")) {
    return `${forwardedProto}://${forwardedHost}`;
  }
  return url.origin;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const origin = getPublicOrigin(request);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const flow = searchParams.get("flow");
  const next = searchParams.get("next");
  const errorParam = searchParams.get("error_description") || searchParams.get("error");

  if (errorParam) {
    return NextResponse.redirect(
      `${origin}/verify-email?status=error&reason=${encodeURIComponent(errorParam)}`
    );
  }

  const supabase = await createClient();
  let verified = false;
  let failureReason = "Verification link is invalid or has expired.";

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      verified = true;
    } else {
      failureReason = error.message || failureReason;
    }
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });
    if (!error) {
      verified = true;
    } else {
      failureReason = error.message || failureReason;
    }
  }

  if (!verified) {
    return NextResponse.redirect(
      `${origin}/verify-email?status=error&reason=${encodeURIComponent(failureReason)}`
    );
  }

  // Password recovery keeps the session active and routes to /reset-password
  if (type === "recovery" || next === "/reset-password") {
    return NextResponse.redirect(`${origin}/reset-password`);
  }

  // Email verification flow: sign out so customer logs in manually, then show /verify-email success
  if (flow === "email_verification" || type === "signup" || type === "email" || !next) {
    await supabase.auth.signOut();
    const verifyUrl = new URL("/verify-email", origin);
    verifyUrl.searchParams.set("status", "success");
    if (next && next.startsWith("/")) {
      verifyUrl.searchParams.set("next", next);
    }
    return NextResponse.redirect(verifyUrl.toString());
  }

  const safeNext = next.startsWith("/") ? next : "/dashboard";
  return NextResponse.redirect(`${origin}${safeNext}`);
}
