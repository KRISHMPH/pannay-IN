import { SITE_CONFIG } from "@/lib/site-config";

export const metadata = { title: "Terms & Conditions" };

export default function TermsPage() {
  return (
    <Policy title="Terms & Conditions">
      <h2>Using the marketplace</h2>
      <p>Use pannay.in lawfully and provide accurate account information. We may suspend access for fraud, harassment, infringement, payment abuse or other misuse.</p>
      <h2>Purchased notes and personal-use license</h2>
      <p>On a successful purchase, you receive a limited, non-exclusive, non-transferable license to use the watermarked PDF for your personal study. You may not resell, redistribute, publish, share, remove the watermark from, or use the material commercially.</p>
      <h2>Watermark and anti-piracy</h2>
      <p>Downloads are watermarked and subject to download limits. Do not circumvent access controls or distribute copies. We may investigate misuse and restrict accounts or downloads.</p>
      <h2>Seller responsibility and earnings</h2>
      <p>Sellers must own or have permission to upload and sell their material, and are responsible for its accuracy and rights. On completed sales, the seller receives {SITE_CONFIG.SELLER_SHARE_PERCENT}% of the order amount to their pannay.in wallet and the platform retains {SITE_CONFIG.PLATFORM_FEE_PERCENT}%.</p>
      <h2>Referral rewards</h2>
      <p>Eligible referrals can earn the referrer ₹2 when a referred account signs up, ₹3 on its first qualifying paid order, and ₹5 on its second qualifying paid order (up to ₹10 per referred account). A qualifying purchase must be at least ₹{SITE_CONFIG.REFERRAL_MIN_ORDER_INR}. Rewards are credited once per milestone, may be reversed for refunds or abuse, and cannot be earned through self-referrals, duplicate accounts or manipulation. We may cancel rewards connected to suspected abuse.</p>
      <h2>Payments and availability</h2>
      <p>Payments are handled by Razorpay. Digital delivery may be delayed by provider or network outages. Refunds are governed by our Refund &amp; Cancellation Policy.</p>
      <h2>Contact</h2>
      <p>Questions about these terms: <a href={`mailto:${SITE_CONFIG.SUPPORT_EMAIL}`}>{SITE_CONFIG.SUPPORT_EMAIL}</a>.</p>
    </Policy>
  );
}

function Policy({ title, children }: { title: string; children: React.ReactNode }) {
  return <article className="prose-policy mx-auto max-w-3xl rounded-3xl border border-white/10 bg-slate-900/80 p-6 sm:p-9"><p className="text-xs font-bold uppercase tracking-[.2em] text-cyan-300">pannay.in · Updated 23 December 2026</p><h1>{title}</h1>{children}</article>;
}
