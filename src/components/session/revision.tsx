import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, RotateCcw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { explainAgain } from "@/lib/ai.functions";
import type { Explanation } from "@/lib/study/types";

export function Revision({
  subject,
  topic,
  content,
  onClear,
}: {
  subject: string;
  topic: string;
  content: Explanation;
  onClear: () => void;
}) {
  const [shown, setShown] = useState<Explanation>(content);
  const explain = useServerFn(explainAgain);
  const mutation = useMutation({
    mutationFn: () =>
      explain({ data: { subject, topic, previous: shown.summary.slice(0, 3000) } }),
    onSuccess: (res) => {
      if (res.ok) {
        setShown(res.data);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else toast.error(res.error);
    },
    onError: () => toast.error("حصلت مشكلة في الاتصال. جرب تاني."),
  });

  return (
    <div className="space-y-4">
      <article className="card-soft space-y-5 p-5">
        <div>
          <h2 className="text-xl font-black">📖 ملخص {topic}</h2>
          <p className="mt-2 leading-loose whitespace-pre-wrap" dir="auto">
            {shown.summary}
          </p>
        </div>
        <div>
          <h3 className="font-extrabold">⭐ أهم النقاط</h3>
          <ul className="mt-2 space-y-2">
            {shown.keyPoints.map((p) => (
              <li key={p} className="rounded-2xl bg-accent px-3 py-2 leading-relaxed" dir="auto">
                {p}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="font-extrabold">💡 أمثلة</h3>
          <ul className="mt-2 space-y-2">
            {shown.examples.map((e) => (
              <li
                key={e}
                className="rounded-2xl border border-dashed px-3 py-2 leading-relaxed"
                dir="auto"
              >
                {e}
              </li>
            ))}
          </ul>
        </div>
      </article>
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending}
          className="flex h-12 items-center justify-center gap-2 rounded-full border-2 font-bold hover:bg-muted disabled:opacity-60"
        >
          {mutation.isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <RotateCcw className="size-4" />
          )}
          {mutation.isPending ? "بنشرح تاني…" : "اشرح تاني"}
        </button>
        <button
          type="button"
          onClick={onClear}
          className="h-12 rounded-full bg-gradient-primary font-bold text-on-gradient shadow-glow"
        >
          كله واضح ✅
        </button>
      </div>
    </div>
  );
}
