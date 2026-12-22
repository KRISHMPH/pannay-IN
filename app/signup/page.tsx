"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function SignupPage() {
  const [full_name, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [referred_by, setReferredBy] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name, phone, email, password, referred_by }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Signup failed");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto mt-10 rounded-2xl border border-gray-800 bg-[#111827] p-6 space-y-5">
      <h1 className="text-2xl font-bold">Create Account</h1>
      {error && <p className="text-sm text-red-400 bg-red-500/10 p-3 rounded-lg">{error}</p>}
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <input
          type="text"
          required
          placeholder="Full Name"
          value={full_name}
          onChange={(e) => setFullName(e.target.value)}
          className="w-full px-4 py-2.5 rounded-lg bg-[#070B14] border border-gray-700 text-sm focus:border-cyan-400 outline-none"
        />
        <input
          type="tel"
          placeholder="Phone Number (Optional)"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="w-full px-4 py-2.5 rounded-lg bg-[#070B14] border border-gray-700 text-sm focus:border-cyan-400 outline-none"
        />
        <input
          type="email"
          required
          placeholder="Email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full px-4 py-2.5 rounded-lg bg-[#070B14] border border-gray-700 text-sm focus:border-cyan-400 outline-none"
        />
        <input
          type="password"
          required
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full px-4 py-2.5 rounded-lg bg-[#070B14] border border-gray-700 text-sm focus:border-cyan-400 outline-none"
        />
        <input
          type="text"
          placeholder="Referral Code (Optional)"
          value={referred_by}
          onChange={(e) => setReferredBy(e.target.value)}
          className="w-full px-4 py-2.5 rounded-lg bg-[#070B14] border border-gray-700 text-sm focus:border-amber-400 outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-gray-950 font-semibold text-sm transition"
        >
          {loading ? "Creating account..." : "Sign Up"}
        </button>
      </form>
      <p className="text-xs text-gray-400 text-center">
        Pehle se account hai?{" "}
        <Link href="/login" className="text-cyan-400 hover:underline">
          Login karo
        </Link>
      </p>
    </div>
  );
}
