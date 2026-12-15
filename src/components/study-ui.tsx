import { Link } from "@tanstack/react-router";
import { Star } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function Ring({
  value,
  size = 96,
  className,
  label,
}: {
  value: number;
  size?: number;
  className?: string;
  label?: string;
}) {
  const stroke = Math.max(6, size / 11);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.min(100, Math.max(0, value));
  return (
    <div
      className={cn("relative shrink-0", className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${label ?? "الجاهزية"} ${pct}%`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.2}
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (c * pct) / 100}
          className="transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="font-black" style={{ fontSize: size / 4 }}>
          {pct}%
        </span>
        {label ? (
          <span className="mt-1 opacity-80" style={{ fontSize: Math.max(10, size / 9) }}>
            {label}
          </span>
        ) : null}
      </div>
    </div>
  );
}

export function Stars({ count, className }: { count: number; className?: string }) {
  return (
    <span className={cn("inline-flex gap-0.5", className)} aria-label={`${count} من 3 نجوم`}>
      {[1, 2, 3].map((n) => (
        <Star
          key={n}
          className={cn("size-4", n <= count ? "fill-xp text-xp" : "text-muted-foreground/40")}
        />
      ))}
    </span>
  );
}

export function Bar({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cn("h-2.5 w-full overflow-hidden rounded-full bg-muted", className)}>
      <div
        className="h-full rounded-full bg-gradient-primary transition-[width] duration-500"
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="جاري التحميل">
      <div className="h-36 animate-pulse rounded-lg bg-muted" />
      <div className="h-24 animate-pulse rounded-lg bg-muted" />
      <div className="h-24 animate-pulse rounded-lg bg-muted" />
    </div>
  );
}

export function Empty({
  emoji,
  title,
  text,
  children,
}: {
  emoji: string;
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <div className="card-soft flex flex-col items-center gap-3 p-8 text-center">
      <div className="text-5xl">{emoji}</div>
      <h2 className="text-xl font-extrabold">{title}</h2>
      <p className="max-w-sm text-muted-foreground">{text}</p>
      {children}
    </div>
  );
}

export function PlanMissing() {
  return (
    <Empty emoji="🧐" title="الخطة دي مش موجودة" text="ممكن تكون اتمسحت أو الرابط غلط.">
      <Link to="/library" className="font-bold text-primary underline-offset-4 hover:underline">
        روح للمكتبة
      </Link>
    </Empty>
  );
}

export function AiLoading({ lines }: { lines: string[] }) {
  return (
    <div className="card-soft flex flex-col items-center gap-4 p-8 text-center" role="status">
      <div className="size-14 animate-spin rounded-full border-4 border-accent border-t-primary" />
      <div className="space-y-1">
        {lines.map((l, i) => (
          <p key={l} className={i === 0 ? "text-lg font-bold" : "text-sm text-muted-foreground"}>
            {l}
          </p>
        ))}
      </div>
    </div>
  );
}
