import { NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, getCookieOptions } from "@/lib/auth";

export async function POST(request) {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    ...getCookieOptions(request),
    maxAge: 0
  });
  return response;
}
