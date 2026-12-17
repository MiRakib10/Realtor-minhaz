import { createSupabaseServerClient } from "@/lib/supabase/server";

export function resolveAdminEmail(usernameOrEmail) {
  const raw = String(usernameOrEmail || "").trim().toLowerCase();
  const configuredEmail = (
    process.env.ADMIN_EMAIL || "admin@realtorminhaz.com"
  )
    .trim()
    .toLowerCase();

  if (!raw || raw === "minhaz") {
    return configuredEmail;
  }
  return raw;
}

export function isAdminUser(user) {
  return Boolean(user && user.app_metadata?.role === "admin");
}

export async function getAdminSession() {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error
    } = await supabase.auth.getUser();

    if (error || !isAdminUser(user)) {
      return null;
    }

    const defaultEmail = (
      process.env.ADMIN_EMAIL || "admin@realtorminhaz.com"
    )
      .trim()
      .toLowerCase();

    return {
      id: user.id,
      email: user.email,
      username:
        user.email?.toLowerCase() === defaultEmail ? "minhaz" : user.email
    };
  } catch {
    return null;
  }
}
