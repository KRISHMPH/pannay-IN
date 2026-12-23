import { NextResponse } from "next/server";
import { getEnv } from "@/lib/cloudflare";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  try {
    const env = await getEnv();
    const session = await getSessionUser(env.AUTH_SECRET);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const purchased = await env.DB.prepare(
      `SELECT orders.id as order_id, orders.amount, orders.status, orders.created_at,
              orders.download_count, orders.download_limit,
              notes.id as note_id, notes.title, notes.description
       FROM orders
       JOIN notes ON orders.note_id = notes.id
       WHERE orders.buyer_id = ? AND orders.status = 'paid'
       ORDER BY orders.created_at DESC`
    )
      .bind(session.id)
      .all();

    const uploaded = await env.DB.prepare(
      "SELECT id, title, price, status, rejection_reason, category, created_at FROM notes WHERE seller_id = ? ORDER BY created_at DESC"
    )
      .bind(session.id)
      .all();

    return NextResponse.json({
      purchased: purchased.results || [],
      uploaded: uploaded.results || [],
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Failed to fetch orders" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  return NextResponse.json(
    { error: "Direct checkout disabled. Use /api/payments/razorpay/order." },
    { status: 410 }
  );
}
