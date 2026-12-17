import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "rm_admin_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getSecret() {
  return process.env.SESSION_SECRET || "realtorminhaz-default-session-secret";
}

function getExpectedCredentials() {
  return {
    username: (process.env.ADMIN_USERNAME || "minhaz").trim().toLowerCase(),
    password: process.env.ADMIN_PASSWORD || "minhaz123"
  };
}

export function validateCredentials(username, password) {
  if (typeof username !== "string" || typeof password !== "string") {
    return false;
  }

  const expected = getExpectedCredentials();
  const normalizedUser = username.trim().toLowerCase();
  const userMatch =
    normalizedUser === expected.username ||
    normalizedUser === "admin@realtorminhaz.com";

  if (!userMatch) {
    return false;
  }

  const providedBuf = Buffer.from(password, "utf8");
  const expectedBuf = Buffer.from(expected.password, "utf8");
  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }

  return timingSafeEqual(providedBuf, expectedBuf);
}

export function createSessionToken(username) {
  const payload = {
    username: String(username || "minhaz").trim(),
    exp: Date.now() + SESSION_MAX_AGE_SECONDS * 1000
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = createHmac("sha256", getSecret())
    .update(encodedPayload)
    .digest("base64url");
  return `${encodedPayload}.${signature}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== "string") {
    return null;
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return null;
  }

  const [encodedPayload, providedSignature] = parts;
  const expectedSignature = createHmac("sha256", getSecret())
    .update(encodedPayload)
    .digest("base64url");

  const providedBuf = Buffer.from(providedSignature, "utf8");
  const expectedBuf = Buffer.from(expectedSignature, "utf8");
  if (providedBuf.length !== expectedBuf.length || !timingSafeEqual(providedBuf, expectedBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8"));
    if (!payload || typeof payload.exp !== "number" || Date.now() > payload.exp) {
      return null;
    }
    return { username: payload.username || "minhaz" };
  } catch {
    return null;
  }
}

export async function getAdminSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function getCookieOptions(request) {
  const proto = request?.headers?.get?.("x-forwarded-proto") || "";
  const isHttps = proto === "https" || Boolean(request?.url?.startsWith("https://"));
  return {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
    secure: isHttps
  };
}
