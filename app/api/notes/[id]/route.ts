import { NextResponse } from "next/server";
import { getEnv } from "@/lib/cloudflare";
import { getSessionUser } from "@/lib/auth";

interface NoteDetail {
  id: string;
  seller_id: string;
  title: string;
  description: string | null;
  price: number;
  category: string | null;
  status: string;
  rejection_reason: string | null;
  seller_name: string | null;
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const env = await getEnv();
    const note = await env.DB.prepare(
      `SELECT notes.id, notes.seller_id, notes.title, notes.description, notes.price,
              notes.category, notes.status, notes.rejection_reason, users.full_name AS seller_name
       FROM notes LEFT JOIN users ON users.id = notes.seller_id WHERE notes.id = ?`
    ).bind(id).first<NoteDetail>();
    if (!note || note.status !== "approved") {
      return NextResponse.json({ error: "Note not found." }, { status: 404 });
    }

    const session = await getSessionUser(env.AUTH_SECRET);
    let purchased = false;
    if (session) {
      purchased = !!await env.DB.prepare(
        "SELECT id FROM orders WHERE buyer_id = ? AND note_id = ? AND status = 'paid' LIMIT 1"
      ).bind(session.id, id).first<{ id: string }>();
    }
    return NextResponse.json({
      note: {
        id: note.id,
        title: note.title,
        description: note.description,
        price: note.price,
        category: note.category,
        seller_name: note.seller_name,
      },
      purchased,
      loggedIn: Boolean(session),
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to load note." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const env = await getEnv();
    const session = await getSessionUser(env.AUTH_SECRET);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const user = await env.DB.prepare(
      "SELECT is_blocked FROM users WHERE id = ?"
    ).bind(session.id).first<{ is_blocked: number }>();
    if (!user || user.is_blocked !== 0) {
      return NextResponse.json({ error: "This account cannot update notes." }, { status: 403 });
    }
    const { id } = await context.params;
    const body = await req.json() as { action?: unknown };
    if (body.action === "hide") {
      const result = await env.DB.prepare(
        "UPDATE notes SET status = 'hidden' WHERE id = ? AND seller_id = ? AND status = 'approved'"
      ).bind(id, session.id).run();
      if ((result.meta.changes ?? 0) !== 1) {
        return NextResponse.json({ error: "Only your approved notes can be hidden." }, { status: 409 });
      }
    } else if (body.action === "resubmit") {
      const result = await env.DB.prepare(
        "UPDATE notes SET status = 'pending', rejection_reason = NULL WHERE id = ? AND seller_id = ? AND status = 'rejected'"
      ).bind(id, session.id).run();
      if ((result.meta.changes ?? 0) !== 1) {
        return NextResponse.json({ error: "Only your rejected notes can be resubmitted." }, { status: 409 });
      }
    } else {
      return NextResponse.json({ error: "Unsupported note action." }, { status: 400 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to update note." },
      { status: 500 }
    );
  }
}
