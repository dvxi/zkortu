import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Dark "Na żywo" card linking to /wyniki-live (homepage sidebar and article block). */
export function LiveCta({ label = "Wyniki meczów i plan dnia", className }: { label?: string; className?: string }) {
  return (
    <Link href="/wyniki-live" className={cn("group flex items-center justify-between rounded-2xl bg-ink p-5 text-ink-foreground transition-colors hover:bg-ink-muted", className)}>
      <div>
        <p className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.18em] text-brand"><span className="live-dot" aria-hidden="true" /> Na żywo</p>
        <p className="mt-1 text-base font-bold">{label}</p>
      </div>
      <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
    </Link>
  );
}
