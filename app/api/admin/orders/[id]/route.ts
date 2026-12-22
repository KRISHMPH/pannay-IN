import { NextResponse } from "next/server";
import { logAdminAction, requireAdmin } from "@/lib/admin";

interface OrderSeller {
  seller_id: string;
  amount: number;
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const access = await requireAdmin();
  if ("response" in access) return access.response;

  try {
    const { id } = await context.params;
    const body: unknown = await req.json();
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }
    const { action, payment_ref, download_limit } = body as {
      action?: unknown;
      payment_ref?: unknown;
      download_limit?: unknown;
    };

    if (action === "mark_paid") {
      if (payment_ref !== undefined && typeof payment_ref !== "string") {
        return NextResponse.json({ error: "Payment reference must be text." }, { status: 400 });
      }
      const order = await access.env.DB.prepare(
        "SELECT notes.seller_id, orders.amount FROM orders JOIN notes ON notes.id = orders.note_id WHERE orders.id = ?"
      ).bind(id).first<OrderSeller>();
      if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });

      const results = await access.env.DB.batch([
        access.env.DB.prepare(
          "UPDATE orders SET status = 'paid', payment_ref = COALESCE(?, payment_ref) WHERE id = ? AND status != 'paid'"
        ).bind(payment_ref ?? null, id),
        access.env.DB.prepare(
          `UPDATE users
           SET wallet_balance = wallet_balance + (SELECT CAST(ROUND(amount * 0.8) AS INTEGER) FROM orders WHERE id = ?)
           WHERE id = ? AND changes() > 0`
        ).bind(id, order.seller_id),
      ]);
      if ((results[0]?.meta.changes ?? 0) === 0) {
        return NextResponse.json({ error: "Order is already paid or could not be updated." }, { status: 409 });
      }
      await logAdminAction(access.env.DB, access.admin.id, "mark_paid", "order", id, payment_ref ? `payment_ref=${payment_ref}` : undefined);
      return NextResponse.json({ success: true });
    }

    if (action === "reset_downloads") {
      const statement = typeof download_limit === "number"
        ? access.env.DB.prepare(
            "UPDATE orders SET download_count = 0, download_limit = ? WHERE id = ?"
          ).bind(Math.max(0, Math.floor(download_limit)), id)
        : access.env.DB.prepare("UPDATE orders SET download_count = 0 WHERE id = ?").bind(id);
      const result = await statement.run();
      if ((result.meta.changes ?? 0) === 0) return NextResponse.json({ error: "Order not found." }, { status: 404 });
      await logAdminAction(access.env.DB, access.admin.id, "reset_downloads", "order", id);
      return NextResponse.json({ success: true });
    }

    if (action === "refund") {
      const result = await access.env.DB.prepare(
        "UPDATE orders SET status = 'refunded' WHERE id = ? AND status = 'paid'"
      ).bind(id).run();
      if ((result.meta.changes ?? 0) === 0) {
        return NextResponse.json({ error: "Only paid orders can be refunded." }, { status: 409 });
      }
      await logAdminAction(access.env.DB, access.admin.id, "refund", "order", id);
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Unsupported order action." }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to update order" },
      { status: 500 }
    );
  }
}
