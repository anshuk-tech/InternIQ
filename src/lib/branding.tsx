import { cn } from "@/lib/utils";

export function Logo({ className, withText = true }: { className?: string; withText?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className="relative grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-secondary to-primary shadow-[var(--shadow-elegant)]">
        <span className="font-display text-[13px] font-extrabold tracking-tight text-primary-foreground">
          IQ
        </span>
      </div>
      {withText && (
        <span className="font-display text-lg font-bold tracking-tight text-foreground">
          Intern<span className="text-primary">IQ</span>
        </span>
      )}
    </div>
  );
}
