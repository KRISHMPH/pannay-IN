import { NextResponse } from "next/server";
import { getEnv } from "@/lib/cloudflare";
import { hashPassword, createSessionToken, setSessionCookie } from "@/lib/auth";

interface LoginUser {
  id: string;
  email: string;
  full_name: string;
  password_hash: string | null;
  referral_code: string;
  wallet_balance: number;
  is_blocked: number;
}

export async function POST(req: Request) {
  try {
    const body: unknown = await req.json();
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Email aur password daalo." }, { status: 400 });
    }
    const { email, password } = body as { email?: unknown; password?: unknown };
    if (typeof email !== "string" || !email || typeof password !== "string" || !password) {
      return NextResponse.json({ error: "Email aur password daalo." }, { status: 400 });
    }

    const env = await getEnv();
    const user = await env.DB.prepare("SELECT * FROM users WHERE email = ?")
      .bind(email.toLowerCase())
      .first<LoginUser>();

    if (!user) {
      return NextResponse.json({ error: "Invalid email ya password." }, { status: 401 });
    }

    const hash = await hashPassword(password);
    if (hash !== user.password_hash) {
      return NextResponse.json({ error: "Invalid email ya password." }, { status: 401 });
    }

    if (user.is_blocked === 1) {
      return NextResponse.json({ error: "This account is blocked." }, { status: 403 });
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
