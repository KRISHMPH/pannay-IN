export const SITE_CONFIG = {
  SITE_NAME: "pannay.in",
  SUPPORT_EMAIL: "krish4cpr@gmail.com",
  COPYRIGHT_EMAIL: "krish4cpr@gmail.com",
  SELLER_SHARE_PERCENT: 80,
  PLATFORM_FEE_PERCENT: 20,
  MIN_PAYOUT_INR: 100,
  REFERRAL_REWARDS: {
    signup: 2,
    first_buy: 3,
    second_buy: 5,
  },
  REFERRAL_MIN_ORDER_INR: 10,
  SOCIAL_LINKS: {
    instagram: "https://instagram.com/pannay.in",
    youtube: "https://youtube.com/@pannay.in",
    x: "https://x.com/pannay.in",
    // Telegram usernames cannot contain dots, so the handle uses an underscore.
    telegram: "https://t.me/pannay_in",
  },
} as const;

export const NOTE_CATEGORIES = [
  "SSC/UPSC/Defence",
  "B.Sc/College",
  "Tech/Coding",
  "School",
  "General",
] as const;

export type ReferralMilestone = keyof typeof SITE_CONFIG.REFERRAL_REWARDS;
