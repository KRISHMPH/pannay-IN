"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Download, Gift, Wallet } from "lucide-react";
import { SITE_CONFIG } from "@/lib/site-config";

interface DashboardUser {
  id: string;
  full_name: string;
  referral_code: string;
  wallet_balance: number;
  role: string;
}

interface PurchasedNote {
  order_id: string;
  note_id: string;
  title: string;
  amount: number;
  download_count: number;
  download_limit: number;
}

interface UploadedNote {
  id: string;
  title: string;
  price: number;
  status: string;
  rejection_reason: string | null;
  category: string | null;
}

interface Payout {
  id: string;
  amount: number;
  upi_id: string;
  status: string;
  utr_number: string | null;
  admin_note: string | null;
  created_at: string;
}

interface ReferralFriend {
  id: string;
  full_name: string;
  signup: number;
  first_buy: number;
  second_buy: number;
}

interface ReferralsData {
  share_link: string;
  total_earned: number;
  referrals: ReferralFriend[];
}

type DashboardTab = "Purchases" | "My Notes" | "Wallet & Payouts" | "Refer & Earn";

export default function DashboardPage() {
  const [user, setUser] = useState<DashboardUser | null>(null);
  const [purchased, setPurchased] = useState<PurchasedNote[]>([]);
  const [uploaded, setUploaded] = useState<UploadedNote[]>([]);
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [referrals, setReferrals] = useState<ReferralsData | null>(null);
  const [tab, setTab] = useState<DashboardTab>("Purchases");
  const [amount, setAmount] = useState("");
  const [upiId, setUpiId] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const router = useRouter();

  const loadData = useCallback(async () => {
    const responses = await Promise.all([
      fetch("/api/auth/me"),
      fetch("/api/orders"),
      fetch("/api/payouts"),
      fetch("/api/referrals/me"),
    ]);
    const [userData, ordersData, payoutData, referralData] = await Promise.all(
      responses.map((response) => response.json())
    ) as [
      { user?: DashboardUser | null },
      { purchased?: PurchasedNote[]; uploaded?: UploadedNote[] },
      { payouts?: Payout[] },
      ReferralsData
    ];
    if (!userData.user) {
      router.push("/login?next=%2Fdashboard");
      return;
    }
    setUser(userData.user);
    setPurchased(ordersData.purchased || []);
    setUploaded(ordersData.uploaded || []);
    setPayouts(payoutData.payouts || []);
    setReferrals(referralData);
  }, [router]);

  useEffect(() => {
    loadData().catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "Unable to load dashboard."))
      .finally(() => setLoading(false));
  }, [loadData]);

  async function copyReferralLink() {
    if (!referrals?.share_link) return;
    await navigator.clipboard.writeText(referrals.share_link);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  async function requestPayout(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/payouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: Number(amount), upi_id: upiId }),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "Payout request failed.");
      setAmount("");
      setUpiId("");
      setMessage("Payout request submitted. Your wallet balance has been updated.");
      await loadData();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Payout request failed.");
    } finally {
      setBusy(false);
    }
  }

  async function updateNote(noteId: string, action: "hide" | "resubmit") {
    setError("");
    try {
      const response = await fetch(`/api/notes/${encodeURIComponent(noteId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "Unable to update note.");
      await loadData();
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Unable to update note.");
    }
  }

  if (loading) return <div className="h-72 animate-pulse rounded-3xl bg-white/5" />;
  if (!user) return <p className="text-sm text-slate-400">Redirecting to login…</p>;

  const tabs: DashboardTab[] = ["Purchases", "My Notes", "Wallet & Payouts", "Refer & Earn"];

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-xs font-bold uppercase tracking-[.2em] text-cyan-300">Your space</p><h1 className="mt-1 text-3xl font-black text-white">Hey, {user.full_name.split(" ")[0]}</h1></div>
        {user.role === "admin" && <Link href="/admin" className="rounded-xl border border-cyan-200/20 bg-cyan-200/5 px-4 py-2 text-sm font-semibold text-cyan-100">Admin Panel</Link>}
      </header>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-cyan-100"><Wallet className="h-4 w-4" /> Wallet balance</div>
          <p className="mt-3 text-3xl font-black text-white">₹{user.wallet_balance || 0}</p>
          <p className="mt-1 text-xs text-slate-500">Seller earnings and referral rewards are credited here.</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-violet-100"><Gift className="h-4 w-4" /> Referral rewards</div>
          <p className="mt-3 text-3xl font-black text-white">₹{referrals?.total_earned || 0}</p>
          <p className="mt-1 text-xs text-slate-500">Earn up to ₹10 per referred friend.</p>
        </div>
      </div>
      <nav className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Dashboard sections">
        {tabs.map((item) => <button key={item} onClick={() => setTab(item)} aria-pressed={tab === item} className={`rounded-xl border px-3 py-3 text-xs font-semibold sm:text-sm ${tab === item ? "border-cyan-200/25 bg-cyan-200/10 text-cyan-100" : "border-white/10 bg-slate-900/50 text-slate-400"}`}>{item}</button>)}
      </nav>
      {error && <p role="alert" className="rounded-xl border border-rose-200/10 bg-rose-300/5 p-3 text-sm text-rose-200">{error}</p>}
      {message && <p role="status" className="rounded-xl border border-emerald-200/10 bg-emerald-300/5 p-3 text-sm text-emerald-100">{message}</p>}

      {tab === "Purchases" && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-white">Your purchases</h2>
          {purchased.length === 0 ? <EmptyState text="Purchased notes will show up here." href="/" action="Explore notes" /> : purchased.map((item) => (
            <article key={item.order_id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-slate-900/75 p-4">
              <div><h3 className="font-semibold text-white">{item.title}</h3><p className="mt-1 text-xs text-slate-400">Paid ₹{item.amount} · Downloads {item.download_count}/{item.download_limit}</p></div>
              <a href={`/api/notes/${encodeURIComponent(item.note_id)}/download`} className="inline-flex items-center gap-2 rounded-xl bg-cyan-300 px-4 py-2.5 text-xs font-bold text-slate-950"><Download className="h-4 w-4" /> Download PDF</a>
            </article>
          ))}
        </section>
      )}
      {tab === "My Notes" && (
        <section className="space-y-3">
          <div className="flex items-center justify-between"><h2 className="text-lg font-bold text-white">Your uploaded notes</h2><Link href="/upload" className="text-sm font-semibold text-cyan-200">Upload note</Link></div>
          {uploaded.length === 0 ? <EmptyState text="Your uploads and review status will show up here." href="/upload" action="Upload a note" /> : uploaded.map((note) => (
            <article key={note.id} className="rounded-2xl border border-white/10 bg-slate-900/75 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold text-white">{note.title}</h3><p className="mt-1 text-xs text-slate-400">{note.category || "General"} · ₹{note.price}</p></div><StatusPill status={note.status} /></div>
              {note.rejection_reason && <p className="mt-3 rounded-xl bg-rose-300/5 p-3 text-xs leading-5 text-rose-100">Admin note: {note.rejection_reason}</p>}
              <div className="mt-3 flex gap-2">
                {note.status === "approved" && <button onClick={() => void updateNote(note.id, "hide")} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300">Hide note</button>}
                {note.status === "rejected" && <button onClick={() => void updateNote(note.id, "resubmit")} className="rounded-lg bg-cyan-200/10 px-3 py-2 text-xs font-semibold text-cyan-100">Resubmit for review</button>}
              </div>
            </article>
          ))}
        </section>
      )}
      {tab === "Wallet & Payouts" && (
        <section className="grid gap-5 lg:grid-cols-[.9fr_1.1fr]">
          <form onSubmit={requestPayout} className="h-fit space-y-4 rounded-2xl border border-white/10 bg-slate-900/75 p-5">
            <div><h2 className="font-bold text-white">Request a payout</h2><p className="mt-1 text-xs text-slate-400">Minimum ₹{SITE_CONFIG.MIN_PAYOUT_INR} · Paid to your UPI ID.</p></div>
            <label className="block space-y-1.5 text-xs font-medium text-slate-400">Amount (INR)<input type="number" min={SITE_CONFIG.MIN_PAYOUT_INR} step="1" required value={amount} onChange={(event) => setAmount(event.target.value)} className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white" /></label>
            <label className="block space-y-1.5 text-xs font-medium text-slate-400">UPI ID<input type="text" required placeholder="name@bank" value={upiId} onChange={(event) => setUpiId(event.target.value)} className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white" /></label>
            <button disabled={busy} className="w-full rounded-xl bg-cyan-300 py-3 text-sm font-bold text-slate-950 disabled:opacity-50">{busy ? "Submitting…" : "Request payout"}</button>
          </form>
          <div className="space-y-3"><h2 className="font-bold text-white">Payout history</h2>{payouts.length === 0 ? <p className="rounded-2xl border border-white/10 bg-slate-900/60 p-5 text-sm text-slate-400">No payout requests yet.</p> : payouts.map((payout) => <article key={payout.id} className="rounded-2xl border border-white/10 bg-slate-900/75 p-4"><div className="flex justify-between gap-3"><div><p className="font-semibold text-white">₹{payout.amount} · {payout.upi_id}</p><p className="mt-1 text-xs text-slate-500">{new Date(payout.created_at).toLocaleDateString()}</p></div><StatusPill status={payout.status} /></div>{payout.utr_number && <p className="mt-3 text-xs text-slate-300">UTR: {payout.utr_number}</p>}{payout.admin_note && <p className="mt-2 text-xs text-rose-200">Admin note: {payout.admin_note}</p>}</article>)}</div>
        </section>
      )}
      {tab === "Refer & Earn" && (
        <section className="space-y-5">
          <div className="rounded-2xl border border-violet-200/10 bg-violet-200/[0.035] p-5">
            <h2 className="text-lg font-bold text-white">Your referral link</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              <code className="min-w-0 flex-1 break-all rounded-xl bg-slate-950 px-3 py-3 text-xs text-violet-100">{referrals?.share_link || "Loading…"}</code>
              <button onClick={() => void copyReferralLink()} className="inline-flex items-center gap-2 rounded-xl bg-violet-200 px-4 py-3 text-xs font-bold text-slate-950">{copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied ? "Copied" : "Copy"}</button>
              {referrals?.share_link && <a target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(`Join me on pannay.in and explore study notes: ${referrals.share_link}`)}`} className="rounded-xl border border-white/10 px-4 py-3 text-xs font-semibold text-white">Share on WhatsApp</a>}
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Milestone title="Signup" amount={SITE_CONFIG.REFERRAL_REWARDS.signup} active={Boolean(referrals?.referrals.some((friend) => friend.signup))} />
            <Milestone title="1st qualifying buy" amount={SITE_CONFIG.REFERRAL_REWARDS.first_buy} active={Boolean(referrals?.referrals.some((friend) => friend.first_buy))} />
            <Milestone title="2nd qualifying buy" amount={SITE_CONFIG.REFERRAL_REWARDS.second_buy} active={Boolean(referrals?.referrals.some((friend) => friend.second_buy))} />
          </div>
          <div className="space-y-3"><h2 className="font-bold text-white">Friends and milestones</h2>{!referrals?.referrals.length ? <p className="rounded-2xl border border-white/10 bg-slate-900/60 p-5 text-sm text-slate-400">Your referrals will appear here when friends sign up.</p> : referrals.referrals.map((friend) => <article key={friend.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-900/70 p-4"><span className="text-sm font-semibold text-white">{friend.full_name}</span><div className="flex flex-wrap gap-2 text-[10px]"><MilestoneTag label="Signup ₹2" earned={friend.signup} /><MilestoneTag label="1st buy ₹3" earned={friend.first_buy} /><MilestoneTag label="2nd buy ₹5" earned={friend.second_buy} /></div></article>)}</div>
        </section>
      )}
    </div>
  );
}

