import crypto from "crypto";
import { createSupabasePublicClient } from "@/lib/supabase/server";

export const VALID_APPOINTMENT_STATUSES = [
  "Pending",
  "Confirmed",
  "Completed",
  "Cancelled"
];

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

function mapRowToAppointment(row) {
  if (!row) return null;
  return {
    id: row.id,
    clientName: row.client_name,
    clientPhone: row.client_phone,
    clientEmail: row.client_email || "",
    clientAddress: row.client_address || "",
    appointmentDate: row.appointment_date,
    appointmentTime: row.appointment_time,
    meetingType: row.meeting_type || "In-Person Viewing",
    propertyTitle: row.property_title || "",
    notes: row.notes || "",
    status: row.status || "Pending",
    ipAddress: row.ip_address || "",
    ipLocation: row.ip_location || null,
    device: row.device || "",
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export async function getAllAppointments(supabase) {
  const { data, error } = await supabase
    .from("appointments")
    .select("*")
    .order("appointment_date", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }
  return (data || []).map(mapRowToAppointment);
}

export async function createAppointment(payload) {
  const supabase = createSupabasePublicClient();
  const id = `apt-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`;
  const row = {
    id,
    client_name: String(payload.clientName || "").trim(),
    client_phone: String(payload.clientPhone || "").trim(),
    client_email: String(payload.clientEmail || "").trim(),
    client_address: String(payload.clientAddress || "").trim(),
    appointment_date: String(payload.appointmentDate || "").trim(),
    appointment_time: String(payload.appointmentTime || "").trim(),
    meeting_type: String(payload.meetingType || "In-Person Viewing").trim(),
    property_title: String(payload.propertyTitle || "").trim(),
    notes: String(payload.notes || "").trim(),
    status: "Pending",
    ip_address: String(payload.ipAddress || "").trim(),
    ip_location: normalizeIpLocation(payload.ipLocation),
    device: String(payload.device || "").trim()
  };

  // Insert without .select() so anon visitors never need SELECT permissions on appointments
  const { error } = await supabase.from("appointments").insert(row);
  if (error) {
    throw new Error(error.message);
  }
  return { id };
}

export async function updateAppointmentStatus(id, status, supabase) {
  if (!VALID_APPOINTMENT_STATUSES.includes(status)) {
    return { error: "Invalid status." };
  }
  const { data, error } = await supabase
    .from("appointments")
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
  return mapRowToAppointment(data);
}

export async function deleteAppointment(id, supabase) {
  const { data, error } = await supabase
    .from("appointments")
    .delete()
    .eq("id", id)
    .select("id");

  if (error) {
    throw new Error(error.message);
  }
  return Array.isArray(data) && data.length > 0;
}
