import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";

interface OrderRow {
  id: string;
  buyer_id: string;
  buyer_name: string | null;
  buyer_email: string | null;
  note_id: string;
  note_title: string | null;
  seller_id: string | null;
  amount: number;
  status: string;
  payment_ref: string | null;
  download_count: number;
  download_limit: number;
  razorpay_order_id: string | null;
  seller_credited: number;
  created_at: string;
}

export async function GET() {
  const access = await requireAdmin();
  if ("response" in access) return access.response;

  try {
    const { results } = await access.env.DB.prepare(
      `SELECT orders.id, orders.buyer_id, buyers.full_name AS buyer_name, buyers.email AS buyer_email,
              orders.note_id, notes.title AS note_title, notes.seller_id, orders.amount, orders.status,
              orders.payment_ref, orders.download_count, orders.download_limit,
              orders.razorpay_order_id, orders.seller_credited, orders.created_at
       FROM orders
       LEFT JOIN users AS buyers ON buyers.id = orders.buyer_id
       LEFT JOIN notes ON notes.id = orders.note_id
       ORDER BY orders.created_at DESC LIMIT 200`
    ).all<OrderRow>();
    return NextResponse.json({ orders: results || [] });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to load orders" },
      { status: 500 }
    );
  }
}
