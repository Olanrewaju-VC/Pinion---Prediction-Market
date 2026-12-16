import Link from "next/link";
import { Shell } from "@/components/Shell";

export default function NotFound() {
  return (
    <Shell>
      <h1 className="font-headline text-headline-md">Page not found</h1>
      <Link href="/markets" className="self-start min-h-[36px] px-gutter-lg rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg inline-flex items-center">Browse markets</Link>
    </Shell>
  );
}
