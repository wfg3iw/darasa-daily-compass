import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ChevronRight, Clock, Lock, Sparkles, Zap } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Flashcards } from "@/components/session/flashcards";
import { KnowledgeCheck } from "@/components/session/knowledge-check";
import { Quiz } from "@/components/session/quiz";
import { Revision } from "@/components/session/revision";
import { RewardCard } from "@/components/session/reward";
import { AiLoading, Empty, PageSkeleton, PlanMissing } from "@/components/study-ui";
import { generateSession } from "@/lib/ai.functions";
import { pageHead } from "@/lib/seo";
import { celebrate } from "@/lib/study/celebrate";
import { TYPE_META, currentEnergy, sessionStatus, subjectOf } from "@/lib/study/plan";
import {
  completeSession,
  setSessionContent,
  spendEnergy,
  useApp,
  useHydrated,
  type Reward,
} from "@/lib/study/store";
import type { Question } from "@/lib/study/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/plans/$planId/session/$sessionId")({
  head: () => pageHead("جلسة مذاكرة", "جلسة من 4 خطوات: مراجعة، بطاقات، اختبار، وتأكيد أخير."),
  component: SessionPage,
});

type Step = "intro" | "revision" | "flashcards" | "quiz" | "check" | "requiz" | "done";
const STEPS = ["مراجعة", "بطاقات", "اختبار", "تأكيد"];
const STEP_INDEX: Record<Step, number> = {
  intro: -1,
  revision: 0,
  flashcards: 1,
  quiz: 2,
  check: 3,
  requiz: 3,
  done: 4,
};

function shuffled<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const a = out[i] as T;
    out[i] = out[j] as T;
    out[j] = a;
  }
  return out;
}

