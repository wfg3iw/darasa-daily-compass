import { dateLabel } from "@/lib/study/format";
import { addDays } from "@/lib/study/plan";
import { cn } from "@/lib/utils";

const WEEKS = 14;

function tone(minutes: number): string {
  if (minutes <= 0) return "bg-muted";
  if (minutes < 30) return "bg-primary/35";
  if (minutes < 60) return "bg-primary/65";
  return "bg-primary";
}

export function Heatmap({ activity, today }: { activity: Record<string, number>; today: string }) {
  const days = Array.from({ length: WEEKS * 7 }, (_, i) => addDays(today, i - (WEEKS * 7 - 1)));
  return (
    <div>
      <div className="grid grid-flow-col grid-rows-7 justify-between gap-1" role="img" aria-label="خريطة أيام المذاكرة">
        {days.map((d) => (
          <div
            key={d}
            title={`${dateLabel(d)}: ${activity[d] ?? 0} دقيقة`}
            className={cn("aspect-square w-full max-w-5 min-w-3 rounded-[5px]", tone(activity[d] ?? 0))}
          />
        ))}
      </div>
      <div className="mt-3 flex items-center justify-end gap-1.5 text-xs text-muted-foreground">
        <span>أقل</span>
        {[0, 20, 40, 60].map((m) => (
          <span key={m} className={cn("size-3 rounded-[4px]", tone(m))} />
        ))}
        <span>أكتر</span>
      </div>
    </div>
  );
}
