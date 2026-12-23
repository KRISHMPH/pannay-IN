import type { D1Database } from "@cloudflare/workers-types";
import { SITE_CONFIG, type ReferralMilestone } from "@/lib/site-config";

interface ReferralParent {
  referrer_id: string;
}

export async function creditReferralMilestone(
  db: D1Database,
  input: { referredUserId: string; milestone: ReferralMilestone; orderId?: string }
): Promise<void> {
  const referral = await db.prepare(
    `SELECT referrer.id AS referrer_id
     FROM users AS referred
     JOIN users AS referrer ON referrer.referral_code = referred.referred_by
     WHERE referred.id = ? AND referrer.id != referred.id AND referrer.is_blocked = 0`
  ).bind(input.referredUserId).first<ReferralParent>();
  if (!referral) return;

  const rewardId = crypto.randomUUID();
  const amount = SITE_CONFIG.REFERRAL_REWARDS[input.milestone];
  await db.batch([
    db.prepare(
      `UPDATE users SET wallet_balance = wallet_balance + ?
       WHERE id = ? AND is_blocked = 0
         AND NOT EXISTS (
           SELECT 1 FROM referral_rewards
           WHERE referred_user_id = ? AND milestone = ?
         )`
    ).bind(amount, referral.referrer_id, input.referredUserId, input.milestone),
    db.prepare(
      `INSERT OR IGNORE INTO referral_rewards
         (id, referrer_id, referred_user_id, milestone, amount, order_id)
       SELECT ?, ?, ?, ?, ?, ?
       WHERE changes() = 1
         AND EXISTS (SELECT 1 FROM users WHERE id = ? AND is_blocked = 0)
         AND NOT EXISTS (
           SELECT 1 FROM referral_rewards
           WHERE referred_user_id = ? AND milestone = ?
         )`
    ).bind(
      rewardId,
      referral.referrer_id,
      input.referredUserId,
      input.milestone,
      amount,
      input.orderId ?? null,
      referral.referrer_id,
      input.referredUserId,
      input.milestone
    ),
  ]);
}

export async function creditPurchaseReferralMilestones(
  db: D1Database,
  referredUserId: string,
  orderId: string
): Promise<void> {
  const count = await db.prepare(
    `SELECT COUNT(*) AS total FROM orders
     WHERE buyer_id = ? AND status = 'paid' AND amount >= ?`
  ).bind(referredUserId, SITE_CONFIG.REFERRAL_MIN_ORDER_INR).first<{ total: number }>();
  if (count?.total === 1) {
    await creditReferralMilestone(db, { referredUserId, milestone: "first_buy", orderId });
  } else if (count?.total === 2) {
    await creditReferralMilestone(db, { referredUserId, milestone: "second_buy", orderId });
  }
}
