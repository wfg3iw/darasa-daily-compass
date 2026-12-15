import { Link } from "@tanstack/react-router";
import { CalendarDays, ChevronLeft, Trash2 } from "lucide-react";

import { Bar, Ring } from "@/components/study-ui";
import { dateLabel, daysWord } from "@/lib/study/format";
import { daysBetween, progressOf, readinessOf, subjectOf } from "@/lib/study/plan";
import type { Plan } from "@/lib/study/types";

export function PlanCard({
  plan,
  today,
  onDelete,
}: {
  plan: Plan;
  today: string;
  onDelete?: () => void;
}) {
  const subject = subjectOf(plan.subject);
  const { done, total } = progressOf(plan);
  const left = daysBetween(today, plan.examDate);
  return (
    <div className="card-soft p-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{subject.emoji}</span>
            <h3 className="truncate text-lg font-extrabold">{subject.name}</h3>
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
            <CalendarDays className="size-4 shrink-0" />
            <span className="truncate">
              {left >= 0 ? `الامتحان بعد ${daysWord(left)}` : `امتحان ${dateLabel(plan.examDate)}`}
            </span>
          </p>
        </div>
        <Ring value={readinessOf(plan)} size={64} className="text-primary" />
      </div>
      <div className="mt-3 flex items-center gap-3">
        <Bar value={total ? (done / total) * 100 : 0} />
        <span className="shrink-0 text-sm font-bold text-muted-foreground">
          {done}/{total}
        </span>
      </div>
      <div className="mt-4 flex items-center gap-2">
        <Link
          to="/plans/$planId"
          params={{ planId: plan.id }}
          className="inline-flex h-11 flex-1 items-center justify-center gap-1 rounded-full bg-gradient-primary font-bold text-on-gradient shadow-glow"
        >
          افتح الخطة
          <ChevronLeft className="size-4" />
        </Link>
        {onDelete ? (
          <button
            type="button"
            onClick={onDelete}
            aria-label={`امسح خطة ${subject.name}`}
            className="inline-flex size-11 items-center justify-center rounded-full border text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="size-4" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
