import Link from "next/link";
import { Instagram, Youtube, Send } from "lucide-react";
import { SITE_CONFIG } from "@/lib/site-config";
import PannayLogo from "@/components/PannayLogo";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-white/10 bg-slate-950/60">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr]">
        <div className="space-y-3">
          <PannayLogo />
          <p className="max-w-sm text-sm leading-6 text-slate-400">
            Study notes made easier to discover, share and learn from.
          </p>
        </div>
        <div>
          <h2 className="mb-3 text-sm font-semibold text-white">Explore</h2>
          <div className="grid gap-2 text-sm text-slate-400">
            <Link href="/">Explore notes</Link>
            <Link href="/upload">Upload notes</Link>
            <Link href="/refer">Refer &amp; Earn</Link>
            <Link href="/contact">Contact</Link>
          </div>
        </div>
        <div>
          <h2 className="mb-3 text-sm font-semibold text-white">Policies &amp; socials</h2>
          <div className="grid gap-2 text-sm text-slate-400">
            <Link href="/privacy">Privacy Policy</Link>
            <Link href="/terms">Terms &amp; Conditions</Link>
            <Link href="/refund">Refund Policy</Link>
          </div>
          <div className="mt-4 flex items-center gap-4 text-slate-400">
            <a href={SITE_CONFIG.SOCIAL_LINKS.instagram} aria-label="Instagram" target="_blank" rel="noreferrer"><Instagram className="h-4 w-4" /></a>
            <a href={SITE_CONFIG.SOCIAL_LINKS.youtube} aria-label="YouTube" target="_blank" rel="noreferrer"><Youtube className="h-4 w-4" /></a>
            <a href={SITE_CONFIG.SOCIAL_LINKS.x} aria-label="X" target="_blank" rel="noreferrer" className="text-sm font-bold">X</a>
            <a href={SITE_CONFIG.SOCIAL_LINKS.telegram} aria-label="Telegram" target="_blank" rel="noreferrer"><Send className="h-4 w-4" /></a>
          </div>
        </div>
      </div>
      <div className="border-t border-white/5 px-4 py-4 pb-20 text-center text-xs text-slate-500 md:pb-4">
        © {new Date().getFullYear()} pannay.in · Support: {SITE_CONFIG.SUPPORT_EMAIL}
      </div>
    </footer>
  );
}
