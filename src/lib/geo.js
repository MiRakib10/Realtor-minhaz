/**
 * Server-side silent IP geolocation & device helper.
 * Never prompts the visitor's browser for permission.
 */

export function extractClientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  let raw = "";
  if (forwarded) {
    raw = forwarded.split(",")[0]?.trim() || "";
  }
  if (!raw) {
    raw = request.headers.get("cf-connecting-ip")?.trim() || "";
  }
  if (!raw) {
    raw = request.headers.get("x-real-ip")?.trim() || "";
  }
  if (!raw) {
    raw = "127.0.0.1";
  }

  if (raw.startsWith("::ffff:")) {
    raw = raw.slice(7);
  }
  return raw;
}

export function isPrivateOrLoopbackIp(ip) {
  if (!ip) return true;
  const normalized = ip.trim().toLowerCase();
  if (
    normalized === "::1" ||
    normalized === "localhost" ||
    normalized.startsWith("127.") ||
    normalized.startsWith("10.") ||
    normalized.startsWith("192.168.") ||
    normalized.startsWith("fc00:") ||
    normalized.startsWith("fd00:") ||
    normalized.startsWith("fe80:")
  ) {
    return true;
  }

  const match172 = /^172\.(\d{1,3})\./.exec(normalized);
  if (match172) {
    const secondOctet = Number(match172[1]);
    if (secondOctet >= 16 && secondOctet <= 31) return true;
  }
  return false;
}

export function parseDeviceSummary(userAgent) {
  const ua = String(userAgent || "");
  if (!ua) return "";

  let browser = "Browser";
  if (ua.includes("Edg/")) browser = "Edge";
  else if (ua.includes("Chrome/") && !ua.includes("Chromium")) browser = "Chrome";
  else if (ua.includes("Firefox/")) browser = "Firefox";
  else if (ua.includes("Safari/") && !ua.includes("Chrome/")) browser = "Safari";

  let os = "";
  if (ua.includes("iPhone") || ua.includes("iPad")) os = "iOS";
  else if (ua.includes("Android")) os = "Android";
  else if (ua.includes("Mac OS X") || ua.includes("Macintosh")) os = "macOS";
  else if (ua.includes("Windows")) os = "Windows";
  else if (ua.includes("Linux")) os = "Linux";

  return os ? `${browser} on ${os}` : browser;
}

function safeDecode(val) {
  if (!val) return "";
  try {
    return decodeURIComponent(val).trim();
  } catch {
    return String(val).trim();
  }
}

function buildLocationSummary({ city, region, country, isLocal }) {
  const parts = [city, region, country].filter(Boolean);
  if (parts.length > 0) return parts.join(", ");
  return isLocal ? "Local Network (Offline)" : "Location unavailable";
}

function parseNumberOrNull(val) {
  const num = Number(val);
  return Number.isFinite(num) && val !== "" && val !== null && val !== undefined
    ? num
    : null;
}

function readProxyGeoHeaders(request, rawIp) {
  const headers = request.headers;
  const city = safeDecode(headers.get("x-vercel-ip-city") || headers.get("cf-ipcity"));
  const region = safeDecode(
    headers.get("x-vercel-ip-country-region") || headers.get("cf-region")
  );
  const country = safeDecode(
    headers.get("x-vercel-ip-country") || headers.get("cf-ipcountry")
  );

  if (!city && !region && !country) {
    return null;
  }

  const latitude = parseNumberOrNull(
    headers.get("x-vercel-ip-latitude") || headers.get("cf-iplatitude")
  );
  const longitude = parseNumberOrNull(
    headers.get("x-vercel-ip-longitude") || headers.get("cf-iplongitude")
  );
  const timezone = safeDecode(
    headers.get("x-vercel-ip-timezone") || headers.get("cf-timezone")
  );

  return {
    ip: rawIp,
    city,
    region,
    country,
    postal: "",
    isp: "",
    timezone,
    latitude,
    longitude,
    summary: buildLocationSummary({ city, region, country, isLocal: false })
  };
}

export async function resolveIpLocation(request, rawIp) {
  const proxyGeo = readProxyGeoHeaders(request, rawIp);
  if (proxyGeo) {
    return proxyGeo;
  }

  const isLocal = isPrivateOrLoopbackIp(rawIp);
  const endpoint = isLocal
    ? "https://ipwho.is/"
    : `https://ipwho.is/${encodeURIComponent(rawIp)}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);

  try {
    const res = await fetch(endpoint, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      cache: "no-store"
    });
    if (!res.ok) {
      throw new Error(`Geo lookup status ${res.status}`);
    }
    const data = await res.json();
    if (!data || data.success === false) {
      throw new Error("Geo lookup unsuccessful");
    }

    const city = String(data.city || "").trim();
    const region = String(data.region || data.region_code || "").trim();
    const country = String(data.country || data.country_code || "").trim();
    const postal = String(data.postal || "").trim();
    const isp = String(data.connection?.isp || data.connection?.org || "").trim();
    const timezone = String(data.timezone?.id || "").trim();
    const latitude = parseNumberOrNull(data.latitude);
    const longitude = parseNumberOrNull(data.longitude);
    const resolvedIp = String(data.ip || rawIp).trim();

    return {
      ip: resolvedIp,
      city,
      region,
      country,
      postal,
      isp,
      timezone,
      latitude,
      longitude,
      summary: buildLocationSummary({ city, region, country, isLocal })
    };
  } catch {
    return {
      ip: rawIp,
      city: "",
      region: "",
      country: "",
      postal: "",
      isp: "",
      timezone: "",
      latitude: null,
      longitude: null,
      summary: buildLocationSummary({ city: "", region: "", country: "", isLocal })
    };
  } finally {
    clearTimeout(timer);
  }
}
