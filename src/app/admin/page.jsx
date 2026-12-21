import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAdminSession } from "@/lib/auth";
import { getAllProperties } from "@/lib/properties-store";
import { getAllInquiries } from "@/lib/inquiries-store";
import { getAllAppointments } from "@/lib/appointments-store";
import AdminDashboard from "@/components/AdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const supabase = await createSupabaseServerClient();
  const [properties, inquiries, appointments] = await Promise.all([
    getAllProperties(supabase),
    getAllInquiries(supabase),
    getAllAppointments(supabase)
  ]);

  return (
    <AdminDashboard
      initialProperties={properties}
      initialInquiries={inquiries}
      initialAppointments={appointments}
      username={session.username}
    />
  );
}
