import { createFileRoute, Link } from "@tanstack/react-router";
import { Flame, Sparkles, Trophy, Zap } from "lucide-react";

import { Heatmap } from "@/components/heatmap";
import { PlanCard } from "@/components/plan-card";
import { Bar, PageSkeleton } from "@/components/study-ui";
import { useNow } from "@/hooks/use-now";
import { clock } from "@/lib/study/format";
import {
  BADGES,
  MAX_ENERGY,
  currentEnergy,
  isActivePlan,
  levelFor,
  msToNextEnergy,
  streakOf,
  toISO,
} from "@/lib/study/plan";
import { useApp, useHydrated } from "@/lib/study/store";
import { pageHead } from "@/lib/seo";
import { cn } from "@/lib/utils";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "خطة مذاكرة يوم بيوم",
      "اعمل خطة مذاكرة ذكية لحد يوم الامتحان: مراجعة، بطاقات، اختبارات، وامتحان تجريبي يقيس جاهزيتك.",
    ),
  component: Index,
});

const NewPlanLink = ({ label }: { label: string }) => (
  <Link
    to="/new"
    className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-gradient-primary px-6 font-bold text-on-gradient shadow-glow"
  >
    <Sparkles className="size-5" />
    {label}
  </Link>
);

function Welcome() {
  const steps = [
    { emoji: "🗓️", title: "خطة يوم بيوم", text: "اختار المادة وتاريخ الامتحان والموضوعات." },
    { emoji: "🧠", title: "جلسات 25 دقيقة", text: "مراجعة، بطاقات، اختبار، وتأكيد أخير." },
    { emoji: "🎯", title: "امتحان تجريبي", text: "اعرف نسبة جاهزيتك ونقط ضعفك." },
  ];
  return (
    <div className="space-y-5">
      <section className="rounded-lg bg-gradient-primary p-6 text-on-gradient shadow-glow sm:p-8">
        <p className="text-sm font-bold opacity-85">أهلاً بيك في StudyFlow 👋</p>
        <h1 className="mt-2 text-3xl leading-snug font-black sm:text-4xl">
          خطة مذاكرة ذكية توصّلك ليوم الامتحان وأنت جاهز
        </h1>
        <p className="mt-3 max-w-md opacity-90">
          قولنا امتحانك إمتى وفي إيه، وإحنا نقسّملك المذاكرة على الأيام ونمشي معاك جلسة بجلسة.
        </p>
        <Link
          to="/new"
          className="mt-5 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-background px-6 font-extrabold text-primary"
        >
          <Sparkles className="size-5" />
          اعمل أول خطة
        </Link>
      </section>
      <div className="grid gap-3 sm:grid-cols-3">
        {steps.map((s) => (
          <div key={s.title} className="card-soft p-4">
            <div className="text-3xl">{s.emoji}</div>
            <h2 className="mt-2 font-extrabold">{s.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function Index() {
  const app = useApp();
  const hydrated = useHydrated();
  const now = useNow(15_000);
  if (!hydrated) return <PageSkeleton />;
  if (app.plans.length === 0) return <Welcome />;

  const today = toISO(new Date());
  const active = app.plans.filter((p) => isActivePlan(p, today));
  const streak = streakOf(app.activity, today);
  const lvl = levelFor(app.xp);
  const energy = currentEnergy(app, now);
  const wait = msToNextEnergy(app, now);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black">لوحة المذاكرة</h1>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="إحصائياتك">
        <div className="card-soft p-4">
          <Flame className="size-6 text-streak" />
          <p className="mt-2 text-2xl font-black">{streak}</p>
          <p className="text-sm text-muted-foreground">أيام ورا بعض</p>
        </div>
        <div className="card-soft p-4">
          <Sparkles className="size-6 text-xp" />
          <p className="mt-2 text-2xl font-black">{app.xp}</p>
          <p className="text-sm text-muted-foreground">إجمالي XP</p>
        </div>
        <div className="card-soft p-4">
          <Trophy className="size-6 text-primary" />
          <p className="mt-2 text-2xl font-black">المستوى {lvl.level}</p>
          <Bar value={(lvl.into / lvl.need) * 100} className="mt-2 h-1.5" />
          <p className="mt-1 text-xs text-muted-foreground">
            {lvl.into}/{lvl.need} XP
          </p>
        </div>
        <div className="card-soft p-4">
          <Zap className="size-6 fill-energy text-energy" />
          <p className="mt-2 text-2xl font-black">
            {energy}/{MAX_ENERGY}
          </p>
          <p className="text-sm text-muted-foreground">
            {wait ? `طاقة +1 بعد ${clock(wait)}` : "الطاقة كاملة"}
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold">خططي الحالية</h2>
          <Link to="/library" className="text-sm font-bold text-primary">
            كل الخطط
          </Link>
        </div>
        {active.length === 0 ? (
          <div className="card-soft flex flex-col items-center gap-3 p-6 text-center">
            <p className="text-muted-foreground">مفيش خطة شغالة دلوقتي.</p>
            <NewPlanLink label="اعمل خطة جديدة" />
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {active.map((p) => (
              <PlanCard key={p.id} plan={p} today={today} />
            ))}
          </div>
        )}
      </section>

      <section className="card-soft p-4">
        <h2 className="mb-3 text-lg font-extrabold">خريطة المذاكرة</h2>
        <Heatmap activity={app.activity} today={today} />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-extrabold">
          الشارات{" "}
          <span className="text-sm font-bold text-muted-foreground">
            ({app.badges.length}/{BADGES.length})
          </span>
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {BADGES.map((b) => {
            const earned = app.badges.includes(b.id);
            return (
              <div
                key={b.id}
                className={cn("card-soft p-3 text-center", !earned && "opacity-55 shadow-none")}
              >
                <div className={cn("text-3xl", !earned && "grayscale")}>{b.emoji}</div>
                <p className="mt-1 font-extrabold">{b.name}</p>
                <p className="text-xs text-muted-foreground">{b.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
