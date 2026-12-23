import { NextResponse } from "next/server";
import { getEnv } from "@/lib/cloudflare";
import { constantTimeEqualHex, hmacSha256Hex, settleOrderPaid } from "@/lib/razorpay";

interface WebhookOrder {
  id: string;
  amount: number;
  status: string;
  seller_id: string;
}

interface RazorpayWebhookPayload {
  event?: string;
  payment?: { entity?: { order_id?: string; id?: string } };
  order?: { entity?: { id?: string } };
}

export async function POST(req: Request) {
  const env = await getEnv();
  const rawBody = await req.text();
  const signature = req.headers.get("x-razorpay-signature");
  if (!env.RAZORPAY_WEBHOOK_SECRET || !signature) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
  }

  try {
    const expected = await hmacSha256Hex(rawBody, env.RAZORPAY_WEBHOOK_SECRET);
    if (!(await constantTimeEqualHex(signature, expected))) {
      return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
    }

    const payload = JSON.parse(rawBody) as RazorpayWebhookPayload;
    if (payload.event === "payment.captured" || payload.event === "order.paid") {
      const razorpayOrderId =
        payload.payment?.entity?.order_id ||
        payload.order?.entity?.id ||
        null;
      if (razorpayOrderId) {
        const order = await env.DB.prepare(
          `SELECT orders.id, orders.amount, orders.status, notes.seller_id
           FROM orders JOIN notes ON notes.id = orders.note_id
           WHERE orders.razorpay_order_id = ?`
        ).bind(razorpayOrderId).first<WebhookOrder>();
        if (order && order.status !== "refunded") {
          const paymentRef = payload.payment?.entity?.id || null;
          await settleOrderPaid(env, order.id, order.amount, order.seller_id, paymentRef);
        }
      }
    } else if (payload.event === "payment.failed") {
      const razorpayOrderId =
        payload.payment?.entity?.order_id ||
        payload.order?.entity?.id ||
        null;
      if (razorpayOrderId) {
        await env.DB.prepare(
          "UPDATE orders SET status = 'failed' WHERE razorpay_order_id = ? AND status = 'pending'"
        ).bind(razorpayOrderId).run();
      }
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid webhook payload." },
      { status: 400 }
    );
  }
}
