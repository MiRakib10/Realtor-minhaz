import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAdminSession } from "@/lib/auth";
import { createProperty, getAllProperties } from "@/lib/properties-store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const properties = await getAllProperties();
    return NextResponse.json(
      { properties },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to load properties." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: "Unauthorized. Please log in as admin." },
      { status: 401 }
    );
  }

  try {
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
    const property = await createProperty(body, supabase);
    return NextResponse.json({ property }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to create property." },
      { status: 400 }
    );
  }
}
