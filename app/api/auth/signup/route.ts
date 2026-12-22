import { NextResponse } from "next/server";
import { getEnv } from "@/lib/cloudflare";
import { hashPassword, createSessionToken, setSessionCookie } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const { full_name, phone, email, password, referred_by } = await req.json();
    if (!full_name || !email || !password) {
      return NextResponse.json({ error: "Name, email aur password zaroori hai." }, { status: 400 });
    }

    const env = await getEnv();
    const existing = await env.DB.prepare("SELECT id FROM users WHERE email = ?").bind(email.toLowerCase()).first();
    if (existing) {
      return NextResponse.json({ error: "Ye email pehle se registered hai." }, { status: 409 });
    }

    const id = crypto.randomUUID();
    const password_hash = await hashPassword(password);
    const referral_code = "PNY" + Math.random().toString(36).substring(2, 7).toUpperCase();

    await env.DB.prepare(
      "INSERT INTO users (id, full_name, phone, email, password_hash, referral_code, referred_by, wallet_balance) VALUES (?, ?, ?, ?, ?, ?, ?, 0)"
    )
      .bind(id, full_name, phone || null, email.toLowerCase(), password_hash, referral_code, referred_by || null)
      .run();

    // Credit Rs 10 referral bonus to referrer if valid
    if (referred_by) {
      await env.DB.prepare("UPDATE users SET wallet_balance = wallet_balance + 10 WHERE referral_code = ?")
        .bind(referred_by.trim().toUpperCase())
        .run();
    }

    const token = await createSessionToken({ id, email: email.toLowerCase(), full_name }, env.AUTH_SECRET);
    await setSessionCookie(token);

    return NextResponse.json({ success: true, user: { id, full_name, email: email.toLowerCase(), referral_code } });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Signup failed" }, { status: 500 });
  }
}
