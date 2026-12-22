import { NextResponse } from "next/server";
import { getEnv } from "@/lib/cloudflare";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  try {
    const env = await getEnv();
    const session = await getSessionUser(env.AUTH_SECRET);
    if (!session) {
      return NextResponse.json({ user: null });
    }

    const user: any = await env.DB.prepare(
      "SELECT id, full_name, phone, email, referral_code, wallet_balance, created_at FROM users WHERE id = ?"
    )
      .bind(session.id)
      .first();

    return NextResponse.json({ user: user || null });
  } catch (err: any) {
    return NextResponse.json({ user: null, error: err?.message }, { status: 500 });
  }
}
