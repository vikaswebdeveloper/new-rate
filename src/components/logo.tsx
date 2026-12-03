import { useId } from "react";
import Link from "next/link";
import { APP_NAME } from "@/lib/config";

export function LogoMark({ size = 36 }: { size?: number }) {
  const gid = "lg" + useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={APP_NAME} className="shrink-0 transition-transform duration-300 group-hover:rotate-[-6deg] group-hover:scale-110">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4f46e5" />
          <stop offset="1" stopColor="#14b8a6" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${gid})`} />
      <rect x="12" y="34" width="9" height="16" rx="2.5" fill="#fff" opacity=".55" />
      <rect x="27.5" y="25" width="9" height="25" rx="2.5" fill="#fff" opacity=".8" />
      <rect x="43" y="14" width="9" height="36" rx="2.5" fill="#fff" />
    </svg>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  const [first, ...rest] = APP_NAME.split(" ");
  return (
    <Link href={href} className="group flex items-center gap-2.5" aria-label={APP_NAME}>
      <LogoMark />
      <span className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
        {first} <span className="gradient-text">{rest.join(" ")}</span>
      </span>
    </Link>
  );
}
