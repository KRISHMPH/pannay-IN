import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";

interface PayoutRow {
  id: string;
  user_id: string;
  full_name: string | null;
  email: string | null;
  amount: number;
  upi_id: string;
  status: string;
  utr_number: string | null;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
}

export async function GET() {
  const access = await requireAdmin();
  if ("response" in access) return access.response;

  try {
    const { results } = await access.env.DB.prepare(
      `SELECT payouts.*, users.full_name, users.email
       FROM payout_requests AS payouts
       LEFT JOIN users ON users.id = payouts.user_id
       ORDER BY payouts.created_at DESC LIMIT 200`
    ).all<PayoutRow>();
    return NextResponse.json({ payouts: results || [] });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to load payouts" },
      { status: 500 }
    );
  }
}
