import type { Portrait } from "@/lib/media";

const ART = [
  "from-[#0A6C9E] to-[#4B5FA8]",
  "from-[#B45F06] to-[#C2410C]",
  "from-[#0D6E4E] to-[#0A6C9E]",
  "from-[#6D28D9] to-[#0A6C9E]",
  "from-[#BE185D] to-[#B45F06]",
];
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const initials = (s: string) => s.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");

/** A portrait when we have one; otherwise generated colour art with initials, so layouts never have holes. */
export function Avatar({ name, portrait, size = 56, className = "" }: { name: string; portrait?: Portrait | null; size?: number; className?: string }) {
  const art = ART[hash(name) % ART.length];
  return portrait ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={portrait.url} alt={name} width={size} height={size} loading="lazy" referrerPolicy="no-referrer" style={{ width: size, height: size }} className={`rounded-full ${portrait.kind === "badge" ? "object-contain p-1 bg-light-surface-container" : "object-cover object-top"} ring-2 ring-light-surface dark:ring-dark-surface shrink-0 ${className}`} />
  ) : (
    <span aria-label={name} role="img" style={{ width: size, height: size, fontSize: size * 0.36 }} className={`rounded-full bg-gradient-to-br ${art} text-white font-headline inline-flex items-center justify-center ring-2 ring-light-surface dark:ring-dark-surface shrink-0 ${className}`}>
      {initials(name)}
    </span>
  );
}
