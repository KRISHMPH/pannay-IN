import { NextResponse } from "next/server";
import { getEnv } from "@/lib/cloudflare";
import { getSessionUser } from "@/lib/auth";
import { SITE_CONFIG } from "@/lib/site-config";

interface ReferralSummary {
  id: string;
  full_name: string;
  created_at: string;
  signup: number;
  first_buy: number;
  second_buy: number;
}

export async function GET(req: Request) {
  try {
    const env = await getEnv();
    const session = await getSessionUser(env.AUTH_SECRET);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const user = await env.DB.prepare(
      "SELECT referral_code FROM users WHERE id = ? AND is_blocked = 0"
    ).bind(session.id).first<{ referral_code: string }>();
    if (!user) return NextResponse.json({ error: "Account unavailable." }, { status: 403 });

    const [rewards, referrals] = await Promise.all([
      env.DB.prepare(
        "SELECT COALESCE(SUM(amount), 0) AS total FROM referral_rewards WHERE referrer_id = ?"
      ).bind(session.id).first<{ total: number }>(),
      env.DB.prepare(
        `SELECT referred.id, referred.full_name, referred.created_at,
           EXISTS(SELECT 1 FROM referral_rewards rr WHERE rr.referred_user_id = referred.id AND rr.milestone = 'signup') AS signup,
           EXISTS(SELECT 1 FROM referral_rewards rr WHERE rr.referred_user_id = referred.id AND rr.milestone = 'first_buy') AS first_buy,
           EXISTS(SELECT 1 FROM referral_rewards rr WHERE rr.referred_user_id = referred.id AND rr.milestone = 'second_buy') AS second_buy
         FROM users AS referred
         WHERE referred.referred_by = ? AND referred.id != ?
         ORDER BY referred.created_at DESC`
      ).bind(user.referral_code, session.id).all<ReferralSummary>(),
    ]);

    const origin = new URL(req.url).origin;
    return NextResponse.json({
      referral_code: user.referral_code,
      share_link: `${origin}/signup?ref=${encodeURIComponent(user.referral_code)}`,
      total_earned: rewards?.total ?? 0,
      rewards: SITE_CONFIG.REFERRAL_REWARDS,
      referrals: referrals.results || [],
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to load referral details." },
      { status: 500 }
    );
  }
}
