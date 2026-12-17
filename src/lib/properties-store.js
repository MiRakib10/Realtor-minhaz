import crypto from "crypto";
import { createSupabasePublicClient } from "@/lib/supabase/server";

export function formatPriceDisplay(price, status, customDisplay) {
  if (typeof customDisplay === "string" && customDisplay.trim()) {
    return customDisplay.trim();
  }
  const formatted = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  }).format(Math.max(0, Number(price) || 0));
  return status === "rent" ? `${formatted}/mo` : formatted;
}

function normalizeAmenities(input) {
  if (Array.isArray(input)) {
    return input.map((v) => String(v).trim()).filter(Boolean);
  }
  if (typeof input === "string") {
    return input
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean);
  }
  return [];
}

function mapRowToProperty(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    status: row.status,
    statusLabel: row.status_label,
    type: row.type,
    price: Number(row.price) || 0,
    priceDisplay: row.price_display,
    location: row.location,
    beds: Number(row.beds) || 0,
    baths: Number(row.baths) || 0,
    sqft: Number(row.sqft) || 0,
    yearBuilt: Number(row.year_built) || new Date().getFullYear(),
    featured: Boolean(row.featured),
    badge: row.badge || "",
    image: row.image,
    summary: row.summary || "",
    description: row.description || "",
    amenities: Array.isArray(row.amenities) ? row.amenities : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function buildDbRow(payload, existing = null) {
  const status = payload.status === "rent" ? "rent" : "sale";
  const price = Math.max(0, Number(payload.price) || 0);
  const title = String(payload.title || existing?.title || "").trim();
  const type = String(payload.type || existing?.type || "House").trim();
  const location = String(payload.location || existing?.location || "").trim();
  const description = String(payload.description || existing?.description || "").trim();
  const summaryInput = String(payload.summary || "").trim();
  const summary =
    summaryInput ||
    (description.length > 140 ? `${description.slice(0, 137)}...` : description);

  const image =
    String(payload.image || "").trim() ||
    existing?.image ||
    "/images/prop-villa.png";

  const amenities =
    payload.amenities !== undefined
      ? normalizeAmenities(payload.amenities)
      : existing?.amenities || [];

  return {
    id: existing?.id || `rm-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`,
    title,
    status,
    status_label: status === "rent" ? "For Rent" : "For Sale",
    type,
    price,
    price_display: formatPriceDisplay(price, status, payload.priceDisplay),
    location,
    beds: Math.max(0, Math.round(Number(payload.beds) || 0)),
    baths: Math.max(0, Number(payload.baths) || 0),
    sqft: Math.max(0, Math.round(Number(payload.sqft) || 0)),
    year_built: Number(payload.yearBuilt) || new Date().getFullYear(),
    featured: Boolean(payload.featured),
    badge:
      String(payload.badge || "").trim() ||
      (status === "rent" ? "New Lease" : "New Listing"),
    image,
    summary,
    description,
    amenities: amenities.length > 0 ? amenities : ["Verified by Minhaz"],
    updated_at: new Date().toISOString()
  };
}

export async function getAllProperties(supabaseClient = null) {
  const supabase = supabaseClient || createSupabasePublicClient();
  const { data, error } = await supabase
    .from("properties")
    .select("*")
    .order("featured", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }
  return (data || []).map(mapRowToProperty);
}

export async function createProperty(payload, supabase) {
  const row = buildDbRow(payload);
  const { data, error } = await supabase
    .from("properties")
    .insert(row)
    .select("*")
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return mapRowToProperty(data);
}

export async function updateProperty(id, payload, supabase) {
  const { data: existingRow, error: fetchErr } = await supabase
    .from("properties")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (fetchErr) {
    throw new Error(fetchErr.message);
  }
  if (!existingRow) {
    return null;
  }

  const existing = mapRowToProperty(existingRow);
  const row = buildDbRow(payload, existing);
  const { id: _ignoreId, ...updateFields } = row;

  const { data, error } = await supabase
    .from("properties")
    .update(updateFields)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return mapRowToProperty(data);
}

export async function deleteProperty(id, supabase) {
  const { data, error } = await supabase
    .from("properties")
    .delete()
    .eq("id", id)
    .select("id");

  if (error) {
    throw new Error(error.message);
  }
  return Array.isArray(data) && data.length > 0;
}
