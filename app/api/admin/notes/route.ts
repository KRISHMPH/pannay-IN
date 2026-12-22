import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";

interface NoteRow {
  id: string;
  seller_id: string;
  seller_name: string | null;
  title: string;
  description: string | null;
  price: number;
  category: string | null;
  status: string;
  rejection_reason: string | null;
  is_featured: number;
  created_at: string;
}

export async function GET(req: Request) {
  const access = await requireAdmin();
  if ("response" in access) return access.response;

  try {
    const status = new URL(req.url).searchParams.get("status");
    const query = status
      ? access.env.DB.prepare(
          "SELECT notes.*, users.full_name AS seller_name FROM notes LEFT JOIN users ON users.id = notes.seller_id WHERE notes.status = ? ORDER BY notes.created_at DESC LIMIT 200"
        ).bind(status)
      : access.env.DB.prepare(
          "SELECT notes.*, users.full_name AS seller_name FROM notes LEFT JOIN users ON users.id = notes.seller_id ORDER BY notes.created_at DESC LIMIT 200"
        );
    const { results } = await query.all<NoteRow>();
    return NextResponse.json({ notes: results || [] });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to load notes" },
      { status: 500 }
    );
  }
}
