"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Upload, LayoutDashboard, LogOut, LogIn, ShieldCheck } from "lucide-react";

interface NavbarUser {
  wallet_balance: number;
  role: string;
}

interface UserResponse {
  user?: NavbarUser | null;
}

export default function Navbar() {
  const [user, setUser] = useState<NavbarUser | null>(null);
  const router = useRouter();

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json() as Promise<UserResponse>)
      .then((d) => setUser(d.user || null))
      .catch(() => {});
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/login");
    router.refresh();
  }

  return (
    <nav className="border-b border-gray-800 bg-[#0B1120]/90 backdrop-blur sticky top-0 z-50">
      <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-bold text-xl tracking-tight">
          <BookOpen className="w-6 h-6 text-cyan-400" />
          <span>
            PANNAY<span className="text-amber-400">.IN</span>
          </span>
        </Link>

        <div className="flex items-center gap-3 text-sm">
          <Link href="/upload" className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 transition">
            <Upload className="w-4 h-4 text-cyan-400" />
            <span className="hidden sm:inline">Sell Notes</span>
          </Link>

          {user ? (
            <>
              <Link href="/dashboard" className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/20 transition">
                <LayoutDashboard className="w-4 h-4" />
                <span>₹{user.wallet_balance || 0}</span>
              </Link>
              {user.role === "admin" && (
                <Link href="/admin" aria-label="Admin panel" className="inline-flex items-center gap-1 rounded-lg bg-gray-800 px-2 py-1.5 text-xs text-cyan-300 hover:bg-gray-700 sm:px-3 sm:text-sm">
                  <ShieldCheck className="h-4 w-4" />
                  <span className="hidden sm:inline">Admin</span>
                </Link>
              )}
              <button onClick={handleLogout} className="p-2 rounded-lg text-gray-400 hover:text-red-400 hover:bg-gray-800 transition" title="Logout">
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <Link href="/login" className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-cyan-500 text-gray-950 font-semibold hover:bg-cyan-400 transition">
              <LogIn className="w-4 h-4" />
              <span>Login</span>
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
