import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { getAllProperties } from "@/lib/properties-store";
import { getAllInquiries } from "@/lib/inquiries-store";
import AdminDashboard from "@/components/AdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const [properties, inquiries] = await Promise.all([
    getAllProperties(),
    getAllInquiries()
  ]);

  return (
    <AdminDashboard
      initialProperties={properties}
      initialInquiries={inquiries}
      username={session.username}
    />
  );
}
