import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { SITE_CONFIG } from "@/lib/site-config";

export const metadata: Metadata = {
  metadataBase: new URL("https://pannay.in"),
  title: {
    default: "pannay.in — Study Notes Marketplace",
    template: "%s | pannay.in",
  },
  description: "Discover and share study notes. Buy approved PDFs with secure checkout and watermarked downloads.",
  openGraph: {
    title: "pannay.in — Study Notes Marketplace",
    description: "Discover and share study notes with pannay.in.",
    url: "https://pannay.in",
    siteName: SITE_CONFIG.SITE_NAME,
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "pannay.in — Study Notes Marketplace",
    description: "Discover and share study notes with pannay.in.",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-950 text-slate-100 antialiased">
        <Navbar />
        <main className="mx-auto min-h-[65vh] max-w-6xl px-4 pb-24 pt-6 sm:py-10">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
