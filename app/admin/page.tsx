import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getEnv } from "@/lib/cloudflare";
import AdminPanel from "@/components/AdminPanel";

interface AdminPageUser {
  id: string;
  role: string;
  is_blocked: number;
}

export default async function AdminPage() {
  const env = await getEnv();
  const session = await getSessionUser(env.AUTH_SECRET);
  if (!session) redirect("/login");

  const user = await env.DB.prepare("SELECT id, role, is_blocked FROM users WHERE id = ?")
    .bind(session.id)
    .first<AdminPageUser>();
  if (!user || user.is_blocked === 1 || user.role !== "admin") redirect("/dashboard");

  return <AdminPanel adminId={user.id} />;
}