function EmptyState({ text, href, action }: { text: string; href: string; action: string }) {
  return <div className="rounded-2xl border border-dashed border-white/15 p-8 text-center"><p className="text-sm text-slate-400">{text}</p><Link href={href} className="mt-3 inline-block text-sm font-semibold text-cyan-200">{action}</Link></div>;
}

function StatusPill({ status }: { status: string }) {
  const color = status === "approved" || status === "paid" ? "text-emerald-200 bg-emerald-200/10" : status === "rejected" ? "text-rose-200 bg-rose-200/10" : "text-amber-100 bg-amber-100/10";
  const label = status === "pending" ? "Pending" : status === "approved" ? "Approved" : status === "rejected" ? "Rejected" : status === "paid" ? "Paid" : status;
  return <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${color}`}>{label}</span>;
}

function Milestone({ title, amount, active }: { title: string; amount: number; active: boolean }) {
  return <div className={`rounded-2xl border p-4 ${active ? "border-violet-200/20 bg-violet-200/[0.06]" : "border-white/10 bg-slate-900/60"}`}><p className="text-xs text-slate-400">{title}</p><p className="mt-1 text-xl font-black text-white">₹{amount}</p><p className="mt-1 text-[10px] text-slate-500">{active ? "Milestone earned by a friend" : "Earn when a friend reaches this step"}</p></div>;
}

function MilestoneTag({ label, earned }: { label: string; earned: number }) {
  return <span className={`rounded-full px-2.5 py-1 font-semibold ${earned ? "bg-emerald-200/10 text-emerald-100" : "bg-white/5 text-slate-500"}`}>{label} {earned ? "✓" : "·"}</span>;
}
