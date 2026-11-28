import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    redirect("/login");
  }
  return <AdminDashboardClient />;
}
