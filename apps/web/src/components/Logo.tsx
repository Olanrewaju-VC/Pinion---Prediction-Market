/** The Pinion mark: a P with an amber dot, on the cyan-to-periwinkle gradient. Same artwork as the browser icon. */
export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="shrink-0 drop-shadow-[0_0_10px_rgba(92,225,255,0.35)]">
      <defs>
        <linearGradient id="pinion-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5CE1FF" />
          <stop offset="1" stopColor="#4B5FA8" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#pinion-g)" />
      <path d="M22 49V15h13a11.5 11.5 0 0 1 0 23H22" fill="none" stroke="#0A0F1A" strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="46" cy="47" r="4.5" fill="#FFB347" />
    </svg>
  );
}
