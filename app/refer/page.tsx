"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Copy, Gift, ShoppingBag, UserPlus } from "lucide-react";

const steps = [
  { title: "Friend signs up", amount: "₹2", Icon: UserPlus, detail: "They join using your referral link." },
  { title: "Their first qualifying buy", amount: "₹3", Icon: ShoppingBag, detail: "Paid order of ₹10 or more." },
  { title: "Their second qualifying buy", amount: "₹5", Icon: Gift, detail: "Earn again on their next qualifying purchase." },
];

export default function ReferPage() {
  const [copied, setCopied] = useState(false);
  const [shareLink, setShareLink] = useState("");

  async function copyLink() {
    try {
      let link = shareLink;
      if (!link) {
        const response = await fetch("/api/referrals/me");
        const result = await response.json() as { share_link?: string; error?: string };
        if (!response.ok || !result.share_link) {
          window.location.href = `/login?next=${encodeURIComponent("/refer")}`;
          return;
        }
        link = result.share_link;
        setShareLink(link);
      }
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `/login?next=${encodeURIComponent("/refer")}`;
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <section className="rounded-3xl border border-violet-200/10 bg-gradient-to-br from-violet-950/60 to-slate-900 p-7 sm:p-10">
        <span className="text-xs font-bold uppercase tracking-[.2em] text-violet-200">Refer &amp; Earn</span>
        <h1 className="mt-3 text-3xl font-black text-white sm:text-5xl">Good notes are better shared.</h1>
        <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-300">Invite a friend to pannay.in and earn up to ₹10 in wallet rewards as they explore and purchase useful study notes.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button onClick={() => void copyLink()} className="inline-flex items-center gap-2 rounded-xl bg-violet-200 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-white">
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied ? "Link copied" : "Get your referral link"}
          </button>
          <Link href="/signup" className="rounded-xl border border-white/15 px-5 py-3 text-sm font-semibold text-white hover:bg-white/5">Create account</Link>
        </div>
      </section>
      <section className="grid gap-3 sm:grid-cols-3">
        {steps.map(({ title, amount, Icon, detail }, index) => (
          <article key={title} className="rounded-2xl border border-white/10 bg-slate-900/80 p-5">
            <div className="flex items-center justify-between">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-200/10 text-violet-200"><Icon className="h-5 w-5" /></span>
              <span className="text-2xl font-black text-white">{amount}</span>
            </div>
            <p className="mt-5 text-sm font-bold text-white">{index + 1}. {title}</p>
            <p className="mt-2 text-xs leading-5 text-slate-400">{detail}</p>
          </article>
        ))}
      </section>
      <p className="text-center text-xs text-slate-500">Referral rewards are subject to our Terms and anti-abuse checks. Qualifying purchases must be ₹10 or more.</p>
    </div>
  );
}
