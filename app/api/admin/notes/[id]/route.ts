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
    const note = await access.env.DB.prepare("SELECT id FROM notes WHERE id = ?")
      .bind(id)
      .first<{ id: string }>();
    if (!note) return NextResponse.json({ error: "Note not found." }, { status: 404 });

    const body: unknown = await req.json();
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }
    const { action, rejection_reason, title, price, category } = body as {
      action?: unknown;
      rejection_reason?: unknown;
      title?: unknown;
      price?: unknown;
      category?: unknown;
    };

    let details: string;
    switch (action) {
      case "approve":
        await access.env.DB.prepare(
          "UPDATE notes SET status = 'approved', rejection_reason = NULL WHERE id = ?"
        ).bind(id).run();
        details = "status=approved";
        break;
      case "reject":
        if (typeof rejection_reason !== "string" || !rejection_reason.trim()) {
          return NextResponse.json({ error: "A rejection reason is required." }, { status: 400 });
        }
        await access.env.DB.prepare(
          "UPDATE notes SET status = 'rejected', rejection_reason = ? WHERE id = ?"
        ).bind(rejection_reason.trim(), id).run();
        details = `status=rejected; reason=${rejection_reason.trim()}`;
        break;
      case "hide":
        await access.env.DB.prepare("UPDATE notes SET status = 'hidden' WHERE id = ?").bind(id).run();
        details = "status=hidden";
        break;
      case "toggle_featured":
        await access.env.DB.prepare(
          "UPDATE notes SET is_featured = CASE WHEN is_featured = 1 THEN 0 ELSE 1 END WHERE id = ?"
        ).bind(id).run();
        details = "is_featured toggled";
        break;
      case "edit": {
        const updates: string[] = [];
        const values: (string | number)[] = [];
        if (title !== undefined) {
          if (typeof title !== "string" || !title.trim()) {
            return NextResponse.json({ error: "Title cannot be empty." }, { status: 400 });
          }
          updates.push("title = ?");
          values.push(title.trim());
        }
        if (price !== undefined) {
          if (typeof price !== "number" || !Number.isInteger(price) || price < 0) {
            return NextResponse.json({ error: "Price must be a non-negative integer." }, { status: 400 });
          }
          updates.push("price = ?");
          values.push(price);
        }
        if (category !== undefined) {
          if (typeof category !== "string" || !category.trim()) {
            return NextResponse.json({ error: "Category cannot be empty." }, { status: 400 });
          }
          updates.push("category = ?");
          values.push(category.trim());
        }
        if (!updates.length) {
          return NextResponse.json({ error: "No editable fields supplied." }, { status: 400 });
        }
        await access.env.DB.prepare(`UPDATE notes SET ${updates.join(", ")} WHERE id = ?`)
          .bind(...values, id)
          .run();
        details = `updated ${updates.map((update) => update.split(" ")[0]).join(",")}`;
        break;
      }
      default:
        return NextResponse.json({ error: "Unsupported note action." }, { status: 400 });
    }

    await logAdminAction(access.env.DB, access.admin.id, String(action), "note", id, details);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to update note" },
      { status: 500 }
    );
  }
}
