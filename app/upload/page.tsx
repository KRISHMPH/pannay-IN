"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UploadCloud } from "lucide-react";

export default function UploadPage() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("49");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setError("PDF file select karo.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("title", title);
      formData.append("description", description);
      formData.append("price", price);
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
      alert("Note successfully Cloudflare R2 par upload ho gaya!");
      router.push("/");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-lg mx-auto mt-6 rounded-2xl border border-gray-800 bg-[#111827] p-6 space-y-5">
      <div className="flex items-center gap-2">
        <UploadCloud className="w-6 h-6 text-cyan-400" />
        <h1 className="text-2xl font-bold">Upload & Sell Notes</h1>
      </div>
      {error && <p className="text-sm text-red-400 bg-red-500/10 p-3 rounded-lg">{error}</p>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="text"
          required
          placeholder="Note Title (e.g., B.Sc Chemistry Organic Notes)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full px-4 py-2.5 rounded-lg bg-[#070B14] border border-gray-700 text-sm focus:border-cyan-400 outline-none"
        />
        <textarea
          rows={3}
          placeholder="Short description (chapters covered, exam focus...)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full px-4 py-2.5 rounded-lg bg-[#070B14] border border-gray-700 text-sm focus:border-cyan-400 outline-none"
        />
        <input
          type="number"
          min="0"
          required
          placeholder="Price in ₹ (0 for free)"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          className="w-full px-4 py-2.5 rounded-lg bg-[#070B14] border border-gray-700 text-sm focus:border-amber-400 outline-none"
        />
        <input
          type="file"
          accept="application/pdf"
          required
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          className="w-full text-sm text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-gray-800 file:text-cyan-400 hover:file:bg-gray-700"
        />
        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-gray-950 font-semibold text-sm transition"
        >
          {loading ? "Uploading to R2..." : "Publish Note"}
        </button>
      </form>
    </div>
  );
}
