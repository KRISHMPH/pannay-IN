import { NextResponse } from "next/server";
import { getEnv } from "@/lib/cloudflare";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  try {
    const env = await getEnv();
    const { results } = await env.DB.prepare(
      `SELECT notes.id, notes.title, notes.description, notes.price, notes.created_at, users.full_name as seller_name
       FROM notes
       LEFT JOIN users ON notes.seller_id = users.id
       ORDER BY notes.created_at DESC`
    ).all();

    return NextResponse.json({ notes: results || [] });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Failed to load notes" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const env = await getEnv();
    const session = await getSessionUser(env.AUTH_SECRET);
    if (!session) {
      return NextResponse.json({ error: "Notes upload karne ke liye login karo." }, { status: 401 });
    }

    const formData = await req.formData();
    const title = String(formData.get("title") || "").trim();
    const description = String(formData.get("description") || "").trim();
    const price = Number(formData.get("price") || 0);
    const file = formData.get("file") as File | null;

    if (!title || !file || file.type !== "application/pdf") {
      return NextResponse.json({ error: "Title aur valid PDF file zaroori hai." }, { status: 400 });
    }

    const noteId = crypto.randomUUID();
    const fileKey = `notes/${session.id}/${noteId}.pdf`;
    const arrayBuffer = await file.arrayBuffer();

    await env.NOTES_BUCKET.put(fileKey, arrayBuffer, {
      httpMetadata: { contentType: "application/pdf" },
    });

    await env.DB.prepare(
      "INSERT INTO notes (id, seller_id, title, description, price, file_key) VALUES (?, ?, ?, ?, ?, ?)"
    )
      .bind(noteId, session.id, title, description, Math.max(0, Math.round(price)), fileKey)
      .run();

    return NextResponse.json({ success: true, id: noteId });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Upload failed" }, { status: 500 });
  }
}
