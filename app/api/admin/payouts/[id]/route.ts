import { NextResponse } from "next/server";
import { logAdminAction, requireAdmin } from "@/lib/admin";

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
    const { action, utr_number, admin_note } = body as {
      action?: unknown;
      utr_number?: unknown;
      admin_note?: unknown;
    };

    if (action === "mark_paid") {
      if (typeof utr_number !== "string" || !utr_number.trim()) {
        return NextResponse.json({ error: "UTR number is required." }, { status: 400 });
      }
      const result = await access.env.DB.prepare(
        "UPDATE payout_requests SET status = 'paid', utr_number = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND status = 'pending'"
      ).bind(utr_number.trim(), id).run();
      if ((result.meta.changes ?? 0) === 0) {
        return NextResponse.json({ error: "Pending payout not found." }, { status: 409 });
      }
      await logAdminAction(access.env.DB, access.admin.id, "mark_paid", "payout", id, `utr_number=${utr_number.trim()}`);
      return NextResponse.json({ success: true });
    }

    if (action === "reject") {
      if (typeof admin_note !== "string" || !admin_note.trim()) {
        return NextResponse.json({ error: "An admin note is required." }, { status: 400 });
      }
      const results = await access.env.DB.batch([
        access.env.DB.prepare(
          "UPDATE payout_requests SET status = 'rejected', admin_note = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND status = 'pending'"
        ).bind(admin_note.trim(), id),
        access.env.DB.prepare(
          `UPDATE users
           SET wallet_balance = wallet_balance + (SELECT amount FROM payout_requests WHERE id = ?)
           WHERE id = (SELECT user_id FROM payout_requests WHERE id = ?) AND changes() > 0`
        ).bind(id, id),
      ]);
      if ((results[0]?.meta.changes ?? 0) === 0) {
        return NextResponse.json({ error: "Pending payout not found." }, { status: 409 });
      }
      await logAdminAction(access.env.DB, access.admin.id, "reject", "payout", id, admin_note.trim());
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Unsupported payout action." }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to update payout" },
      { status: 500 }
    );
  }
}
