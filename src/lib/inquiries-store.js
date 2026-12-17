import fs from "fs/promises";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data");
const INQUIRIES_FILE = path.join(DATA_DIR, "inquiries.json");

async function ensureStore() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(INQUIRIES_FILE);
  } catch {
    await fs.writeFile(INQUIRIES_FILE, "[]", "utf8");
  }
}

export async function getAllInquiries() {
  await ensureStore();
  const raw = await fs.readFile(INQUIRIES_FILE, "utf8");
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? parsed : [];
}

const VALID_STATUSES = ["New", "Contacted", "Scheduled", "Closed"];

function normalizeIpLocation(geo) {
  if (!geo || typeof geo !== "object") return null;
  return {
    city: String(geo.city || "").trim(),
    region: String(geo.region || "").trim(),
    country: String(geo.country || "").trim(),
    postal: String(geo.postal || "").trim(),
    isp: String(geo.isp || "").trim(),
    timezone: String(geo.timezone || "").trim(),
    latitude: typeof geo.latitude === "number" ? geo.latitude : null,
    longitude: typeof geo.longitude === "number" ? geo.longitude : null,
    summary: String(geo.summary || "").trim()
  };
}

export async function createInquiry(payload) {
  const inquiries = await getAllInquiries();
  const record = {
    id: `inq-${Date.now()}`,
    inquiryType: String(payload.inquiryType || "General Question").trim(),
    name: String(payload.name || "").trim(),
    phone: String(payload.phone || "").trim(),
    email: String(payload.email || "").trim(),
    budget: String(payload.budget || "").trim(),
    address: String(payload.address || "").trim(),
    propertyLocation: String(payload.propertyLocation || "").trim(),
    ipAddress: String(payload.ipAddress || "").trim(),
    ipLocation: normalizeIpLocation(payload.ipLocation),
    device: String(payload.device || "").trim(),
    sourceUrl: String(payload.sourceUrl || "").trim(),
    status: VALID_STATUSES.includes(payload.status) ? payload.status : "New",
    message: String(payload.message || "").trim(),
    propertyTitle: String(payload.propertyTitle || "").trim(),
    preferredDate: String(payload.preferredDate || "").trim(),
    createdAt: new Date().toISOString()
  };
  inquiries.unshift(record);
  await fs.writeFile(INQUIRIES_FILE, JSON.stringify(inquiries, null, 2), "utf8");
  return record;
}

export async function updateInquiryStatus(id, status) {
  if (!VALID_STATUSES.includes(status)) {
    return { error: "Invalid status." };
  }
  const inquiries = await getAllInquiries();
  const index = inquiries.findIndex((item) => item.id === id);
  if (index === -1) {
    return null;
  }
  inquiries[index] = {
    ...inquiries[index],
    status,
    updatedAt: new Date().toISOString()
  };
  await fs.writeFile(INQUIRIES_FILE, JSON.stringify(inquiries, null, 2), "utf8");
  return inquiries[index];
}

export async function deleteInquiry(id) {
  const inquiries = await getAllInquiries();
  const next = inquiries.filter((item) => item.id !== id);
  if (next.length === inquiries.length) {
    return false;
  }
  await fs.writeFile(INQUIRIES_FILE, JSON.stringify(next, null, 2), "utf8");
  return true;
}
