"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";

declare global {
  interface Window {
    Razorpay: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  theme?: { color?: string };
  handler: (response: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) => void | Promise<void>;
  modal?: { ondismiss?: () => void };
}

interface RazorpayInstance {
  open(): void;
  on(event: "payment.failed", handler: (response: { error?: { description?: string } }) => void): void;
}

let razorpayScriptPromise: Promise<void> | null = null;

function loadRazorpayScript(): Promise<void> {
  if (typeof window !== "undefined" && window.Razorpay) return Promise.resolve();
  if (!razorpayScriptPromise) {
    razorpayScriptPromise = new Promise((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>(
        'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
      );
      if (existing) {
        existing.addEventListener("load", () => resolve(), { once: true });
        existing.addEventListener("error", () => reject(new Error("Unable to load Razorpay.")), { once: true });
        return;
      }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error("Unable to load Razorpay."));
      document.head.appendChild(script);
    });
  }
  return razorpayScriptPromise;
}

export default function BuyWithRazorpay({
  noteId,
  noteTitle,
  price,
  returnTo = "/dashboard",
}: {
  noteId: string;
  noteTitle: string;
  price: number;
  returnTo?: string;
}) {
  const router = useRouter();
  const [processing, setProcessing] = useState(false);

  const buy = useCallback(async () => {
    if (processing) return;
    setProcessing(true);
    try {
      await loadRazorpayScript();
      const response = await fetch("/api/payments/razorpay/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ noteId }),
      });
      const data = await response.json() as {
        error?: string;
        orderId?: string;
        razorpayOrderId?: string;
        amount?: number;
        currency?: string;
        keyId?: string;
        noteTitle?: string;
        buyer?: { name?: string; email?: string; phone?: string };
      };
      if (response.status === 401) {
        router.push(`/login?next=${encodeURIComponent(returnTo)}`);
        return;
      }
      if (!response.ok || !data.orderId || !data.razorpayOrderId || !data.keyId) {
        throw new Error(data.error || "Unable to start checkout.");
      }

      const checkout = new window.Razorpay({
        key: data.keyId,
        amount: data.amount!,
        currency: data.currency || "INR",
        name: "Pannay.in",
        description: data.noteTitle || noteTitle,
        order_id: data.razorpayOrderId,
        prefill: {
          name: data.buyer?.name,
          email: data.buyer?.email,
          contact: data.buyer?.phone,
        },
        theme: { color: "#22d3ee" },
        handler: async (payment) => {
          try {
            const verifyResponse = await fetch("/api/payments/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                orderId: data.orderId,
                ...payment,
              }),
            });
            const verification = await verifyResponse.json() as { error?: string };
            if (!verifyResponse.ok) throw new Error(verification.error || "Payment verification failed.");
            router.push("/dashboard");
            router.refresh();
          } catch (error) {
            alert(error instanceof Error ? error.message : "Payment verification failed.");
            setProcessing(false);
          }
        },
        modal: {
          ondismiss: () => setProcessing(false),
        },
      });
      checkout.on("payment.failed", (payment) => {
        alert(payment.error?.description || "Payment failed.");
        setProcessing(false);
      });
      checkout.open();
    } catch (error) {
      alert(error instanceof Error ? error.message : "Unable to start checkout.");
      setProcessing(false);
    }
  }, [noteId, noteTitle, processing, returnTo, router]);

  if (price < 1) {
    return (
      <button disabled className="w-full py-2.5 rounded-lg bg-gray-700 text-gray-400 font-semibold text-sm">
        Not available
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => void buy()}
      disabled={processing}
      className="w-full py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-gray-950 font-semibold text-sm transition disabled:opacity-50"
    >
      {processing ? "Processing..." : `Buy for ₹${price}`}
    </button>
  );
}
