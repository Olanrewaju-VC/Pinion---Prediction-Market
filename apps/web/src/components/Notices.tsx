import { rawClient } from "@/lib/exchange";
import { Icon } from "./Icon";

/** Exchange notices (maintenance, rule changes) when the exchange provides them. Shows nothing when it has none or cannot answer. */
export async function Notices() {
  const items = await rawClient()?.getAnnouncements().catch(() => []);
  const texts = (items ?? [])
    .map((n) => String(n.title ?? n.subject ?? n.message ?? ""))
    .filter(Boolean)
    .slice(0, 2);
  if (texts.length === 0) return null;
  return (
    <div role="status" className="rounded-md bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container px-gutter-md py-gutter-sm font-label text-label-md flex flex-col gap-1">
      {texts.map((t) => (
        <span key={t} className="inline-flex items-center gap-gutter-sm"><Icon name="campaign" size={18} /> {t}</span>
      ))}
    </div>
  );
}
