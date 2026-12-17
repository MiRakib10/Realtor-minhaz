import crypto from "crypto";
import { createSupabasePublicClient } from "@/lib/supabase/server";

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

function mapRowToInquiry(row) {
  if (!row) return null;
  return {
    id: row.id,
    inquiryType: row.inquiry_type,
    name: row.name,
    phone: row.phone || "",
    email: row.email || "",
    budget: row.budget || "",
    address: row.address || "",
    propertyLocation: row.property_location || "",
    ipAddress: row.ip_address || "",
    ipLocation: row.ip_location || null,
    device: row.device || "",
    sourceUrl: row.source_url || "",
    status: row.status || "New",
    message: row.message || "",
    propertyTitle: row.property_title || "",
    preferredDate: row.preferred_date || "",
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export async function getAllInquiries(supabase) {
  const { data, error } = await supabase
    .from("inquiries")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }
  return (data || []).map(mapRowToInquiry);
}

export async function createInquiry(payload) {
  const supabase = createSupabasePublicClient();
  const id = `inq-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`;
  const row = {
    id,
    inquiry_type: String(payload.inquiryType || "General Question").trim(),
    name: String(payload.name || "").trim(),
    phone: String(payload.phone || "").trim(),
    email: String(payload.email || "").trim(),
    budget: String(payload.budget || "").trim(),
    address: String(payload.address || "").trim(),
    property_location: String(payload.propertyLocation || "").trim(),
    ip_address: String(payload.ipAddress || "").trim(),
    ip_location: normalizeIpLocation(payload.ipLocation),
    device: String(payload.device || "").trim(),
    source_url: String(payload.sourceUrl || "").trim(),
    status: VALID_STATUSES.includes(payload.status) ? payload.status : "New",
    message: String(payload.message || "").trim(),
    property_title: String(payload.propertyTitle || "").trim(),
    preferred_date: String(payload.preferredDate || "").trim()
  };

  // Insert without .select() so anon visitors never need SELECT permissions on inquiries
  const { error } = await supabase.from("inquiries").insert(row);
  if (error) {
    throw new Error(error.message);
  }
  return { id };
}

export async function updateInquiryStatus(id, status, supabase) {
  if (!VALID_STATUSES.includes(status)) {
    return { error: "Invalid status." };
  }
  const { data, error } = await supabase
    .from("inquiries")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }
  if (!data) {
    return null;
  }
  return mapRowToInquiry(data);
}

export async function deleteInquiry(id, supabase) {
  const { data, error } = await supabase
    .from("inquiries")
    .delete()
    .eq("id", id)
    .select("id");

  if (error) {
    throw new Error(error.message);
  }
  return Array.isArray(data) && data.length > 0;
}
