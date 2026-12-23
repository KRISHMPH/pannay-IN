import { Mail, Instagram, Youtube, Send } from "lucide-react";
import { SITE_CONFIG } from "@/lib/site-config";

export const metadata = { title: "Contact" };

export default function ContactPage() {
  const socials = [
    { label: "Instagram", href: SITE_CONFIG.SOCIAL_LINKS.instagram, Icon: Instagram },
    { label: "YouTube", href: SITE_CONFIG.SOCIAL_LINKS.youtube, Icon: Youtube },
    { label: "X", href: SITE_CONFIG.SOCIAL_LINKS.x, Icon: null },
    { label: "Telegram", href: SITE_CONFIG.SOCIAL_LINKS.telegram, Icon: Send },
  ];
  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <header><p className="text-xs font-bold uppercase tracking-[.2em] text-cyan-300">We are here to help</p><h1 className="mt-2 text-3xl font-black text-white">Contact pannay.in</h1></header>
      <section className="rounded-3xl border border-white/10 bg-slate-900/80 p-6 sm:p-8">
        <h2 className="font-bold text-white">Support</h2>
        <p className="mt-2 text-sm leading-6 text-slate-300">For account, purchase, download, seller or payout support, email us. We typically respond within 24–48 hours.</p>
        <a href={`mailto:${SITE_CONFIG.SUPPORT_EMAIL}`} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-cyan-200 px-4 py-3 text-sm font-bold text-slate-950"><Mail className="h-4 w-4" />{SITE_CONFIG.SUPPORT_EMAIL}</a>
      </section>
      <section className="rounded-3xl border border-white/10 bg-slate-900/80 p-6 sm:p-8">
        <h2 className="font-bold text-white">Copyright / DMCA takedown requests</h2>
        <p className="mt-2 text-sm leading-6 text-slate-300">If you own rights to material listed here and believe it is used without permission, email {SITE_CONFIG.COPYRIGHT_EMAIL} with the work identified, the note URL, your contact details, a statement of good-faith belief, and confirmation that you are the rights holder or authorized representative. We review complete notices and may remove or restrict access to reported material.</p>
      </section>
      <section className="rounded-3xl border border-white/10 bg-slate-900/80 p-6 sm:p-8">
        <h2 className="font-bold text-white">Follow us</h2>
        <div className="mt-4 flex flex-wrap gap-3">{socials.map(({ label, href, Icon }) => <a key={label} href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm text-slate-200 hover:bg-white/5">{Icon ? <Icon className="h-4 w-4" /> : <span className="font-bold">X</span>}{label}</a>)}</div>
      </section>
    </article>
  );
}
