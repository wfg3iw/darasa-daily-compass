import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ChevronRight, Clock, RotateCcw, Zap } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { RewardCard } from "@/components/session/reward";
import { AiLoading, Bar, Empty, PageSkeleton, PlanMissing, Ring } from "@/components/study-ui";
import { generateExam } from "@/lib/ai.functions";
import { pageHead } from "@/lib/seo";
import { celebrate } from "@/lib/study/celebrate";
import { clock } from "@/lib/study/format";
import { EXAM_MINUTES, currentEnergy, readinessOf, subjectOf } from "@/lib/study/plan";
import {
  recordExamAttempt,
  setExamQuestions,
  spendEnergy,
  useApp,
  useHydrated,
  type Reward,
} from "@/lib/study/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/plans/$planId/exam")({
  head: () =>
    pageHead("الامتحان التجريبي", "10 أسئلة في 20 دقيقة، وبعدها نسبة جاهزيتك ونقط ضعفك."),
  component: ExamPage,
});

function ExamPage() {
  const { planId } = Route.useParams();
  const app = useApp();
  const hydrated = useHydrated();
  const [running, setRunning] = useState(false);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [index, setIndex] = useState(0);
  const [endAt, setEndAt] = useState(0);
  const [now, setNow] = useState(0);
  const [reward, setReward] = useState<Reward | null>(null);
  const [showMistakes, setShowMistakes] = useState(false);
  const generate = useServerFn(generateExam);

  const plan = app.plans.find((p) => p.id === planId);
  const questions = plan?.examQuestions ?? null;

  const begin = (count: number) => {
    setAnswers(Array.from({ length: count }, () => null));
    setIndex(0);
    setReward(null);
    setShowMistakes(false);
    setNow(Date.now());
    setEndAt(Date.now() + EXAM_MINUTES * 60_000);
    setRunning(true);
  };

  const mutation = useMutation({
    mutationFn: () => {
      if (!plan) throw new Error("missing plan");
      return generate({
        data: {
          subject: subjectOf(plan.subject).name,
          grade: plan.grade,
          topics: plan.topics,
          notes: plan.materialNotes.slice(0, 8000),
          weak: plan.attempts.at(-1)?.weak ?? [],
        },
      });
    },
    onSuccess: (res) => {
      if (!res.ok) return void toast.error(res.error);
      spendEnergy();
      setExamQuestions(planId, res.data);
      begin(res.data.length);
    },
    onError: () => toast.error("حصلت مشكلة في الاتصال. جرب تاني."),
  });

  const submit = () => {
    setRunning(false);
    const r = recordExamAttempt(planId, answers);
    setReward(r);
    if (r.stars >= 2) void celebrate();
  };

  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [running]);

  const timeUp = running && now >= endAt;
  useEffect(() => {
    if (timeUp) {
      toast.info("الوقت خلص ⏰");
      submit();
    }
    // Submitting once when the timer runs out; submit reads the latest answers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeUp]);

  if (!hydrated) return <PageSkeleton />;
  if (!plan) return <PlanMissing />;

  const back = (
    <Link
      to="/plans/$planId"
      params={{ planId }}
      className="inline-flex items-center gap-1 text-sm font-bold text-muted-foreground hover:text-foreground"
    >
      <ChevronRight className="size-4" />
      رجوع للخطة
    </Link>
  );
  const subject = subjectOf(plan.subject);
  const studyLeft = plan.sessions.filter((s) => s.type !== "mock" && !s.done).length;
  const last = plan.attempts.at(-1);

  const start = () => {
    if (questions) return begin(questions.length);
    if (currentEnergy(app, Date.now()) < 1)
      return void toast.error("الطاقة خلصت ⚡ استنى شوية لحد ما تتشحن.");
    mutation.mutate();
  };

  if (studyLeft > 0 && !last)
    return (
      <div className="space-y-4">
        {back}
        <Empty
          emoji="🔒"
          title="الامتحان التجريبي لسه مقفول"
          text={`خلّص باقي الجلسات الأول (فاضل ${studyLeft}).`}
        />
      </div>
    );

  if (mutation.isPending)
    return <AiLoading lines={["بنكتب امتحانك…", "10 أسئلة من كل موضوعات الخطة. ده بياخد حوالي نص دقيقة."]} />;

  if (running && questions) {
    const q = questions[index];
    const answeredCount = answers.filter((a) => a !== null).length;
    const leftMs = endAt - now;
    return (
      <div className="space-y-4">
        <div className="sticky top-16 z-20 -mx-4 border-b bg-background/95 px-4 py-3 backdrop-blur-md">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-bold text-muted-foreground">
              سؤال {index + 1} من {questions.length}
            </span>
            <span
              role="timer"
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-black tabular-nums",
                leftMs < 120_000 ? "bg-destructive/15 text-destructive" : "bg-accent text-accent-foreground",
              )}
            >
              <Clock className="size-4" />
              {clock(leftMs)}
            </span>
          </div>
          <Bar value={(answeredCount / questions.length) * 100} className="mt-2 h-1.5" />
        </div>
        {q ? (
          <div className="card-soft p-5">
            <p className="text-xs font-bold text-muted-foreground">{q.topic}</p>
            <h2 className="mt-1 text-lg leading-relaxed font-extrabold" dir="auto">
              {q.q}
            </h2>
            <div className="mt-4 space-y-2" role="radiogroup" aria-label="الاختيارات">
              {q.options.map((opt, i) => (
                <button
                  key={i}
                  type="button"
                  role="radio"
                  aria-checked={answers[index] === i}
                  onClick={() => setAnswers((a) => a.map((v, k) => (k === index ? i : v)))}
                  className={cn(
                    "w-full rounded-2xl border p-3.5 text-start font-bold transition-colors",
                    answers[index] === i
                      ? "border-primary bg-accent text-accent-foreground"
                      : "hover:bg-muted",
                  )}
                >
                  <span dir="auto">{opt}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => setIndex((i) => i - 1)}
            className="h-12 rounded-full border-2 font-bold disabled:opacity-40"
          >
            السابق
          </button>
          {index + 1 < questions.length ? (
            <button
              type="button"
              onClick={() => setIndex((i) => i + 1)}
              className="h-12 rounded-full bg-gradient-primary font-bold text-on-gradient"
            >
              التالي
            </button>
          ) : (
            <button
              type="button"
              onClick={submit}
              className="h-12 rounded-full bg-success font-bold text-success-foreground"
            >
              سلّم الامتحان
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {back}
      <div>
        <p className="text-sm font-bold text-muted-foreground">
          {subject.emoji} {subject.name}
        </p>
        <h1 className="text-2xl font-black">الامتحان التجريبي</h1>
      </div>

      {reward ? (
        <RewardCard title="خلّصت الامتحان!" reward={reward}>
          {null}
        </RewardCard>
      ) : null}

      {last ? (
        <>
          <section className="card-soft grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 p-5">
            <div>
              <p className="text-sm font-bold text-muted-foreground">نتيجتك</p>
              <p className="text-5xl font-black text-gradient-primary">
                {last.score}
                <span className="text-2xl">/{last.total}</span>
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {last.score / last.total >= 0.8
                  ? "ممتاز! أنت جاهز تقريباً 💪"
                  : last.score / last.total >= 0.5
                    ? "كويس، بس لسه محتاج مراجعة."
                    : "محتاج تراجع نقط ضعفك وتعيد."}
              </p>
            </div>
            <Ring value={readinessOf(plan)} size={112} label="جاهزية" className="text-primary" />
          </section>

          <section className="card-soft p-5">
            <h2 className="font-extrabold">نقط الضعف</h2>
            {last.weak.length ? (
              <ul className="mt-3 flex flex-wrap gap-2">
                {last.weak.map((t) => (
                  <li
                    key={t}
                    className="rounded-full bg-destructive/10 px-3 py-1.5 text-sm font-bold text-destructive"
                  >
                    {t}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-muted-foreground">مفيش نقط ضعف — كل إجاباتك صح! 🌟</p>
            )}
          </section>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={last.wrong.length === 0}
              onClick={() => setShowMistakes((v) => !v)}
              aria-expanded={showMistakes}
              className="h-12 rounded-full bg-gradient-primary font-bold text-on-gradient shadow-glow disabled:opacity-50"
            >
              راجع أخطائي
            </button>
            <button
              type="button"
              onClick={start}
              className="flex h-12 items-center justify-center gap-2 rounded-full border-2 font-bold hover:bg-muted"
            >
              <RotateCcw className="size-4" />
              أعد الامتحان
            </button>
          </div>

          {showMistakes ? (
            <section className="space-y-3" aria-label="أخطائي">
              {last.wrong.map((w, i) => (
                <article key={i} className="card-soft p-4">
                  <p className="text-xs font-bold text-muted-foreground">{w.topic}</p>
                  <h3 className="mt-1 leading-relaxed font-extrabold" dir="auto">
                    {w.q}
                  </h3>
                  <p className="mt-3 rounded-2xl bg-destructive/10 px-3 py-2 text-sm" dir="auto">
                    <span className="font-bold">إجابتك: </span>
                    {w.chosen === null ? "متجاوبش" : w.options[w.chosen]}
                  </p>
                  <p className="mt-2 rounded-2xl bg-success/15 px-3 py-2 text-sm" dir="auto">
                    <span className="font-bold">الصح: </span>
                    {w.options[w.answer]}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground" dir="auto">
                    {w.explanation}
                  </p>
                </article>
              ))}
            </section>
          ) : null}
        </>
      ) : (
        <div className="card-soft space-y-4 p-5">
          <ul className="space-y-2">
            <li>📝 10 أسئلة من كل موضوعات الخطة</li>
            <li>⏱️ 20 دقيقة، وبيتسلّم لوحده لما الوقت يخلص</li>
            <li>🎯 في الآخر هتعرف نسبة جاهزيتك ونقط ضعفك</li>
          </ul>
          <button
            type="button"
            onClick={start}
            className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-gradient-primary text-lg font-black text-on-gradient shadow-glow"
          >
            ابدأ الامتحان
            {!questions ? (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-on-gradient/20 px-2 py-0.5 text-sm">
                <Zap className="size-3.5 fill-current" />
                -1
              </span>
            ) : null}
          </button>
        </div>
      )}
    </div>
  );
}
