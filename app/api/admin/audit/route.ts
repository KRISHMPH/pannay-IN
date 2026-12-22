import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";

interface AuditRow {
  id: string;
  admin_id: string;
  admin_name: string | null;
  action: string;
  target_type: string;
  target_id: string;
  details: string | null;
  created_at: string;
}

export async function GET() {
  const access = await requireAdmin();
  if ("response" in access) return access.response;

  try {
    const { results } = await access.env.DB.prepare(
      `SELECT audit_logs.*, users.full_name AS admin_name
       FROM audit_logs LEFT JOIN users ON users.id = audit_logs.admin_id
       ORDER BY audit_logs.created_at DESC LIMIT 100`
    ).all<AuditRow>();
    return NextResponse.json({ logs: results || [] });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to load audit log" },
      { status: 500 }
    );
  }
}
