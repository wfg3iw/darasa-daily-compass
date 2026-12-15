import { Check, X } from "lucide-react";
import { useState } from "react";

import { Stars } from "@/components/study-ui";
import { starsFor } from "@/lib/study/plan";
import type { Question } from "@/lib/study/types";
import { cn } from "@/lib/utils";

export function Quiz({
  questions,
  doneLabel,
  onFinish,
}: {
  questions: Question[];
  doneLabel: string;
  onFinish: (score: number) => void;
}) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const q = questions[index];

  if (finished || !q) {
    return (
      <div className="card-soft flex flex-col items-center gap-3 p-6 text-center">
        <p className="text-5xl">{score >= questions.length * 0.6 ? "🎉" : "💪"}</p>
        <h2 className="text-2xl font-black">
          نتيجتك {score} من {questions.length}
        </h2>
        <Stars count={starsFor(score, questions.length)} className="[&_svg]:size-8" />
        <button
          type="button"
          onClick={() => onFinish(score)}
          className="mt-2 h-12 w-full rounded-full bg-gradient-primary font-bold text-on-gradient shadow-glow"
        >
          {doneLabel}
        </button>
      </div>
    );
  }

  const answered = picked !== null;
  const pick = (i: number) => {
    if (answered) return;
    setPicked(i);
    if (i === q.answer) setScore((s) => s + 1);
  };
  const next = () => {
    setPicked(null);
    if (index + 1 >= questions.length) setFinished(true);
    else setIndex(index + 1);
  };

  return (
    <div className="space-y-4">
      <p className="text-sm font-bold text-muted-foreground">
        سؤال {index + 1} من {questions.length}
      </p>
      <div className="card-soft p-5">
        <h2 className="text-lg leading-relaxed font-extrabold" dir="auto">
          {q.q}
        </h2>
        <div className="mt-4 space-y-2">
          {q.options.map((opt, i) => {
            const right = answered && i === q.answer;
            const wrong = answered && i === picked && i !== q.answer;
            return (
              <button
                key={i}
                type="button"
                disabled={answered}
                onClick={() => pick(i)}
                className={cn(
                  "grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-2xl border p-3.5 text-start font-bold transition-colors",
                  !answered && "hover:border-primary hover:bg-accent",
                  right && "border-success bg-success/15",
                  wrong && "border-destructive bg-destructive/10",
                )}
              >
                <span dir="auto">{opt}</span>
                {right ? <Check className="size-5 text-success" /> : null}
                {wrong ? <X className="size-5 text-destructive" /> : null}
              </button>
            );
          })}
        </div>
        {answered ? (
          <div
            role="status"
            className={cn(
              "mt-4 rounded-2xl p-3 text-sm leading-relaxed",
              picked === q.answer ? "bg-success/15" : "bg-destructive/10",
            )}
          >
            {picked === q.answer ? (
              <p className="font-extrabold">إجابة صح! 👏</p>
            ) : (
              <>
                <p className="font-extrabold">إجابة غلط</p>
                <p className="mt-1" dir="auto">
                  {q.explanation}
                </p>
              </>
            )}
          </div>
        ) : null}
      </div>
      {answered ? (
        <button
          type="button"
          onClick={next}
          className="h-12 w-full rounded-full bg-gradient-primary font-bold text-on-gradient shadow-glow"
        >
          {index + 1 >= questions.length ? "شوف النتيجة" : "السؤال اللي بعده"}
        </button>
      ) : null}
    </div>
  );
}
