import { NextResponse } from "next/server";
import { getEnv, type CloudflareEnv } from "@/lib/cloudflare";
import { getSessionUser } from "@/lib/auth";

interface AdminUser {
  id: string;
  email: string;
  full_name: string;
  role: string;
  is_blocked: number;
}

export type AdminContext =
  | { env: CloudflareEnv; admin: AdminUser }
  | { response: NextResponse };

export async function requireAdmin(): Promise<AdminContext> {
  const env = await getEnv();
  const session = await getSessionUser(env.AUTH_SECRET);
  if (!session) {
    return { response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }

  const admin = await env.DB.prepare(
    "SELECT id, email, full_name, role, is_blocked FROM users WHERE id = ?"
  )
    .bind(session.id)
    .first<AdminUser>();

  if (!admin || admin.is_blocked === 1 || admin.role !== "admin") {
    return { response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }

  return { env, admin };
}

export async function logAdminAction(
  db: D1Database,
  adminId: string,
  action: string,
  targetType: string,
  targetId: string,
  details?: string
): Promise<void> {
  await db
    .prepare(
      "INSERT INTO audit_logs (id, admin_id, action, target_type, target_id, details) VALUES (?, ?, ?, ?, ?, ?)"
    )
    .bind(crypto.randomUUID(), adminId, action, targetType, targetId, details ?? null)
    .run();
}
