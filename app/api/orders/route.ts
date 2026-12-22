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
              notes.id as note_id, notes.title, notes.description
       FROM orders
       JOIN notes ON orders.note_id = notes.id
       WHERE orders.buyer_id = ? AND orders.status = 'paid'
       ORDER BY orders.created_at DESC`
    )
      .bind(session.id)
      .all();

    const uploaded = await env.DB.prepare(
      "SELECT id, title, price, created_at FROM notes WHERE seller_id = ? ORDER BY created_at DESC"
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
  try {
    const env = await getEnv();
    const session = await getSessionUser(env.AUTH_SECRET);
    if (!session) {
      return NextResponse.json({ error: "Order karne ke liye login karo." }, { status: 401 });
    }

    const { note_id } = await req.json();
    const note: any = await env.DB.prepare("SELECT * FROM notes WHERE id = ?").bind(note_id).first();
    if (!note) {
      return NextResponse.json({ error: "Note nahi mila." }, { status: 404 });
    }

    const orderId = crypto.randomUUID();
    // Instant unlock for free notes or direct UPI/test confirmation
    await env.DB.prepare(
      "INSERT INTO orders (id, buyer_id, note_id, amount, status) VALUES (?, ?, ?, ?, 'paid')"
    )
      .bind(orderId, session.id, note.id, note.price)
      .run();

    // Credit 80% to seller wallet
    if (note.price > 0) {
      const sellerShare = Math.round(note.price * 0.8);
      await env.DB.prepare("UPDATE users SET wallet_balance = wallet_balance + ? WHERE id = ?")
        .bind(sellerShare, note.seller_id)
        .run();
    }

    return NextResponse.json({ success: true, order_id: orderId });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Order failed" }, { status: 500 });
  }
}
