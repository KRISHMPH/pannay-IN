"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UploadCloud } from "lucide-react";
import { NOTE_CATEGORIES } from "@/lib/site-config";

export default function UploadPage() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("49");
  const [category, setCategory] = useState<string>(NOTE_CATEGORIES[0]);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setError("PDF file select karo.");
      return;
    }
    if (file.type !== "application/pdf") {
      setError("Choose a PDF file.");
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setError("PDF must be 25 MB or smaller.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("title", title);
      formData.append("description", description);
      formData.append("price", price);
      formData.append("category", category);
      formData.append("file", file);

      const res = await fetch("/api/notes", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as { error?: string };
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      if (!res.ok) {
        setError(data.error || "Upload failed");
        return;
      }
      setSuccess(true);
      setTitle("");
      setDescription("");
      setPrice("49");
      setFile(null);
      router.refresh();
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Upload failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto mt-4 max-w-xl space-y-5 rounded-3xl border border-white/10 bg-slate-900/80 p-6 shadow-2xl sm:p-8">
      <div className="flex items-center gap-2">
        <UploadCloud className="w-6 h-6 text-cyan-400" />
        <h1 className="text-2xl font-bold">Upload & Sell Notes</h1>
      </div>
      {error && <p role="alert" className="rounded-xl border border-rose-200/10 bg-rose-300/5 p-3 text-sm text-rose-200">{error}</p>}
      {success && <p role="status" className="rounded-xl border border-emerald-200/10 bg-emerald-300/5 p-3 text-sm text-emerald-100">Upload received. Your note is Pending Admin Approval and will appear in Explore once approved.</p>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="text"
          required
          placeholder="Note Title (e.g., B.Sc Chemistry Organic Notes)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500"
        />
        <textarea
          rows={3}
          placeholder="Short description (chapters covered, exam focus...)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500"
        />
        <label className="block space-y-1.5 text-xs font-medium text-slate-400">
          Category
          <select value={category} onChange={(event) => setCategory(event.target.value)} className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white">
            {NOTE_CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <input
          type="number"
          min="0"
          required
          placeholder="Price in ₹ (0 for free)"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white outline-none"
        />
        <label className="block space-y-2 rounded-2xl border border-dashed border-white/15 bg-slate-950/60 p-4 text-sm text-slate-300">
          <span className="font-semibold">PDF file <span className="font-normal text-slate-500">· maximum 25 MB</span></span>
          <input type="file" accept="application/pdf,.pdf" required onChange={(event) => {
            const selected = event.target.files?.[0] || null;
            if (selected && (selected.type !== "application/pdf" || selected.size > 25 * 1024 * 1024)) {
              setError(selected.size > 25 * 1024 * 1024 ? "PDF must be 25 MB or smaller." : "Choose a PDF file.");
              setFile(null);
              event.target.value = "";
              return;
            }
            setError("");
            setFile(selected);
          }} className="block w-full text-xs text-slate-400 file:mr-3 file:rounded-lg file:border-0 file:bg-cyan-200/10 file:px-3 file:py-2 file:font-semibold file:text-cyan-100" />
          {file && <span className="block text-xs text-slate-400">{file.name} · {(file.size / (1024 * 1024)).toFixed(1)} MB</span>}
        </label>
        <button
          type="submit"
          disabled={loading || !file}
          className="w-full rounded-xl bg-cyan-300 py-3 font-bold text-slate-950 hover:bg-cyan-200 disabled:opacity-50"
        >
          {loading ? "Uploading to R2..." : "Publish Note"}
        </button>
      </form>
    </div>
  );
}
