import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  createSessionToken,
  getCookieOptions,
  validateCredentials
} from "@/lib/auth";

export async function POST(request) {
  try {
    const body = await request.json();
    const username = body?.username || "";
    const password = body?.password || "";

    if (!validateCredentials(username, password)) {
      return NextResponse.json(
        { error: "Invalid username or password." },
        { status: 401 }
      );
    }

    const cleanUser = String(username).trim() || "minhaz";
    const token = createSessionToken(cleanUser);
    const response = NextResponse.json({
      ok: true,
      user: { username: cleanUser }
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, getCookieOptions(request));
    return response;
  } catch {
    return NextResponse.json({ error: "Invalid login payload." }, { status: 400 });
  }
}
