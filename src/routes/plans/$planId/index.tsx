import { createFileRoute, Link } from "@tanstack/react-router";
import {
  BookOpen,
  Check,
  Clock,
  GraduationCap,
  Layers,
  ListChecks,
  Lock,
  Play,
  Sparkles,
  Youtube,
} from "lucide-react";
import type { ReactNode } from "react";

import { Bar, PageSkeleton, PlanMissing, Ring, Stars } from "@/components/study-ui";
import { pageHead } from "@/lib/seo";
import { dateLabel, dayLabel, daysWord } from "@/lib/study/format";
import {
  GRADES,
  TYPE_META,
  daysBetween,
  progressOf,
  readinessOf,
  sessionStatus,
  subjectOf,
  toISO,
} from "@/lib/study/plan";
import { useApp, useHydrated } from "@/lib/study/store";
import type { SessionType } from "@/lib/study/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/plans/$planId/")({
  head: () => pageHead("خطة المذاكرة", "جلسات خطتك يوم بيوم لحد الامتحان، مع نسبة جاهزيتك."),
  component: PlanPage,
});

const TYPE_ICON: Record<SessionType, typeof BookOpen> = {
  revision: BookOpen,
  flashcards: Layers,
  quiz: ListChecks,
  mock: GraduationCap,
};

function PlanPage() {
  const { planId } = Route.useParams();
  const app = useApp();
  const hydrated = useHydrated();
  if (!hydrated) return <PageSkeleton />;
  const plan = app.plans.find((p) => p.id === planId);
  if (!plan) return <PlanMissing />;

  const today = toISO(new Date());
  const subject = subjectOf(plan.subject);
  const { done, total } = progressOf(plan);
  const left = daysBetween(today, plan.examDate);
  const gradeLabel = GRADES.find((g) => g.id === plan.grade)?.label ?? plan.grade;

  return (
    <div className="space-y-6">
      <section className="rounded-lg bg-gradient-primary p-5 text-on-gradient shadow-glow">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
          <div className="min-w-0">
            <p className="text-sm font-bold opacity-85">خطة مذاكرة · الهدف {gradeLabel}</p>
            <h1 className="mt-1 truncate text-3xl font-black">
              {subject.emoji} {subject.name}
            </h1>
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-on-gradient/20 px-3 py-1 text-sm font-bold">
              <Clock className="size-4" />
              {left > 0 ? `الامتحان بعد ${daysWord(left)}` : left === 0 ? "الامتحان النهارده" : "الامتحان عدّى"}
            </p>
          </div>
          <Ring value={readinessOf(plan)} size={104} label="جاهزية" />
        </div>
        <div className="mt-4 flex items-center gap-3">
          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-on-gradient/25">
            <div
              className="h-full rounded-full bg-on-gradient transition-[width] duration-500"
              style={{ width: `${total ? (done / total) * 100 : 0}%` }}
            />
          </div>
          <span className="shrink-0 text-sm font-bold">
            {done} من {total} جلسة
          </span>
        </div>
      </section>

      {plan.youtubeUrl ? (
        <a
          href={plan.youtubeUrl}
          target="_blank"
          rel="noreferrer"
          className="card-soft grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 p-3 font-bold"
        >
          <Youtube className="size-6 text-destructive" />
          <span className="truncate">افتح فيديو الشرح بتاعك</span>
        </a>
      ) : null}

      <section aria-label="جلسات الخطة">
        <h2 className="mb-3 text-lg font-extrabold">الجلسات</h2>
        <ol className="relative space-y-3 ps-9">
          <span className="absolute inset-y-2 start-3.5 w-0.5 rounded bg-border" aria-hidden />
          {plan.sessions.map((s, i) => {
            const status = sessionStatus(plan.sessions, i);
            const Icon = TYPE_ICON[s.type];
            const body: ReactNode = (
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-muted-foreground">
                    الجلسة {i + 1} · {dayLabel(s.date, today)} · {dateLabel(s.date)}
                  </p>
                  <h3 className="mt-0.5 truncate text-lg font-extrabold">{s.topic}</h3>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold text-muted-foreground">
                    <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-accent-foreground">
                      <Icon className="size-3.5" />
                      {TYPE_META[s.type].label}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="size-3.5" />
                      {s.durationMin} دقيقة
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Sparkles className="size-3.5 text-xp" />+{s.xp} XP
                    </span>
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-center gap-1 text-xs font-bold">
                  {status === "done" ? (
                    <>
                      <Stars count={s.stars} />
                      <span className="text-success">خلصت</span>
                    </>
                  ) : status === "current" ? (
                    <>
                      <span className="flex size-10 items-center justify-center rounded-full bg-gradient-primary text-on-gradient shadow-glow">
                        <Play className="size-4 -scale-x-100 fill-current" />
                      </span>
                      <span className="text-primary">جارية</span>
                    </>
                  ) : (
                    <>
                      <Lock className="size-5 text-muted-foreground" />
                      <span className="text-muted-foreground">مقفولة</span>
                    </>
                  )}
                </div>
              </div>
            );
            const dot = (
              <span
                aria-hidden
                className={cn(
                  "absolute -start-9 top-5 flex size-7 items-center justify-center rounded-full border-2 border-background text-xs font-black",
                  status === "done" && "bg-success text-success-foreground",
                  status === "current" && "bg-gradient-primary text-on-gradient",
                  status === "locked" && "bg-muted text-muted-foreground",
                )}
              >
                {status === "done" ? <Check className="size-4" /> : i + 1}
              </span>
            );
            return (
              <li key={s.id} className="relative" data-status={status}>
                {dot}
                {status === "locked" ? (
                  <div className="card-soft p-4 opacity-60 shadow-none" aria-disabled="true">
                    {body}
                  </div>
                ) : s.type === "mock" ? (
                  <Link
                    to="/plans/$planId/exam"
                    params={{ planId }}
                    className={cn("card-soft block p-4", status === "current" && "border-primary")}
                  >
                    {body}
                  </Link>
                ) : (
                  <Link
                    to="/plans/$planId/session/$sessionId"
                    params={{ planId, sessionId: s.id }}
                    className={cn("card-soft block p-4", status === "current" && "border-primary")}
                  >
                    {body}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
