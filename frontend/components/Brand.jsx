import { useId } from "react";

export const BRAND_NAME = "ShortlistSetu";

/* The mark: a tick (shortlisted) over a bridge (setu). Keep public/favicon.svg the same. */
export function LogoMark({ size = 36, className, style }) {
  const gradient = `brand-${useId().replace(/:/g, "")}`;

  return (
    <svg className={className} style={style} width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2563eb" />
          <stop offset="1" stopColor="#0891b2" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="10" fill={`url(#${gradient})`} />
      <g fill="none" stroke="#fff" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12.5 15.5l5.5 5.5L28 11" strokeWidth="3.6" />
        <path d="M7.5 32c6-9 19-9 25 0" strokeWidth="2.8" />
        <path d="M14 27v5M26 27v5" strokeWidth="2.2" />
      </g>
    </svg>
  );
}

export function BrandName() {
  return (
    <>
      Shortlist<em style={{ color: "var(--cyan)", fontStyle: "normal" }}>Setu</em>
    </>
  );
}
