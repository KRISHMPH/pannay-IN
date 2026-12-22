"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Wallet, Gift, Download, Copy, Check } from "lucide-react";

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
}

interface UploadedNote {
  id: string;
  title: string;
  price: number;
}

interface UserResponse {
  user?: DashboardUser | null;
}

interface OrdersResponse {
  purchased?: PurchasedNote[];
  uploaded?: UploadedNote[];
}

export default function DashboardPage() {
  const [user, setUser] = useState<DashboardUser | null>(null);
  const [purchased, setPurchased] = useState<PurchasedNote[]>([]);
  const [uploaded, setUploaded] = useState<UploadedNote[]>([]);
  const [copied, setCopied] = useState(false);
  const router = useRouter();

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json() as Promise<UserResponse>)
      .then((d) => {
        if (!d.user) {
          router.push("/login");
          return;
        }
        setUser(d.user);
        return fetch("/api/orders").then((r) => r.json() as Promise<OrdersResponse>);
      })
      .then((orders) => {
        if (orders) {
          setPurchased(orders.purchased || []);
          setUploaded(orders.uploaded || []);
        }
      });
  }, [router]);

  function copyReferral() {
    if (!user?.referral_code) return;
    navigator.clipboard.writeText(user.referral_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (!user) return <p className="text-gray-400 text-sm">Loading dashboard...</p>;

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-gray-800 bg-[#111827] p-5 space-y-2">
          <div className="flex items-center gap-2 text-amber-400 text-sm font-medium">
            <Wallet className="w-4 h-4" />
            <span>Wallet Balance</span>
          </div>
          <p className="text-3xl font-extrabold">₹{user.wallet_balance || 0}</p>
          <p className="text-xs text-gray-400">Har referral par ₹10 aur har note sale par 80% seedha wallet mein.</p>
        </div>

        <div className="rounded-2xl border border-gray-800 bg-[#111827] p-5 space-y-2">
          <div className="flex items-center gap-2 text-cyan-400 text-sm font-medium">
            <Gift className="w-4 h-4" />
            <span>Your Referral Code</span>
          </div>
          <div className="flex items-center gap-2">
            <code className="px-3 py-1.5 rounded-lg bg-[#070B14] border border-gray-700 text-lg font-mono tracking-wider text-cyan-300">
              {user.referral_code}
            </code>
            <button onClick={copyReferral} className="p-2 rounded-lg bg-gray-800 hover:bg-gray-700 transition">
              {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4 text-gray-300" />}
            </button>
          </div>
          <p className="text-xs text-gray-400">Dosto ko share karo aur ₹10 bonus pao.</p>
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">Purchased Notes (Watermarked PDF)</h2>
        {purchased.length === 0 ? (
          <p className="text-sm text-gray-400">Abhi koi note purchase nahi kiya hai.</p>
        ) : (
          <div className="space-y-3">
            {purchased.map((item) => (
              <div key={item.order_id} className="rounded-xl border border-gray-800 bg-[#111827] p-4 flex items-center justify-between gap-4">
                <div>
                  <h3 className="font-semibold text-sm">{item.title}</h3>
                  <p className="text-xs text-gray-400">Paid ₹{item.amount}</p>
                </div>
                <a
                  href={`/api/notes/${item.note_id}/download`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-500 text-gray-950 font-semibold text-xs hover:bg-cyan-400 transition"
                >
                  <Download className="w-4 h-4" />
                  <span>Download PDF</span>
                </a>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">Your Uploaded Notes</h2>
        {uploaded.length === 0 ? (
          <p className="text-sm text-gray-400">Abhi koi note upload nahi kiya hai.</p>
        ) : (
          <div className="space-y-2">
            {uploaded.map((n) => (
              <div key={n.id} className="rounded-xl border border-gray-800 bg-[#111827] p-4 flex items-center justify-between">
                <span className="font-medium text-sm">{n.title}</span>
                <span className="text-amber-400 font-semibold text-sm">₹{n.price}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
