import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAdminSession } from "@/lib/auth";
import { deleteProperty, updateProperty } from "@/lib/properties-store";

export async function PUT(request, context) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: "Unauthorized. Please log in as admin." },
      { status: 401 }
    );
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const title = String(body?.title || "").trim();
    const location = String(body?.location || "").trim();
    const description = String(body?.description || "").trim();
    const price = Number(body?.price);

    if (!title || !location || !description || !Number.isFinite(price) || price <= 0) {
      return NextResponse.json(
        { error: "Title, location, positive price, and description are required." },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    const updated = await updateProperty(id, body, supabase);
    if (!updated) {
      return NextResponse.json({ error: "Property not found." }, { status: 404 });
    }
    return NextResponse.json({ property: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to update property." },
      { status: 400 }
    );
  }
}

export async function DELETE(_request, context) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: "Unauthorized. Please log in as admin." },
      { status: 401 }
    );
  }

  try {
    const { id } = await context.params;
    const supabase = await createSupabaseServerClient();
    const deleted = await deleteProperty(id, supabase);
    if (!deleted) {
      return NextResponse.json({ error: "Property not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete property." },
      { status: 500 }
    );
  }
}
