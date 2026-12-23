import Link from "next/link";

export default function PannayLogo({ linked = true }: { linked?: boolean }) {
  const mark = (
    <span className="inline-flex items-center gap-2.5">
      <svg aria-hidden="true" viewBox="0 0 40 40" className="h-9 w-9 shrink-0">
        <defs>
          <linearGradient id="pannay-mark" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#67e8f9" />
            <stop offset="1" stopColor="#22d3ee" />
          </linearGradient>
        </defs>
        <rect x="1" y="1" width="38" height="38" rx="12" fill="#11212b" stroke="#1b4552" />
        <path d="M9 12.5c4.2-.8 7.7.1 11 2.4v15c-3.3-2.3-6.8-3.2-11-2.4zm22 0c-4.2-.8-7.7.1-11 2.4v15c3.3-2.3 6.8-3.2 11-2.4z" fill="url(#pannay-mark)" />
        <path d="M20 15v15" stroke="#0f2931" strokeWidth="1.5" />
      </svg>
      <span className="text-lg font-extrabold tracking-tight text-white">
        pannay<span className="text-cyan-300">.in</span>
      </span>
    </span>
  );
  return linked ? <Link href="/" aria-label="pannay.in home">{mark}</Link> : mark;
}
