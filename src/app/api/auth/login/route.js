import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isAdminUser, resolveAdminEmail } from "@/lib/auth";

export async function POST(request) {
  try {
    const body = await request.json();
    const email = resolveAdminEmail(body?.username);
    const password = String(body?.password || "");

    if (!email || !password) {
      return NextResponse.json(
        { error: "Username/email and password are required." },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error || !isAdminUser(data?.user)) {
      if (data?.user) {
        await supabase.auth.signOut();
      }
      return NextResponse.json(
        { error: "Invalid username or password." },
        { status: 401 }
      );
    }

    const defaultEmail = (
      process.env.ADMIN_EMAIL || "admin@realtorminhaz.com"
    )
      .trim()
      .toLowerCase();

    return NextResponse.json({
      ok: true,
      user: {
        id: data.user.id,
        email: data.user.email,
        username:
          data.user.email?.toLowerCase() === defaultEmail
            ? "minhaz"
            : data.user.email
      }
    });
  } catch {
    return NextResponse.json({ error: "Invalid login payload." }, { status: 400 });
  }
}
