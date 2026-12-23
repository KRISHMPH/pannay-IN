import type { CloudflareEnv } from "@/lib/cloudflare";
import { creditPurchaseReferralMilestones } from "@/lib/referrals";
import { SITE_CONFIG } from "@/lib/site-config";

export interface RazorpayOrderResult {
  id: string;
  amount: number;
  currency: string;
}

export async function createRazorpayOrder(
  keyId: string,
  keySecret: string,
  priceInr: number,
  receipt: string
): Promise<RazorpayOrderResult> {
  const amount = Math.round(priceInr * 100);
  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      "Authorization": `Basic ${btoa(`${keyId}:${keySecret}`)}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount,
      currency: "INR",
      receipt,
    }),
  });

  const data = await response.json() as RazorpayOrderResult & { error?: { description?: string } };
  if (!response.ok || !data.id) {
    throw new Error(data.error?.description || "Unable to create Razorpay order.");
  }
  return data;
}

export async function hmacSha256Hex(data: string, secret: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(data));
  return Array.from(new Uint8Array(signature), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");
}

export async function constantTimeEqualHex(provided: string, expected: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const providedBytes = encoder.encode(provided.toLowerCase().trim());
  const expectedBytes = encoder.encode(expected.toLowerCase().trim());
  if (providedBytes.length !== expectedBytes.length) return false;

  let difference = 0;
  for (let index = 0; index < providedBytes.length; index += 1) {
    difference |= providedBytes[index] ^ expectedBytes[index];
  }
  return difference === 0;
}

export async function settleOrderPaid(
  env: CloudflareEnv,
  orderId: string,
  amount: number,
  sellerId: string,
  paymentRef: string | null
): Promise<void> {
  const sellerShare = Math.round(amount * SITE_CONFIG.SELLER_SHARE_PERCENT / 100);
  await env.DB.batch([
    env.DB.prepare(
      "UPDATE orders SET status = 'paid', payment_ref = COALESCE(?, payment_ref) WHERE id = ? AND status IN ('pending', 'failed')"
    ).bind(paymentRef, orderId),
    env.DB.prepare(
      "UPDATE users SET wallet_balance = wallet_balance + ? WHERE id = ? AND EXISTS (SELECT 1 FROM orders WHERE id = ? AND status = 'paid' AND seller_credited = 0)"
    ).bind(sellerShare, sellerId, orderId),
    env.DB.prepare(
      "UPDATE orders SET seller_credited = 1 WHERE id = ? AND status = 'paid' AND seller_credited = 0"
    ).bind(orderId),
  ]);
  try {
    const order = await env.DB.prepare(
      "SELECT buyer_id FROM orders WHERE id = ? AND status = 'paid'"
    ).bind(orderId).first<{ buyer_id: string }>();
    if (order) await creditPurchaseReferralMilestones(env.DB, order.buyer_id, orderId);
  } catch (error) {
    console.error("Unable to credit referral purchase milestone", error);
  }
}
