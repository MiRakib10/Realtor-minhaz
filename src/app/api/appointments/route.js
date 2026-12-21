import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAdminSession } from "@/lib/auth";
import {
  extractClientIp,
  parseDeviceSummary,
  resolveIpLocation
} from "@/lib/geo";
import {
  createAppointment,
  deleteAppointment,
  getAllAppointments,
  updateAppointmentStatus
} from "@/lib/appointments-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  try {
    const supabase = await createSupabaseServerClient();
    const appointments = await getAllAppointments(supabase);
    return NextResponse.json(
      { appointments },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to load appointments." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const clientName = String(body?.clientName || "").trim();
    const clientPhone = String(body?.clientPhone || "").trim();
    const appointmentDate = String(body?.appointmentDate || "").trim();
    const appointmentTime = String(body?.appointmentTime || "").trim();

    if (!clientName || !clientPhone || !appointmentDate || !appointmentTime) {
      return NextResponse.json(
        { error: "Name, phone number, preferred date, and time slot are required." },
        { status: 400 }
      );
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(appointmentDate)) {
      return NextResponse.json(
        { error: "Please choose a valid appointment date." },
        { status: 400 }
      );
    }

    const rawIp = extractClientIp(request);
    const geo = await resolveIpLocation(request, rawIp);
    const device = parseDeviceSummary(request.headers.get("user-agent") || "");

    const created = await createAppointment({
      clientName,
      clientPhone,
      clientEmail: body?.clientEmail,
      clientAddress: body?.clientAddress,
      appointmentDate,
      appointmentTime,
      meetingType: body?.meetingType,
      propertyTitle: body?.propertyTitle,
      notes: body?.notes,
      ipAddress: geo.ip || rawIp,
      ipLocation: geo,
      device
    });

    // Minimal public response without exposing server-side IP/geo fields
    return NextResponse.json({ ok: true, id: created.id }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to book appointment." },
      { status: 400 }
    );
  }
}

export async function PATCH(request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const id = String(body?.id || "").trim();
    const status = String(body?.status || "").trim();
    if (!id || !status) {
      return NextResponse.json(
        { error: "Appointment ID and status required." },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    const result = await updateAppointmentStatus(id, status, supabase);
    if (result === null) {
      return NextResponse.json({ error: "Appointment not found." }, { status: 404 });
    }
    if (result?.error) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json({ appointment: result });
  } catch {
    return NextResponse.json(
      { error: "Failed to update appointment." },
      { status: 400 }
    );
  }
}

export async function DELETE(request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Appointment ID required." }, { status: 400 });
    }
    const supabase = await createSupabaseServerClient();
    const ok = await deleteAppointment(id, supabase);
    if (!ok) {
      return NextResponse.json({ error: "Appointment not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete appointment." },
      { status: 500 }
    );
  }
}
