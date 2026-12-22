"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, ShieldCheck, IndianRupee, Search } from "lucide-react";

interface NoteCard {
  id: string;
  title: string;
  description: string | null;
  price: number;
  seller_name: string | null;
}

interface NotesResponse {
  notes?: NoteCard[];
}

interface OrderResponse {
  error?: string;
}

export default function HomePage() {
  const [notes, setNotes] = useState<NoteCard[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [buyingId, setBuyingId] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    fetch("/api/notes")
      .then((r) => r.json() as Promise<NotesResponse>)
      .then((d) => setNotes(d.notes || []))
      .finally(() => setLoading(false));
  }, []);

  async function handleBuy(noteId: string) {
    setBuyingId(noteId);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note_id: noteId }),
      });
      const data = (await res.json()) as OrderResponse;
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      if (!res.ok) {
        alert(data.error || "Order failed");
        return;
      }
      alert("Note unlocked! Dashboard se watermarked PDF download kar lo.");
      router.push("/dashboard");
    } finally {
      setBuyingId(null);
    }
  }

  const filtered = notes.filter(
    (n) =>
      n.title?.toLowerCase().includes(query.toLowerCase()) ||
      n.description?.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <section className="rounded-2xl bg-gradient-to-br from-[#111827] to-[#0B1120] border border-gray-800 p-6 sm:p-10 text-center space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 text-xs font-medium">
          <ShieldCheck className="w-4 h-4" />
          <span>100% Cloudflare Powered • Instant Watermarked PDFs</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">
          Toppers ke Notes, <span className="text-cyan-400">Seedhe Phone Par</span>
        </h1>
        <p className="text-gray-400 max-w-xl mx-auto text-sm sm:text-base">
          Apne handwritten ya typed study notes upload karke earn karo, ya verified exam notes instant download karo.
        </p>

        <div className="max-w-md mx-auto relative pt-2">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-5" />
          <input
            type="text"
            placeholder="Search notes (e.g. Chemistry, SSC, CDS)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#070B14] border border-gray-700 text-sm focus:outline-none focus:border-cyan-400"
          />
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <FileText className="w-5 h-5 text-amber-400" />
          <span>Latest Study Notes</span>
        </h2>

        {loading ? (
          <p className="text-gray-400 text-sm">Notes load ho rahe hain...</p>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-gray-800 bg-[#111827] p-8 text-center text-gray-400 text-sm">
            Abhi koi notes nahi mile. Pehla note upload karne ke liye upar <b>Sell Notes</b> par tap karo!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((note) => (
              <div key={note.id} className="rounded-xl border border-gray-800 bg-[#111827] p-5 flex flex-col justify-between gap-4 hover:border-cyan-500/40 transition">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-base line-clamp-2">{note.title}</h3>
                    <span className="shrink-0 inline-flex items-center px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-400 font-bold text-sm">
                      <IndianRupee className="w-3.5 h-3.5" />
                      {note.price}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 line-clamp-3">{note.description || "Verified study material."}</p>
                  <p className="text-xs text-gray-500">By {note.seller_name || "Pannay Creator"}</p>
                </div>

                <button
                  onClick={() => handleBuy(note.id)}
                  disabled={buyingId === note.id}
                  className="w-full py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-gray-950 font-semibold text-sm transition disabled:opacity-50"
                >
                  {buyingId === note.id ? "Processing..." : note.price === 0 ? "Unlock Free PDF" : `Buy for ₹${note.price}`}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
