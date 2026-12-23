import { NextResponse } from "next/server";
import { getEnv } from "@/lib/cloudflare";
import { getSessionUser } from "@/lib/auth";
import { constantTimeEqualHex, hmacSha256Hex, settleOrderPaid } from "@/lib/razorpay";

interface VerificationOrder {
  id: string;
  buyer_id: string;
  amount: number;
  status: string;
  razorpay_order_id: string | null;
  seller_id: string;
}

export async function POST(req: Request) {
  try {
    const env = await getEnv();
    const session = await getSessionUser(env.AUTH_SECRET);
    if (!session) {
      return NextResponse.json({ error: "Login required." }, { status: 401 });
    }

    const body = await req.json() as {
      orderId?: unknown;
      razorpay_order_id?: unknown;
      razorpay_payment_id?: unknown;
      razorpay_signature?: unknown;
    };
    if (
      typeof body.orderId !== "string" ||
      typeof body.razorpay_order_id !== "string" ||
      typeof body.razorpay_payment_id !== "string" ||
      typeof body.razorpay_signature !== "string"
    ) {
      return NextResponse.json({ error: "Invalid payment verification payload." }, { status: 400 });
    }
    if (!env.RAZORPAY_KEY_SECRET) {
      return NextResponse.json({ error: "Razorpay is not configured." }, { status: 500 });
    }

    const order = await env.DB.prepare(
      `SELECT orders.id, orders.buyer_id, orders.amount, orders.status, orders.razorpay_order_id,
              notes.seller_id
       FROM orders JOIN notes ON notes.id = orders.note_id
       WHERE orders.id = ?`
    ).bind(body.orderId).first<VerificationOrder>();
    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }
    if (order.buyer_id !== session.id) {
      return NextResponse.json({ error: "This order belongs to another user." }, { status: 403 });
    }
    if (order.status === "refunded") {
      return NextResponse.json({ error: "This order was refunded." }, { status: 409 });
    }
    if (order.razorpay_order_id !== body.razorpay_order_id) {
      return NextResponse.json({ error: "Razorpay order mismatch." }, { status: 400 });
    }

    const expected = await hmacSha256Hex(
      `${body.razorpay_order_id}|${body.razorpay_payment_id}`,
      env.RAZORPAY_KEY_SECRET
    );
    const valid = await constantTimeEqualHex(body.razorpay_signature, expected);
    if (!valid) {
      return NextResponse.json({ error: "Invalid payment signature." }, { status: 400 });
    }

    await settleOrderPaid(env, order.id, order.amount, order.seller_id, body.razorpay_payment_id);
    return NextResponse.json({ ok: true, status: "paid", orderId: order.id });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to verify payment." },
      { status: 500 }
    );
  }
}
