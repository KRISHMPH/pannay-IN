"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Download, ShieldCheck } from "lucide-react";
import BuyWithRazorpay from "@/components/BuyWithRazorpay";

interface NoteDetail {
  id: string;
  title: string;
  description: string | null;
  price: number;
  category: string | null;
  seller_name: string | null;
}

interface DetailResponse {
  note?: NoteDetail;
  purchased?: boolean;
  loggedIn?: boolean;
  error?: string;
}

export default function NoteDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [detail, setDetail] = useState<DetailResponse | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/notes/${encodeURIComponent(params.id)}`)
      .then(async (response) => {
        const data = await response.json() as DetailResponse;
        if (!response.ok) throw new Error(data.error || "Unable to load note.");
        setDetail(data);
      })
      .catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "Unable to load note."));
  }, [params.id]);

  if (error) return <p role="alert" className="rounded-2xl border border-rose-200/20 bg-rose-300/5 p-5 text-rose-100">{error}</p>;
  if (!detail?.note) return <div className="h-72 animate-pulse rounded-3xl bg-white/5" />;
  const note = detail.note;

  return (
    <article className="mx-auto max-w-3xl">
      <Link href="/" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"><ArrowLeft className="h-4 w-4" /> Back to explore</Link>
      <div className="mt-5 rounded-3xl border border-white/10 bg-slate-900/80 p-6 shadow-2xl shadow-black/20 sm:p-9">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="rounded-full bg-cyan-100/5 px-3 py-1.5 text-xs font-semibold text-cyan-100">{note.category || "General"}</span>
          <span className="text-2xl font-black text-white">₹{note.price}</span>
        </div>
        <h1 className="mt-5 text-3xl font-black tracking-tight text-white sm:text-4xl">{note.title}</h1>
        <p className="mt-3 text-sm text-slate-400">Shared by <span className="font-semibold text-slate-200">{note.seller_name || "Pannay creator"}</span></p>
        <div className="my-7 h-px bg-white/10" />
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">About these notes</h2>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-300">{note.description || "This creator has not added a description."}</p>
        <div className="mt-7 flex items-start gap-3 rounded-2xl border border-cyan-100/10 bg-cyan-100/[0.035] p-4 text-xs leading-5 text-cyan-50/80">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan-200" />
          <span>Watermarked PDF · Personal use only · No resale or sharing</span>
        </div>
        <div className="mt-6">
          {detail.purchased || (note.price === 0 && detail.loggedIn) ? (
            <a href={`/api/notes/${encodeURIComponent(note.id)}/download`} className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-300 px-5 py-3 font-bold text-slate-950 hover:bg-cyan-200">
              <Download className="h-4 w-4" /> Download PDF
            </a>
          ) : detail.loggedIn ? (
            <BuyWithRazorpay noteId={note.id} noteTitle={note.title} price={note.price} returnTo={`/notes/${note.id}`} />
          ) : (
            <button type="button" onClick={() => router.push(`/login?next=${encodeURIComponent(`/notes/${note.id}`)}`)} className="w-full rounded-xl bg-cyan-300 px-5 py-3 font-bold text-slate-950 hover:bg-cyan-200">
              Log in to buy
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
