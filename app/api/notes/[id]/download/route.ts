import { NextResponse } from "next/server";
import { PDFDocument, rgb, degrees, StandardFonts } from "pdf-lib";
import { getEnv } from "@/lib/cloudflare";
import { getSessionUser } from "@/lib/auth";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: noteId } = await context.params;
    const env = await getEnv();
    const session = await getSessionUser(env.AUTH_SECRET);
    if (!session) {
      return NextResponse.json({ error: "Download karne ke liye login karo." }, { status: 401 });
    }

    const note: any = await env.DB.prepare("SELECT * FROM notes WHERE id = ?").bind(noteId).first();
    if (!note) {
      return NextResponse.json({ error: "Note nahi mila." }, { status: 404 });
    }

    // Check if user is seller, note is free, or user has a paid order
    const isFree = Number(note.price) === 0;
    const isSeller = note.seller_id === session.id;
    let hasPurchased = false;

    if (!isFree && !isSeller) {
      const order = await env.DB.prepare(
        "SELECT id FROM orders WHERE buyer_id = ? AND note_id = ? AND status = 'paid'"
      )
        .bind(session.id, noteId)
        .first();
      hasPurchased = !!order;
    }

    if (!isFree && !isSeller && !hasPurchased) {
      return NextResponse.json({ error: "Pehle ye note purchase karo." }, { status: 403 });
    }

    const r2Object = await env.NOTES_BUCKET.get(note.file_key);
    if (!r2Object) {
      return NextResponse.json({ error: "PDF file storage mein nahi mili." }, { status: 404 });
    }

    const pdfBytes = await r2Object.arrayBuffer();
    const pdfDoc = await PDFDocument.load(pdfBytes);
    const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const pages = pdfDoc.getPages();

    const watermarkText = `PANNAY.IN • Licensed to ${session.email}`;

    for (const page of pages) {
      const { width, height } = page.getSize();
      page.drawText(watermarkText, {
        x: width * 0.12,
        y: height * 0.25,
        size: 22,
        font,
        color: rgb(0.13, 0.83, 0.93),
        opacity: 0.18,
        rotate: degrees(45),
      });
    }

    const watermarkedBytes = await pdfDoc.save();
    const safeTitle = note.title.replace(/[^a-zA-Z0-9_-]/g, "_");

    return new NextResponse(Buffer.from(watermarkedBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${safeTitle}_pannay.pdf"`,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Download failed" }, { status: 500 });
  }
}
