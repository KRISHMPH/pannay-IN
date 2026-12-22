import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";

interface CountRow {
  total: number;
}

export async function GET(req: Request) {
  const access = await requireAdmin();
  if ("response" in access) return access.response;

  try {
    const { env } = access;
    const [users, notes, paidOrders, revenue, wallet, payouts, payoutAmount] = await Promise.all([
      env.DB.prepare("SELECT COUNT(*) AS total FROM users").first<CountRow>(),
      env.DB.prepare(
        "SELECT status, COUNT(*) AS total FROM notes GROUP BY status"
      ).all<{ status: string; total: number }>(),
      env.DB.prepare("SELECT COUNT(*) AS total FROM orders WHERE status = 'paid'").first<CountRow>(),
      env.DB.prepare("SELECT COALESCE(SUM(amount), 0) AS total FROM orders WHERE status = 'paid'").first<CountRow>(),
      env.DB.prepare("SELECT COALESCE(SUM(wallet_balance), 0) AS total FROM users").first<CountRow>(),
      env.DB.prepare("SELECT COUNT(*) AS total FROM payout_requests WHERE status = 'pending'").first<CountRow>(),
      env.DB.prepare("SELECT COALESCE(SUM(amount), 0) AS total FROM payout_requests WHERE status = 'pending'").first<CountRow>(),
    ]);

    const q = new URL(req.url).searchParams.get("q")?.trim();
    let search: Array<{ type: string; id: string; label: string; detail: string }> = [];
    if (q) {
      const like = `%${q}%`;
      const [usersResult, ordersResult, notesResult] = await Promise.all([
        env.DB.prepare("SELECT id, email, full_name FROM users WHERE email LIKE ? LIMIT 10")
          .bind(like)
          .all<{ id: string; email: string; full_name: string }>(),
        env.DB.prepare(
          "SELECT id, payment_ref, status, amount FROM orders WHERE id LIKE ? OR payment_ref LIKE ? LIMIT 10"
        )
          .bind(like, like)
          .all<{ id: string; payment_ref: string | null; status: string; amount: number }>(),
        env.DB.prepare("SELECT id, title, status FROM notes WHERE title LIKE ? LIMIT 10")
          .bind(like)
          .all<{ id: string; title: string; status: string }>(),
      ]);
      search = [
        ...(usersResult.results || []).map((user) => ({
          type: "user",
          id: user.id,
          label: user.full_name,
          detail: user.email,
        })),
        ...(ordersResult.results || []).map((order) => ({
          type: "order",
          id: order.id,
          label: `Order ${order.id}`,
          detail: `${order.status} · ₹${order.amount}${order.payment_ref ? ` · ${order.payment_ref}` : ""}`,
        })),
        ...(notesResult.results || []).map((note) => ({
          type: "note",
          id: note.id,
          label: note.title,
          detail: note.status,
        })),
      ];
    }

    return NextResponse.json({
      totals: {
        users: users?.total ?? 0,
        notes: notes.results || [],
        paid_orders: paidOrders?.total ?? 0,
        gross_revenue: revenue?.total ?? 0,
        wallet_balances: wallet?.total ?? 0,
        pending_payouts: payouts?.total ?? 0,
        pending_payout_amount: payoutAmount?.total ?? 0,
      },
      search,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to load overview" },
      { status: 500 }
    );
  }
}
