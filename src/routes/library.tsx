import { createFileRoute, Link } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";

import { PlanCard } from "@/components/plan-card";
import { Empty, PageSkeleton } from "@/components/study-ui";
import { isActivePlan, subjectOf, toISO } from "@/lib/study/plan";
import { deletePlan, useApp, useHydrated } from "@/lib/study/store";
import { pageHead } from "@/lib/seo";
import type { Plan } from "@/lib/study/types";

export const Route = createFileRoute("/library")({
  head: () => pageHead("المكتبة", "كل خطط المذاكرة بتاعتك: الخطط الحالية والخطط اللي خلصت."),
  component: LibraryPage,
});

function LibraryPage() {
  const app = useApp();
  const hydrated = useHydrated();
  if (!hydrated) return <PageSkeleton />;
  const today = toISO(new Date());
  const active = app.plans.filter((p) => isActivePlan(p, today));
  const past = app.plans.filter((p) => !isActivePlan(p, today));

  const remove = (p: Plan) => {
    if (!window.confirm(`تمسح خطة ${subjectOf(p.subject).name}؟ مش هتقدر ترجّعها.`)) return;
    deletePlan(p.id);
    toast.success("الخطة اتمسحت");
  };

  const list = (plans: Plan[]) => (
    <div className="grid gap-3 sm:grid-cols-2">
      {plans.map((p) => (
        <PlanCard key={p.id} plan={p} today={today} onDelete={() => remove(p)} />
      ))}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-black">المكتبة</h1>
        <Link
          to="/new"
          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-gradient-primary px-4 text-sm font-bold text-on-gradient"
        >
          <Sparkles className="size-4" />
          خطة جديدة
        </Link>
      </div>
      {app.plans.length === 0 ? (
        <Empty emoji="📚" title="لسه مفيش خطط" text="اعمل أول خطة مذاكرة وهتلاقيها هنا." />
      ) : (
        <>
          <section className="space-y-3">
            <h2 className="text-lg font-extrabold">كل خططي ({active.length})</h2>
            {active.length ? list(active) : <p className="text-muted-foreground">مفيش خطط شغالة.</p>}
          </section>
          <section className="space-y-3">
            <h2 className="text-lg font-extrabold">خطط سابقة ({past.length})</h2>
            {past.length ? (
              list(past)
            ) : (
              <p className="text-muted-foreground">الخطط اللي امتحانها عدّى هتظهر هنا.</p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
