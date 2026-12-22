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
    const { action } = body as { action?: unknown };
    if (action !== "block" && action !== "unblock") {
      return NextResponse.json({ error: "Action must be block or unblock." }, { status: 400 });
    }
    if (id === access.admin.id && action === "block") {
      return NextResponse.json({ error: "You cannot block your own admin account." }, { status: 400 });
    }

    const result = await access.env.DB.prepare(
      "UPDATE users SET is_blocked = ? WHERE id = ?"
    ).bind(action === "block" ? 1 : 0, id).run();
    if ((result.meta.changes ?? 0) === 0) return NextResponse.json({ error: "User not found." }, { status: 404 });

    await logAdminAction(access.env.DB, access.admin.id, action, "user", id);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to update user" },
      { status: 500 }
    );
  }
}
