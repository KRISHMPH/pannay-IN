import { SITE_CONFIG } from "@/lib/site-config";

export const metadata = { title: "Refund & Cancellation Policy" };

export default function RefundPage() {
  return (
    <article className="prose-policy mx-auto max-w-3xl rounded-3xl border border-white/10 bg-slate-900/80 p-6 sm:p-9">
      <p className="text-xs font-bold uppercase tracking-[.2em] text-cyan-300">pannay.in · Updated 23 December 2026</p>
      <h1>Refund &amp; Cancellation Policy</h1>
      <h2>Digital delivery</h2>
      <p>Purchased notes are digital PDFs made available for download after payment confirmation. Because delivery is generally immediate, a change of mind after successful access is not normally eligible for a refund.</p>
      <h2>When to contact us</h2>
      <p>Contact us if payment was captured but access was not provided, the file is defective or corrupted and cannot be repaired, or you were charged more than once for the same purchase. Please contact us within 7 days and include your account email, note title, approximate transaction time and Razorpay payment reference. Do not email card details, UPI PINs or passwords.</p>
      <h2>Review and refund processing</h2>
      <p>We will investigate the issue and may request reasonable information. If a refund is approved, it will be issued through the payment provider to the original payment method, subject to provider timelines. A refunded purchase loses download access and any associated referral reward may be reversed.</p>
      <h2>Contact</h2>
      <p>Email <a href={`mailto:${SITE_CONFIG.SUPPORT_EMAIL}`}>{SITE_CONFIG.SUPPORT_EMAIL}</a>. We typically respond within 24–48 hours.</p>
    </article>
  );
}
