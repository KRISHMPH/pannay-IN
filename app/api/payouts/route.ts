import { NextResponse } from "next/server";
import { getEnv } from "@/lib/cloudflare";
import { getSessionUser } from "@/lib/auth";
import { SITE_CONFIG } from "@/lib/site-config";

interface PayoutRow {
  id: string;
  amount: number;
  upi_id: string;
  status: string;
  utr_number: string | null;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
}

export async function GET() {
  try {
    const env = await getEnv();
    const session = await getSessionUser(env.AUTH_SECRET);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const user = await env.DB.prepare(
      "SELECT is_blocked FROM users WHERE id = ?"
    ).bind(session.id).first<{ is_blocked: number }>();
    if (!user || user.is_blocked !== 0) {
      return NextResponse.json({ error: "This account cannot view payouts." }, { status: 403 });
    }

    const payouts = await env.DB.prepare(
      `SELECT id, amount, upi_id, status, utr_number, admin_note, created_at, updated_at
       FROM payout_requests WHERE user_id = ? ORDER BY created_at DESC`
    ).bind(session.id).all<PayoutRow>();
    return NextResponse.json({ payouts: payouts.results || [] });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to load payouts." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const env = await getEnv();
    const session = await getSessionUser(env.AUTH_SECRET);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const user = await env.DB.prepare(
      "SELECT is_blocked FROM users WHERE id = ?"
    ).bind(session.id).first<{ is_blocked: number }>();
    if (!user || user.is_blocked !== 0) {
      return NextResponse.json({ error: "This account cannot request payouts." }, { status: 403 });
    }

    const body = await req.json() as { amount?: unknown; upi_id?: unknown };
    if (
      typeof body.amount !== "number" ||
      !Number.isInteger(body.amount) ||
      body.amount < SITE_CONFIG.MIN_PAYOUT_INR ||
      typeof body.upi_id !== "string" ||
      !/^[a-zA-Z0-9._-]+@[a-zA-Z0-9]+$/.test(body.upi_id.trim())
    ) {
      return NextResponse.json({
        error: `Enter a valid UPI ID and an integer amount of at least ₹${SITE_CONFIG.MIN_PAYOUT_INR}.`,
      }, { status: 400 });
    }

    const payoutId = crypto.randomUUID();
    const results = await env.DB.batch([
      env.DB.prepare(
        "UPDATE users SET wallet_balance = wallet_balance - ? WHERE id = ? AND is_blocked = 0 AND wallet_balance >= ?"
      ).bind(body.amount, session.id, body.amount),
      env.DB.prepare(
        `INSERT INTO payout_requests (id, user_id, amount, upi_id, status)
         SELECT ?, ?, ?, ?, 'pending' WHERE changes() = 1`
      ).bind(payoutId, session.id, body.amount, body.upi_id.trim()),
    ]);

    if ((results[0]?.meta.changes ?? 0) !== 1 || (results[1]?.meta.changes ?? 0) !== 1) {
      return NextResponse.json({ error: "Insufficient wallet balance." }, { status: 409 });
    }
    return NextResponse.json({ success: true, payoutId }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to request payout." },
      { status: 500 }
    );
  }
}
