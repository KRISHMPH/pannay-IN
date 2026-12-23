"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowDownWideNarrow, ArrowUpRight, Search, Sparkles } from "lucide-react";
import BuyWithRazorpay from "@/components/BuyWithRazorpay";
import { NOTE_CATEGORIES } from "@/lib/site-config";

interface NoteCard {
  id: string;
  title: string;
  description: string | null;
  price: number;
  category: string | null;
  seller_name: string | null;
  is_featured: number;
}

interface NotesResponse { notes?: NoteCard[]; error?: string; }

const categoryFilters = [
  "All",
  "SSC/UPSC/Defence",
  "B.Sc/College",
  "Tech/Coding",
  "School",
  "General",
] as const;

export default function HomePage() {
  const [notes, setNotes] = useState<NoteCard[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<(typeof categoryFilters)[number]>("All");
  const [sort, setSort] = useState("newest");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/notes")
      .then(async (response) => {
        const data = await response.json() as NotesResponse;
        if (!response.ok) throw new Error(data.error || "Unable to load notes.");
        setNotes(data.notes || []);
      })
      .catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "Unable to load notes."))
      .finally(() => setLoading(false));
  }, []);

  const shownNotes = useMemo(() => {
    const filtered = notes.filter((note) => {
      const matchesCategory = category === "All" || note.category === category;
      const text = `${note.title} ${note.description || ""} ${note.category || ""}`.toLowerCase();
      return matchesCategory && text.includes(query.toLowerCase().trim());
    });
    return filtered.sort((a, b) => {
      if (a.is_featured !== b.is_featured) return b.is_featured - a.is_featured;
      if (sort === "low") return a.price - b.price;
      if (sort === "high") return b.price - a.price;
      return 0;
    });
  }, [category, notes, query, sort]);

  return (
    <div className="space-y-8">
      <section className="overflow-hidden rounded-[2rem] border border-cyan-100/10 bg-gradient-to-br from-cyan-950/70 via-slate-900 to-slate-900 p-6 shadow-2xl shadow-cyan-950/20 sm:p-9">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan-200/15 bg-cyan-100/5 px-3 py-1.5 text-xs font-semibold text-cyan-100">
            <Sparkles className="h-3.5 w-3.5" /> Notes picked for your next study session
          </div>
          <h1 className="text-3xl font-black tracking-tight text-white sm:text-5xl">
            Find your next <span className="text-cyan-300">aha moment.</span>
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">
            Browse practical study notes from students and creators. Clear, focused, ready when you are.
          </p>
          <label className="mx-auto mt-6 flex max-w-2xl items-center gap-3 rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 shadow-lg">
            <Search className="h-5 w-5 shrink-0 text-cyan-200" />
            <input
              aria-label="Search notes"
              type="search"
              placeholder="Search subjects, exams or topics..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
            />
          </label>
        </div>
      </section>

      <section aria-label="Browse notes" className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {categoryFilters.map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={category === item}
                onClick={() => setCategory(item)}
                className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-semibold ${category === item ? "border-cyan-200/40 bg-cyan-200/10 text-cyan-100" : "border-white/10 bg-white/[0.03] text-slate-400 hover:text-white"}`}
              >
                {item}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 self-end text-xs text-slate-400">
            <ArrowDownWideNarrow className="h-4 w-4" />
            <span className="sr-only">Sort notes</span>
            <select value={sort} onChange={(event) => setSort(event.target.value)} className="rounded-lg border border-white/10 bg-slate-900 px-2.5 py-2 text-slate-200">
              <option value="newest">Newest</option>
              <option value="low">Price: Low to High</option>
              <option value="high">Price: High to Low</option>
            </select>
          </label>
        </div>

        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.2em] text-cyan-300">Marketplace</p>
            <h2 className="mt-1 text-xl font-bold text-white">Explore notes</h2>
          </div>
          <Link href="/upload" className="text-xs font-semibold text-cyan-200 hover:text-white">Share your notes <ArrowUpRight className="inline h-3.5 w-3.5" /></Link>
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, index) => <div key={index} className="h-64 animate-pulse rounded-2xl border border-white/5 bg-white/[0.035]" />)}
          </div>
        ) : error ? (
          <div role="alert" className="rounded-2xl border border-rose-300/15 bg-rose-300/5 p-6 text-sm text-rose-100">{error}</div>
        ) : shownNotes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-5 py-12 text-center">
            <h3 className="font-semibold text-white">No notes match just yet</h3>
            <p className="mt-2 text-sm text-slate-400">Try another search or category, or check back soon.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shownNotes.map((note) => (
              <article key={note.id} className={`flex min-h-[250px] flex-col justify-between rounded-2xl border bg-slate-900/80 p-5 shadow-lg shadow-black/10 ${note.is_featured ? "border-amber-200/25 ring-1 ring-amber-100/5" : "border-white/[0.07]"}`}>
                <div>
                  <div className="mb-4 flex items-start justify-between gap-2">
                    <span className="rounded-full border border-cyan-100/10 bg-cyan-100/5 px-2.5 py-1 text-[11px] font-semibold text-cyan-100">{note.category || NOTE_CATEGORIES[4]}</span>
                    <div className="text-right">
                      {note.is_featured === 1 && <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-amber-200">Featured</span>}
                      <span className="text-lg font-extrabold text-white">₹{note.price}</span>
                    </div>
                  </div>
                  <Link href={`/notes/${encodeURIComponent(note.id)}`} className="group">
                    <h3 className="line-clamp-2 text-base font-bold text-white group-hover:text-cyan-100">{note.title}</h3>
                    <p className="mt-2 line-clamp-3 text-xs leading-5 text-slate-400">{note.description || "Curated study material for your next learning goal."}</p>
                  </Link>
                  <p className="mt-4 text-xs text-slate-500">By <span className="text-slate-300">{note.seller_name || "Pannay creator"}</span></p>
                </div>
                <div className="mt-5 grid grid-cols-[.8fr_1.2fr] gap-2">
                  <Link href={`/notes/${encodeURIComponent(note.id)}`} className="flex items-center justify-center rounded-xl border border-white/10 px-3 py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/5">View</Link>
                  {note.price > 0 ? (
                    <BuyWithRazorpay noteId={note.id} noteTitle={note.title} price={note.price} returnTo={`/notes/${note.id}`} />
                  ) : (
                    <Link href={`/notes/${encodeURIComponent(note.id)}`} className="flex items-center justify-center rounded-xl bg-cyan-300 px-3 py-2.5 text-xs font-bold text-slate-950">Free PDF</Link>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
