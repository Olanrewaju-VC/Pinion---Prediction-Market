import { Icon } from "./Icon";
import { Shell } from "./Shell";

export function Placeholder({ title, icon, children }: { title: string; icon: string; children: string }) {
  return (
    <Shell>
      <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-xl flex flex-col items-start gap-gutter-md">
        <Icon name={icon} size={32} className="text-light-primary dark:text-dark-primary" />
        <h1 className="font-headline text-headline-md">{title}</h1>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose">{children}</p>
      </div>
    </Shell>
  );
}
