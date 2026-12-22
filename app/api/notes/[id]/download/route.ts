import { NextResponse } from "next/server";
import { PDFDocument, rgb, degrees, StandardFonts } from "pdf-lib";
import { getEnv } from "@/lib/cloudflare";
import { getSessionUser } from "@/lib/auth";

interface NoteDownloadRow {
  id: string;
  seller_id: string;
  title: string;
  price: number;
  file_key: string;
}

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

    const user = await env.DB.prepare("SELECT is_blocked FROM users WHERE id = ?")
      .bind(session.id)
      .first<{ is_blocked: number }>();
    if (!user || user.is_blocked === 1) {
      return NextResponse.json({ error: "This account cannot download notes." }, { status: 403 });
    }

    const note = await env.DB.prepare("SELECT id, seller_id, title, price, file_key FROM notes WHERE id = ?")
      .bind(noteId)
      .first<NoteDownloadRow>();
    if (!note) {
      return NextResponse.json({ error: "Note nahi mila." }, { status: 404 });
    }

    // Check if user is seller, note is free, or user has a paid order
    const isFree = Number(note.price) === 0;
    const isSeller = note.seller_id === session.id;
    let hasPurchased = false;
    let purchaseOrderId: string | null = null;

    if (!isFree && !isSeller) {
      const order = await env.DB.prepare(
        "SELECT id, download_count, download_limit FROM orders WHERE buyer_id = ? AND note_id = ? AND status = 'paid' ORDER BY created_at DESC LIMIT 1"
      )
        .bind(session.id, noteId)
        .first<{ id: string; download_count: number; download_limit: number }>();
      hasPurchased = !!order;
      purchaseOrderId = order?.id ?? null;
      if (order && order.download_count >= order.download_limit) {
        return NextResponse.json({ error: "Download limit reached." }, { status: 403 });
      }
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

    if (!isFree && !isSeller) {
      const claimed = await env.DB.prepare(
        "UPDATE orders SET download_count = download_count + 1 WHERE id = ? AND buyer_id = ? AND note_id = ? AND status = 'paid' AND download_count < download_limit RETURNING id"
      )
        .bind(purchaseOrderId, session.id, noteId)
        .first<{ id: string }>();
      if (!claimed) {
        return NextResponse.json({ error: "Download limit reached." }, { status: 403 });
      }
    }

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
