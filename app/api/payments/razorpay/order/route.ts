import { NextResponse } from "next/server";
import { getEnv } from "@/lib/cloudflare";
import { getSessionUser } from "@/lib/auth";
import { createRazorpayOrder } from "@/lib/razorpay";

interface UserRow {
  is_blocked: number;
  full_name: string;
  email: string;
  phone: string | null;
}

interface NoteRow {
  id: string;
  seller_id: string;
  title: string;
  price: number;
  status: string;
}

interface ExistingOrder {
  id: string;
  status: string;
}

export async function POST(req: Request) {
  try {
    const env = await getEnv();
    const session = await getSessionUser(env.AUTH_SECRET);
    if (!session) {
      return NextResponse.json({ error: "Login required." }, { status: 401 });
    }

    const body = await req.json() as unknown;
    if (!body || typeof body !== "object" || !("noteId" in body) || typeof body.noteId !== "string") {
      return NextResponse.json({ error: "A noteId is required." }, { status: 400 });
    }

    const user = await env.DB.prepare(
      "SELECT is_blocked, full_name, email, phone FROM users WHERE id = ?"
    ).bind(session.id).first<UserRow>();
    if (!user || user.is_blocked !== 0) {
      return NextResponse.json({ error: "This account cannot place orders." }, { status: 403 });
    }

    const note = await env.DB.prepare(
      "SELECT id, seller_id, title, price, status FROM notes WHERE id = ?"
    ).bind(body.noteId).first<NoteRow>();
    if (!note) {
      return NextResponse.json({ error: "Note not found." }, { status: 404 });
    }
    if (note.status !== "approved") {
      return NextResponse.json({ error: "This note is not available for purchase." }, { status: 404 });
    }
    if (note.seller_id === session.id) {
      return NextResponse.json({ error: "You cannot buy your own note." }, { status: 400 });
    }
    if (!Number.isFinite(note.price) || note.price < 1) {
      return NextResponse.json({ error: "This note has no valid purchase price." }, { status: 400 });
    }

    const paidOrder = await env.DB.prepare(
      "SELECT id FROM orders WHERE buyer_id = ? AND note_id = ? AND status = 'paid' LIMIT 1"
    ).bind(session.id, note.id).first<{ id: string }>();
    if (paidOrder) {
      return NextResponse.json({ error: "You have already purchased this note.", orderId: paidOrder.id }, { status: 409 });
    }

    if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
      return NextResponse.json({ error: "Razorpay is not configured." }, { status: 500 });
    }

    const existing = await env.DB.prepare(
      "SELECT id, status FROM orders WHERE buyer_id = ? AND note_id = ? AND status IN ('pending', 'failed') ORDER BY created_at DESC LIMIT 1"
    ).bind(session.id, note.id).first<ExistingOrder>();

    const receipt = existing?.id || crypto.randomUUID();
    const razorpayOrder = await createRazorpayOrder(
      env.RAZORPAY_KEY_ID,
      env.RAZORPAY_KEY_SECRET,
      note.price,
      receipt
    );
    const amountPaise = Math.round(note.price * 100);
    const orderId = existing?.id || crypto.randomUUID();

    if (existing) {
      await env.DB.prepare(
        "UPDATE orders SET amount = ?, status = 'pending', payment_ref = NULL, razorpay_order_id = ?, seller_credited = 0 WHERE id = ?"
      ).bind(note.price, razorpayOrder.id, orderId).run();
    } else {
      await env.DB.prepare(
        "INSERT INTO orders (id, buyer_id, note_id, amount, status, razorpay_order_id, seller_credited) VALUES (?, ?, ?, ?, 'pending', ?, 0)"
      ).bind(orderId, session.id, note.id, note.price, razorpayOrder.id).run();
    }

    return NextResponse.json({
      orderId,
      razorpayOrderId: razorpayOrder.id,
      amount: amountPaise,
      currency: "INR",
      keyId: env.RAZORPAY_KEY_ID,
      noteTitle: note.title,
      buyer: {
        name: user.full_name,
        email: user.email,
        phone: user.phone || "",
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to create payment order." },
      { status: 500 }
    );
  }
}
