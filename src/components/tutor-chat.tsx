import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Bot, Send, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { tutorChat } from "@/lib/ai.functions";
import { isActivePlan, subjectOf, toISO } from "@/lib/study/plan";
import { setChat, useApp } from "@/lib/study/store";
import type { ChatMsg } from "@/lib/study/types";

export function TutorChat() {
  const app = useApp();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const ask = useServerFn(tutorChat);

  const today = toISO(new Date());
  const plan = app.plans.find((p) => isActivePlan(p, today)) ?? app.plans[0];
  const context = plan
    ? `الطالب بيذاكر ${subjectOf(plan.subject).name} وموضوعات خطته: ${plan.topics.join("، ")}. الدرجة المستهدفة: ${plan.grade}.`
    : "الطالب لسه معملش خطة مذاكرة.";
  const suggestions = plan
    ? plan.topics.slice(0, 3).map((t) => `اشرحلي ${t} ببساطة`)
    : ["إزاي أنظم وقتي للمذاكرة؟", "إزاي أذاكر من غير ما أنسى؟"];

  const mutation = useMutation({
    mutationFn: (messages: ChatMsg[]) =>
      ask({ data: { context: context.slice(0, 1500), messages: messages.slice(-12) } }),
    onSuccess: (res, messages) => {
      setChat([
        ...messages,
        { role: "assistant", content: res.ok ? res.data : `⚠️ ${res.error}` },
      ]);
    },
    onError: (_e, messages) => {
      setChat([...messages, { role: "assistant", content: "⚠️ حصلت مشكلة في الاتصال. جرب تاني." }]);
    },
  });

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ block: "end" });
  }, [open, app.chat.length, mutation.isPending]);

  const send = (content: string) => {
    const clean = content.trim().slice(0, 2000);
    if (!clean || mutation.isPending) return;
    const messages: ChatMsg[] = [...app.chat, { role: "user", content: clean }];
    setChat(messages);
    setText("");
    mutation.mutate(messages);
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="افتح المدرس الذكي"
        className="fixed end-4 bottom-20 z-40 flex size-14 items-center justify-center rounded-full bg-gradient-primary text-on-gradient shadow-glow transition-transform hover:scale-105 md:bottom-6"
      >
        <Bot className="size-7" />
      </button>
    );
  }

  return (
    <section
      aria-label="المدرس الذكي"
      className="fixed inset-x-2 bottom-2 z-50 flex h-[min(34rem,calc(100dvh-1rem))] flex-col overflow-hidden rounded-lg border bg-card shadow-glow sm:inset-x-auto sm:end-4 sm:bottom-4 sm:w-96"
    >
      <header className="flex items-center justify-between gap-2 bg-gradient-primary px-4 py-3 text-on-gradient">
        <div className="flex min-w-0 items-center gap-2">
          <Bot className="size-6 shrink-0" />
          <div className="min-w-0">
            <h2 className="font-extrabold leading-tight">فلو — المدرس الذكي</h2>
            <p className="truncate text-xs opacity-85">اسألني في أي حاجة من خطتك</p>
          </div>
        </div>
        <div className="flex shrink-0 gap-1">
          {app.chat.length > 0 ? (
            <button
              type="button"
              onClick={() => setChat([])}
              aria-label="امسح المحادثة"
              className="rounded-full p-2 hover:bg-on-gradient/20"
            >
              <Trash2 className="size-4" />
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="اقفل المدرس الذكي"
            className="rounded-full p-2 hover:bg-on-gradient/20"
          >
            <X className="size-4" />
          </button>
        </div>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto p-3" aria-live="polite">
        {app.chat.length === 0 ? (
          <div className="space-y-3 p-2 text-center">
            <p className="text-3xl">👋</p>
            <p className="font-bold">أهلاً! أنا فلو، مدرسك الخصوصي.</p>
            <div className="flex flex-col gap-2">
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => send(s)}
                  className="rounded-full bg-accent px-3 py-2 text-sm font-bold text-accent-foreground hover:opacity-90"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        {app.chat.map((m, i) => (
          <div key={i} className={m.role === "user" ? "flex justify-start" : "flex justify-end"}>
            <p
              className={
                m.role === "user"
                  ? "max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-ss-sm bg-gradient-primary px-3 py-2 text-sm leading-relaxed text-on-gradient"
                  : "max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-se-sm bg-muted px-3 py-2 text-sm leading-relaxed"
              }
            >
              {m.content}
            </p>
          </div>
        ))}
        {mutation.isPending ? (
          <div className="flex justify-end">
            <p className="rounded-2xl bg-muted px-3 py-2 text-sm text-muted-foreground" role="status">
              فلو بيكتب…
            </p>
          </div>
        ) : null}
        <div ref={endRef} />
      </div>

      <form
        className="flex items-center gap-2 border-t p-2"
        onSubmit={(e) => {
          e.preventDefault();
          send(text);
        }}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="اكتب سؤالك…"
          aria-label="سؤالك للمدرس"
          maxLength={2000}
          className="h-11 min-w-0 flex-1 rounded-full border bg-background px-4 text-sm outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40"
        />
        <button
          type="submit"
          disabled={!text.trim() || mutation.isPending}
          aria-label="ابعت"
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-gradient-primary text-on-gradient disabled:opacity-50"
        >
          <Send className="size-4 -scale-x-100" />
        </button>
      </form>
    </section>
  );
}
