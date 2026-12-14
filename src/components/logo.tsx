export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      {/* Same footprint mark as the favicon and app icons (scripts/brand/footprint.svg). */}
      <svg viewBox="0 0 64 64" aria-hidden className="h-8 w-8 shrink-0">
        <rect width="64" height="64" rx="14" className="fill-navy" />
        <g transform="translate(32 33) rotate(10) scale(1.12) translate(-32 -33)">
          <path
            d="M20.5 34c0-8.6 5.3-13.2 11.8-13.2S44 25.4 44 34c0 6.4-2.4 9.6-3.4 14.4-1 5.2-3.8 8.6-8.4 8.6s-7.6-3.4-8.4-8.6c-.8-5-3.3-8-3.3-14.4z"
            className="fill-white"
          />
          <circle cx="25" cy="14.6" r="4.4" className="fill-coral" />
          <circle cx="32.6" cy="12.6" r="3.1" className="fill-white" />
          <circle cx="38.4" cy="13.6" r="2.7" className="fill-white" />
          <circle cx="42.9" cy="16.5" r="2.3" className="fill-white" />
          <circle cx="46" cy="20.6" r="2" className="fill-white" />
        </g>
      </svg>
      <span className="leading-none">
        <span className="block text-[15px] font-extrabold tracking-tight text-navy">FlatFeet</span>
        <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">Running Shoes</span>
      </span>
    </span>
  );
}
