"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { BookOpen, LayoutDashboard, LogIn, LogOut, ShieldCheck, Upload, Users } from "lucide-react";
import PannayLogo from "@/components/PannayLogo";

interface NavbarUser {
  wallet_balance: number;
  role: string;
}

interface UserResponse {
  user?: NavbarUser | null;
}

const mobileItems = [
  { href: "/", label: "Explore", Icon: BookOpen },
  { href: "/upload", label: "Upload", Icon: Upload },
  { href: "/refer", label: "Refer", Icon: Users },
  { href: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
];

export default function Navbar() {
  const [user, setUser] = useState<NavbarUser | null>(null);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    fetch("/api/auth/me")
      .then((response) => response.json() as Promise<UserResponse>)
      .then((data) => setUser(data.user || null))
      .catch(() => setUser(null));
  }, [pathname]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/");
    router.refresh();
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/85 backdrop-blur-xl">
        <nav className="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-4 px-4" aria-label="Main navigation">
          <PannayLogo />
          <div className="hidden items-center gap-1 text-sm md:flex">
            <Link href="/" className="rounded-lg px-3 py-2 text-slate-300 hover:bg-white/5 hover:text-white">Explore</Link>
            <Link href="/upload" className="rounded-lg px-3 py-2 text-slate-300 hover:bg-white/5 hover:text-white">Upload</Link>
            <Link href="/refer" className="rounded-lg px-3 py-2 text-slate-300 hover:bg-white/5 hover:text-white">Refer &amp; Earn</Link>
          </div>
          <div className="flex items-center gap-2">
            {user ? (
              <>
                <Link href="/dashboard" className="rounded-xl border border-cyan-300/20 bg-cyan-300/10 px-3 py-2 text-xs font-semibold text-cyan-100 sm:text-sm">
                  ₹{user.wallet_balance || 0}
                </Link>
                {user.role === "admin" && (
                  <Link href="/admin" aria-label="Admin panel" className="rounded-lg p-2 text-cyan-200 hover:bg-white/5">
                    <ShieldCheck className="h-4 w-4" />
                  </Link>
                )}
                <button onClick={handleLogout} aria-label="Log out" className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-rose-300">
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <Link href="/login" className="inline-flex items-center gap-2 rounded-xl bg-cyan-300 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-cyan-200">
                <LogIn className="h-4 w-4" /><span>Log in</span>
              </Link>
            )}
          </div>
        </nav>
      </header>
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-white/10 bg-slate-950/95 px-2 pb-[max(.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-xl md:hidden" aria-label="Mobile navigation">
        {mobileItems.map(({ href, label, Icon }) => {
          const active = pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg text-[11px] font-medium ${active ? "text-cyan-200" : "text-slate-500"}`}>
              <Icon className="h-[18px] w-[18px]" />
              {label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
