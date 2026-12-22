import { NextResponse } from "next/server";
import { getEnv } from "@/lib/cloudflare";
import { hashPassword, createSessionToken, setSessionCookie } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();
    if (!email || !password) {
      return NextResponse.json({ error: "Email aur password daalo." }, { status: 400 });
    }

    const env = await getEnv();
    const user: any = await env.DB.prepare("SELECT * FROM users WHERE email = ?")
      .bind(email.toLowerCase())
      .first();

    if (!user) {
      return NextResponse.json({ error: "Invalid email ya password." }, { status: 401 });
    }

    const hash = await hashPassword(password);
    if (hash !== user.password_hash) {
      return NextResponse.json({ error: "Invalid email ya password." }, { status: 401 });
    }

    const token = await createSessionToken(
      { id: user.id, email: user.email, full_name: user.full_name },
      env.AUTH_SECRET
    );
    await setSessionCookie(token);

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        referral_code: user.referral_code,
        wallet_balance: user.wallet_balance,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Login failed" }, { status: 500 });
  }
}
