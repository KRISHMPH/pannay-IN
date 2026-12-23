import { SITE_CONFIG } from "@/lib/site-config";

export const metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <Policy title="Privacy Policy" updated="23 December 2026">
      <h2>Information we collect</h2>
      <p>When you create an account we collect details you provide, such as your name, email address, optional phone number and referral attribution. We process marketplace activity, purchases, downloads, uploads, wallet and payout requests to provide the service and prevent abuse.</p>
      <h2>Payments</h2>
      <p>Payments are processed by Razorpay. Pannay.in does not store your card details, UPI PIN or payment credentials. Razorpay may process payment information under its own privacy terms. We receive payment identifiers and status needed to confirm orders, issue downloads and support transactions.</p>
      <h2>Cookies and sessions</h2>
      <p>We use a secure session cookie to keep you signed in. Your browser must allow this cookie for account and checkout flows to work. We do not use it to store card or UPI credentials.</p>
      <h2>How information is used</h2>
      <p>We use account and activity data to provide the marketplace, secure accounts, deliver watermarked downloads, credit seller/referral rewards, process payouts, respond to support requests and comply with applicable obligations.</p>
      <h2>Retention and deletion</h2>
      <p>We retain records while needed for service, security, payment reconciliation and legal requirements. To request account deletion or ask about your data, contact <a href={`mailto:${SITE_CONFIG.SUPPORT_EMAIL}`}>{SITE_CONFIG.SUPPORT_EMAIL}</a>. Some transaction records may need to be retained where required.</p>
      <h2>Contact</h2>
      <p>Questions about this policy can be sent to <a href={`mailto:${SITE_CONFIG.SUPPORT_EMAIL}`}>{SITE_CONFIG.SUPPORT_EMAIL}</a>.</p>
    </Policy>
  );
}

function Policy({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return <article className="prose-policy mx-auto max-w-3xl rounded-3xl border border-white/10 bg-slate-900/80 p-6 sm:p-9"><p className="text-xs font-bold uppercase tracking-[.2em] text-cyan-300">pannay.in · Updated {updated}</p><h1>{title}</h1>{children}</article>;
}