function SessionPage() {
  const { planId, sessionId } = Route.useParams();
  const app = useApp();
  const hydrated = useHydrated();
  const [step, setStep] = useState<Step>("intro");
  const [score, setScore] = useState(0);
  const [again, setAgain] = useState<Question[]>([]);
  const [reward, setReward] = useState<Reward | null>(null);
  const generate = useServerFn(generateSession);

  const plan = app.plans.find((p) => p.id === planId);
  const index = plan?.sessions.findIndex((s) => s.id === sessionId) ?? -1;
  const session = plan?.sessions[index];

  const mutation = useMutation({
    mutationFn: () => {
      if (!plan || !session) throw new Error("missing session");
      return generate({
        data: {
          subject: subjectOf(plan.subject).name,
          grade: plan.grade,
          topics: plan.topics,
          notes: plan.materialNotes.slice(0, 8000),
          topic: session.topic,
          pass: session.pass,
        },
      });
    },
    onSuccess: (res) => {
      if (!res.ok) return void toast.error(res.error);
      spendEnergy();
      setSessionContent(planId, sessionId, res.data);
      setStep("revision");
    },
    onError: () => toast.error("حصلت مشكلة في الاتصال. جرب تاني."),
  });

  if (!hydrated) return <PageSkeleton />;
  if (!plan || !session) return <PlanMissing />;
  if (session.type === "mock") return <Navigate to="/plans/$planId/exam" params={{ planId }} />;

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

  if (sessionStatus(plan.sessions, index) === "locked")
    return (
      <div className="space-y-4">
        {back}
        <Empty
          emoji="🔒"
          title="الجلسة دي لسه مقفولة"
          text="خلّص الجلسة اللي قبلها الأول عشان تتفتح."
        >
          <Lock className="size-5 text-muted-foreground" />
        </Empty>
      </div>
    );

  const subject = subjectOf(plan.subject);
  const content = session.content;
  const next = plan.sessions[index + 1];

  const start = () => {
    if (content) return setStep("revision");
    if (currentEnergy(app, Date.now()) < 1)
      return void toast.error("الطاقة خلصت ⚡ استنى شوية لحد ما تتشحن.");
    mutation.mutate();
  };

  const finish = (finalScore: number) => {
    const r = completeSession(planId, sessionId, finalScore, content?.quiz.length ?? 5);
    setReward(r);
    setStep("done");
    void celebrate();
  };

  return (
    <div className="space-y-5">
      {back}
      <div>
        <p className="text-sm font-bold text-muted-foreground">
          {subject.emoji} {subject.name} · الجلسة {index + 1}
        </p>
        <h1 className="text-2xl font-black">{session.topic}</h1>
      </div>

      {step !== "intro" && step !== "done" ? (
        <ol className="grid grid-cols-4 gap-2" aria-label="خطوات الجلسة">
          {STEPS.map((label, i) => (
            <li
              key={label}
              aria-current={i === STEP_INDEX[step] ? "step" : undefined}
              className="text-center"
            >
              <div
                className={cn(
                  "h-2 rounded-full",
                  i <= STEP_INDEX[step] ? "bg-gradient-primary" : "bg-muted",
                )}
              />
              <span
                className={cn(
                  "mt-1 block text-xs font-bold",
                  i === STEP_INDEX[step] ? "text-primary" : "text-muted-foreground",
                )}
              >
                {i + 1}. {label}
              </span>
            </li>
          ))}
        </ol>
      ) : null}

      {mutation.isPending ? (
        <AiLoading lines={["بنجهّز جلستك…", "بنكتب الملخص والبطاقات والأسئلة. ده بياخد حوالي نص دقيقة."]} />
      ) : step === "intro" ? (
        <div className="card-soft space-y-4 p-5">
          <div className="flex flex-wrap gap-2 text-sm font-bold">
            <span className="rounded-full bg-accent px-3 py-1 text-accent-foreground">
              {TYPE_META[session.type].label}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1">
              <Clock className="size-4" />
              {session.durationMin} دقيقة
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1">
              <Sparkles className="size-4 text-xp" />+{session.xp} XP
            </span>
          </div>
          <ol className="space-y-2 text-sm">
            {[
              "مراجعة: ملخص قصير وأهم النقاط",
              "بطاقات: اقلب واختبر ذاكرتك",
              "اختبار: 5 أسئلة بتصحيح فوري",
              "تأكيد أخير: اختبار تاني أو اشرح بصوتك",
            ].map((t, i) => (
              <li key={t} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
                <span className="flex size-7 items-center justify-center rounded-full bg-accent text-xs font-black text-accent-foreground">
                  {i + 1}
                </span>
                {t}
              </li>
            ))}
          </ol>
          <button
            type="button"
            onClick={start}
            className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-gradient-primary text-lg font-black text-on-gradient shadow-glow"
          >
            {session.done ? "راجع الجلسة تاني" : content ? "كمّل الجلسة" : "ابدأ الجلسة"}
            {!content ? (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-on-gradient/20 px-2 py-0.5 text-sm">
                <Zap className="size-3.5 fill-current" />
                -1
              </span>
            ) : null}
          </button>
        </div>
      ) : null}

      {content && step === "revision" ? (
        <Revision
          subject={subject.name}
          topic={session.topic}
          content={content}
          onClear={() => setStep("flashcards")}
        />
      ) : null}
      {content && step === "flashcards" ? (
        <Flashcards cards={content.flashcards} onDone={() => setStep("quiz")} />
      ) : null}
      {content && step === "quiz" ? (
        <Quiz
          questions={content.quiz}
          doneLabel="على التأكيد الأخير"
          onFinish={(s) => {
            setScore(s);
            setStep("check");
          }}
        />
      ) : null}
      {content && step === "check" ? (
        <KnowledgeCheck
          checklist={content.checklist}
          onQuizAgain={() => {
            setAgain(shuffled(content.quiz));
            setStep("requiz");
          }}
          onFinish={() => finish(score)}
        />
      ) : null}
      {content && step === "requiz" ? (
        <Quiz
          questions={again}
          doneLabel="خلّصت الجلسة 🎉"
          onFinish={(s) => finish(Math.max(s, score))}
        />
      ) : null}

      {step === "done" && reward ? (
        <RewardCard title="برافو! خلّصت الجلسة" reward={reward}>
          {next ? (
            next.type === "mock" ? (
              <Link
                to="/plans/$planId/exam"
                params={{ planId }}
                className="flex h-12 items-center justify-center rounded-full bg-gradient-primary font-bold text-on-gradient shadow-glow"
              >
                الامتحان التجريبي اتفتح 🎓
              </Link>
            ) : (
              <Link
                to="/plans/$planId/session/$sessionId"
                params={{ planId, sessionId: next.id }}
                onClick={() => setStep("intro")}
                className="flex h-12 items-center justify-center rounded-full bg-gradient-primary font-bold text-on-gradient shadow-glow"
              >
                الجلسة اللي بعدها اتفتحت 🔓
              </Link>
            )
          ) : null}
          <Link
            to="/plans/$planId"
            params={{ planId }}
            className="flex h-12 items-center justify-center rounded-full border-2 font-bold hover:bg-muted"
          >
            رجوع للخطة
          </Link>
        </RewardCard>
      ) : null}
    </div>
  );
}
