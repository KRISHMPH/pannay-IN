import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";

interface UserRow {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: string;
  is_blocked: number;
  wallet_balance: number;
  created_at: string;
  purchase_count: number;
  uploaded_notes_count: number;
  referral_count: number;
}

export async function GET() {
  const access = await requireAdmin();
  if ("response" in access) return access.response;

  try {
    const { results } = await access.env.DB.prepare(
      `SELECT users.id, users.full_name, users.email, users.phone, users.role, users.is_blocked,
              users.wallet_balance, users.created_at,
              (SELECT COUNT(*) FROM orders WHERE buyer_id = users.id AND status = 'paid') AS purchase_count,
              (SELECT COUNT(*) FROM notes WHERE seller_id = users.id) AS uploaded_notes_count,
              (SELECT COUNT(*) FROM users AS referrals WHERE referrals.referred_by = users.referral_code) AS referral_count
       FROM users ORDER BY users.created_at DESC LIMIT 200`
    ).all<UserRow>();
    return NextResponse.json({ users: results || [] });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to load users" },
      { status: 500 }
    );
  }
}
