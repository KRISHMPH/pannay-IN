"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import PannayLogo from "@/components/PannayLogo";

export default function SignupPage() {
  const [full_name, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [referred_by, setReferredBy] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [referralBanner, setReferralBanner] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get("ref");
    if (ref) {
      setReferredBy(ref);
      setReferralBanner(true);
    }
  }, []);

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
    } catch (signupError) {
      setError(signupError instanceof Error ? signupError.message : "Unable to create account right now.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto mt-5 max-w-md space-y-5 rounded-3xl border border-white/10 bg-slate-900/80 p-6 shadow-2xl sm:p-8">
      <div className="space-y-4"><PannayLogo /><div><h1 className="text-2xl font-black text-white">Create your account</h1><p className="mt-1 text-sm text-slate-400">Join the pannay.in learning community.</p></div></div>
      {referralBanner && <p className="rounded-xl border border-violet-200/10 bg-violet-200/5 p-3 text-sm text-violet-100">Sign up &amp; explore — your friend earns rewards as you buy!</p>}
      {error && <p role="alert" className="rounded-xl border border-rose-200/10 bg-rose-300/5 p-3 text-sm text-rose-200">{error}</p>}
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <input
          type="text"
          required
          placeholder="Full Name"
          value={full_name}
          onChange={(e) => setFullName(e.target.value)}
          className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500"
        />
        <input
          type="tel"
          placeholder="Phone Number (Optional)"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500"
        />
        <input
          type="email"
          required
          placeholder="Email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500"
        />
        <div className="relative">
          <input type={showPassword ? "text" : "password"} required placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 pr-12 text-sm text-white outline-none placeholder:text-slate-500" />
          <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute inset-y-0 right-3 text-slate-400">{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
        </div>
        <input
          type="text"
          placeholder="Referral Code (Optional)"
          value={referred_by}
          onChange={(e) => setReferredBy(e.target.value)}
          className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500"
        />
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-cyan-300 py-3 font-bold text-slate-950 hover:bg-cyan-200 disabled:opacity-50"
        >
          {loading ? "Creating account..." : "Sign Up"}
        </button>
      </form>
      <p className="text-center text-sm text-slate-400">
        Pehle se account hai?{" "}
        <Link href="/login"         className="font-semibold text-cyan-200 hover:underline">
          Login karo
        </Link>
      </p>
    </div>
  );
}
