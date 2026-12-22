import { NextResponse } from "next/server";
import { getEnv } from "@/lib/cloudflare";
import { getSessionUser } from "@/lib/auth";

interface SessionUser {
  id: string;
  full_name: string;
  phone: string | null;
  email: string;
  referral_code: string;
  wallet_balance: number;
  created_at: string;
  role: string;
  is_blocked: number;
}

export async function GET() {
  try {
    const env = await getEnv();
    const session = await getSessionUser(env.AUTH_SECRET);
    if (!session) {
      return NextResponse.json({ user: null });
    }

    const user = await env.DB.prepare(
      "SELECT id, full_name, phone, email, referral_code, wallet_balance, created_at, role, is_blocked FROM users WHERE id = ?"
    )
      .bind(session.id)
      .first<SessionUser>();

    return NextResponse.json({ user: user || null });
  } catch (err: any) {
    return NextResponse.json({ user: null, error: err?.message }, { status: 500 });
  }
}
