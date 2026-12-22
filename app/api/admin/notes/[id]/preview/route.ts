import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";

interface NoteFile {
  file_key: string;
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const access = await requireAdmin();
  if ("response" in access) return access.response;

  try {
    const { id } = await context.params;
    const note = await access.env.DB.prepare("SELECT file_key FROM notes WHERE id = ?")
      .bind(id)
      .first<NoteFile>();
    if (!note) return NextResponse.json({ error: "Note not found." }, { status: 404 });

    const file = await access.env.NOTES_BUCKET.get(note.file_key);
    if (!file) return NextResponse.json({ error: "PDF not found in storage." }, { status: 404 });

    return new Response(file.body, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": "inline",
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to preview PDF" },
      { status: 500 }
    );
  }
}
