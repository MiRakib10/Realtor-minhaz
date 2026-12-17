import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAdminSession } from "@/lib/auth";
import {
  extractClientIp,
  parseDeviceSummary,
  resolveIpLocation
} from "@/lib/geo";
import {
  createInquiry,
  deleteInquiry,
  getAllInquiries,
  updateInquiryStatus
} from "@/lib/inquiries-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  try {
    const supabase = await createSupabaseServerClient();
    const inquiries = await getAllInquiries(supabase);
    return NextResponse.json(
      { inquiries },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to load inquiries." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const name = String(body?.name || "").trim();
    const phone = String(body?.phone || "").trim();
    const email = String(body?.email || "").trim();

    if (!name || (!phone && !email)) {
      return NextResponse.json(
        { error: "Please provide your name and phone or email." },
        { status: 400 }
      );
    }

    const rawIp = extractClientIp(request);
    const geo = await resolveIpLocation(request, rawIp);
    const device = parseDeviceSummary(request.headers.get("user-agent") || "");
    const sourceUrl = String(
      body?.sourceUrl || request.headers.get("referer") || ""
    ).trim();

    const inquiry = await createInquiry({
      ...body,
      ipAddress: geo.ip || rawIp,
      ipLocation: geo,
      device,
      sourceUrl
    });

    // Return minimal public confirmation without exposing IP/geo tracking to visitor
    return NextResponse.json({ ok: true, id: inquiry.id }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to save inquiry." },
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
        { error: "Inquiry ID and status required." },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    const result = await updateInquiryStatus(id, status, supabase);
    if (result === null) {
      return NextResponse.json({ error: "Inquiry not found." }, { status: 404 });
    }
    if (result?.error) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json({ inquiry: result });
  } catch {
    return NextResponse.json(
      { error: "Failed to update inquiry." },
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
      return NextResponse.json({ error: "Inquiry ID required." }, { status: 400 });
    }
    const supabase = await createSupabaseServerClient();
    const ok = await deleteInquiry(id, supabase);
    if (!ok) {
      return NextResponse.json({ error: "Inquiry not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete inquiry." },
      { status: 500 }
    );
  }
}
