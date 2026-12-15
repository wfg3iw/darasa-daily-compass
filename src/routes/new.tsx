import { useMutation } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { FileText, ImageIcon, Plus, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { AiLoading } from "@/components/study-ui";
import { Checkbox } from "@/components/ui/checkbox";
import { summarizeMaterial } from "@/lib/ai.functions";
import { pageHead } from "@/lib/seo";
import { GRADES, SUBJECTS, addDays, subjectOf, toISO } from "@/lib/study/plan";
import { createPlan } from "@/lib/study/store";
import type { Grade, SubjectId } from "@/lib/study/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/new")({
  head: () =>
    pageHead("خطة جديدة", "اختار المادة وتاريخ الامتحان والموضوعات، وStudyFlow يبنيلك خطة يوم بيوم."),
  component: NewPlanPage,
});

const SUGGESTED: Record<SubjectId, string[]> = {
  arabic: ["النحو", "البلاغة", "التعبير", "الأدب", "القراءة"],
  physics: ["الكهرباء", "المغناطيسية", "الحركة", "الموجات"],
  biology: ["الخلية", "الوراثة", "التنفس", "الدعامة والحركة"],
  chemistry: ["الاتزان الكيميائي", "الأحماض والقواعد", "الكيمياء العضوية", "العناصر الانتقالية"],
  math: ["التفاضل", "التكامل", "الجبر", "حساب المثلثات"],
  english: ["Grammar", "Vocabulary", "Reading", "Writing"],
  history: ["الحملة الفرنسية", "محمد علي", "ثورة 1919", "ثورة 1952"],
};

interface Topic {
  name: string;
  on: boolean;
}
interface Upload {
  name: string;
  kind: "pdf" | "image";
  dataUrl: string;
}

const MAX_FILE_BYTES = 3 * 1024 * 1024;
const MAX_FILES = 3;
const fieldClass =
  "h-12 w-full rounded-2xl border bg-background px-4 outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40";

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function NewPlanPage() {
  const navigate = useNavigate();
  const today = toISO(new Date());
  const [subject, setSubject] = useState<SubjectId>("arabic");
  const [examDate, setExamDate] = useState("");
  const [grade, setGrade] = useState<Grade>("A");
  const [topics, setTopics] = useState<Topic[]>([]);
  const [topicText, setTopicText] = useState("");
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [pasted, setPasted] = useState("");
  const [youtube, setYoutube] = useState("");

  const summarize = useServerFn(summarizeMaterial);
  const mutation = useMutation({
    mutationFn: async () => {
      const chosen = topics.filter((t) => t.on).map((t) => t.name);
      let notes = pasted.trim().slice(0, 8000);
      let warning = "";
      if (uploads.length > 0 || pasted.trim().length > 8000) {
        const res = await summarize({
          data: {
            subject: subjectOf(subject).name,
            text: pasted.trim().slice(0, 20000),
            files: uploads,
          },
        });
        if (res.ok) notes = res.data.slice(0, 8000);
        else warning = res.error;
      }
      const plan = createPlan({
        subject,
        examDate,
        grade,
        topics: chosen,
        materialNotes: notes,
        youtubeUrl: youtube.trim(),
      });
      return { plan, warning };
    },
    onSuccess: ({ plan, warning }) => {
      if (warning) toast.warning(`الخطة اتعملت، بس مقدرناش نقرأ الملفات. ${warning}`);
      else toast.success("خطتك جاهزة! 🎉");
      void navigate({ to: "/plans/$planId", params: { planId: plan.id } });
    },
    onError: () => toast.error("حصلت مشكلة وإحنا بنجهّز الخطة. جرب تاني."),
  });

  const addTopic = (raw: string) => {
    const name = raw.trim().slice(0, 80);
    if (!name) return;
    setTopics((prev) => (prev.some((t) => t.name === name) ? prev : [...prev, { name, on: true }]));
    setTopicText("");
  };

  const addFiles = async (files: FileList | null, kind: Upload["kind"]) => {
    if (!files) return;
    const next: Upload[] = [];
    for (const file of Array.from(files)) {
      if (uploads.length + next.length >= MAX_FILES) {
        toast.error(`أقصى عدد ${MAX_FILES} ملفات`);
        break;
      }
      if (file.size > MAX_FILE_BYTES) {
        toast.error(`${file.name} أكبر من 3 ميجا`);
        continue;
      }
      next.push({ name: file.name, kind, dataUrl: await readFile(file) });
    }
    setUploads((prev) => [...prev, ...next]);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!examDate || examDate <= today) return toast.error("اختار تاريخ امتحان بعد النهارده");
    if (!topics.some((t) => t.on)) return toast.error("ضيف موضوع واحد على الأقل");
    if (youtube.trim() && !/^https?:\/\/\S+$/.test(youtube.trim()))
      return toast.error("رابط يوتيوب مش صحيح");
    mutation.mutate();
    return undefined;
  };

  if (mutation.isPending)
    return (
      <AiLoading
        lines={[
          "بنجهّز خطتك…",
          uploads.length ? "بنقرأ الملفات اللي رفعتها، ده ممكن ياخد دقيقة." : "ثواني وتبقى جاهزة.",
        ]}
      />
    );

  const suggestions = SUGGESTED[subject].filter((s) => !topics.some((t) => t.name === s));

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <h1 className="text-2xl font-black">خطة مذاكرة جديدة</h1>
        <p className="mt-1 text-muted-foreground">جاوب على كام سؤال وإحنا نبنيلك الخطة.</p>
      </div>

      <fieldset className="card-soft p-4">
        <legend className="float-start mb-3 w-full font-extrabold">1. المادة</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {SUBJECTS.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={subject === s.id}
              onClick={() => setSubject(s.id)}
              className={cn(
                "flex items-center gap-2 rounded-2xl border p-3 text-start font-bold transition-colors",
                subject === s.id
                  ? "border-primary bg-accent text-accent-foreground"
                  : "hover:bg-muted",
              )}
            >
              <span className="text-xl">{s.emoji}</span>
              <span className="min-w-0 truncate">{s.name}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <div className="card-soft grid gap-4 p-4 sm:grid-cols-2">
        <div>
          <label htmlFor="exam-date" className="mb-2 block font-extrabold">
            2. تاريخ الامتحان
          </label>
          <input
            id="exam-date"
            type="date"
            required
            min={addDays(today, 1)}
            value={examDate}
            onChange={(e) => setExamDate(e.target.value)}
            className={fieldClass}
          />
        </div>
        <fieldset>
          <legend className="mb-2 font-extrabold">3. الدرجة المستهدفة</legend>
          <div className="grid grid-cols-4 gap-2">
            {GRADES.map((g) => (
              <button
                key={g.id}
                type="button"
                aria-pressed={grade === g.id}
                onClick={() => setGrade(g.id)}
                className={cn(
                  "h-12 rounded-2xl border px-1 text-sm font-extrabold transition-colors",
                  grade === g.id
                    ? "border-transparent bg-gradient-primary text-on-gradient"
                    : "hover:bg-muted",
                )}
              >
                {g.label}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="card-soft p-4">
        <label htmlFor="topic-input" className="mb-2 block font-extrabold">
          4. الموضوعات
        </label>
        <div className="flex gap-2">
          <input
            id="topic-input"
            value={topicText}
            onChange={(e) => setTopicText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addTopic(topicText);
              }
            }}
            placeholder="مثلاً: النحو"
            className={cn(fieldClass, "min-w-0 flex-1")}
          />
          <button
            type="button"
            onClick={() => addTopic(topicText)}
            aria-label="ضيف الموضوع"
            className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-primary text-on-gradient"
          >
            <Plus className="size-5" />
          </button>
        </div>
        {suggestions.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => addTopic(s)}
                className="rounded-full bg-secondary px-3 py-1.5 text-sm font-bold text-secondary-foreground hover:bg-accent"
              >
                + {s}
              </button>
            ))}
          </div>
        ) : null}
        {topics.length > 0 ? (
          <ul className="mt-3 space-y-2">
            {topics.map((t) => (
              <li
                key={t.name}
                className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl bg-muted px-3 py-2.5"
              >
                <Checkbox
                  id={`topic-${t.name}`}
                  checked={t.on}
                  onCheckedChange={(v) =>
                    setTopics((prev) =>
                      prev.map((x) => (x.name === t.name ? { ...x, on: v === true } : x)),
                    )
                  }
                />
                <label htmlFor={`topic-${t.name}`} className="truncate font-bold">
                  {t.name}
                </label>
                <button
                  type="button"
                  onClick={() => setTopics((prev) => prev.filter((x) => x.name !== t.name))}
                  aria-label={`امسح ${t.name}`}
                  className="rounded-full p-1 text-muted-foreground hover:text-destructive"
                >
                  <X className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className="card-soft space-y-4 p-4">
        <div>
          <h2 className="font-extrabold">5. مذكرتك (اختياري)</h2>
          <p className="text-sm text-muted-foreground">
            ارفع مذكرتك عشان الشرح والأسئلة يبقوا منها. لحد 3 ملفات، كل ملف 3 ميجا.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="flex cursor-pointer flex-col items-center gap-1 rounded-2xl border border-dashed p-4 text-center font-bold hover:bg-muted">
            <FileText className="size-6 text-primary" />
            ارفع PDF
            <input
              type="file"
              accept="application/pdf"
              multiple
              className="sr-only"
              onChange={(e) => {
                void addFiles(e.target.files, "pdf");
                e.target.value = "";
              }}
            />
          </label>
          <label className="flex cursor-pointer flex-col items-center gap-1 rounded-2xl border border-dashed p-4 text-center font-bold hover:bg-muted">
            <ImageIcon className="size-6 text-primary" />
            ارفع صورة
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              multiple
              className="sr-only"
              onChange={(e) => {
                void addFiles(e.target.files, "image");
                e.target.value = "";
              }}
            />
          </label>
        </div>
        {uploads.length > 0 ? (
          <ul className="space-y-2">
            {uploads.map((u) => (
              <li
                key={u.name}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-2xl bg-muted px-3 py-2 text-sm"
              >
                <span className="truncate font-bold" dir="auto">
                  {u.kind === "pdf" ? "📄" : "🖼️"} {u.name}
                </span>
                <button
                  type="button"
                  onClick={() => setUploads((prev) => prev.filter((x) => x !== u))}
                  aria-label={`امسح ${u.name}`}
                  className="rounded-full p-1 text-muted-foreground hover:text-destructive"
                >
                  <X className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <div>
          <label htmlFor="pasted" className="mb-2 block text-sm font-bold">
            أو الصق نص
          </label>
          <textarea
            id="pasted"
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            rows={4}
            maxLength={20000}
            placeholder="الصق هنا ملخص أو جزء من الكتاب…"
            className="w-full rounded-2xl border bg-background p-3 outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40"
          />
        </div>
        <div>
          <label htmlFor="youtube" className="mb-2 block text-sm font-bold">
            رابط يوتيوب
          </label>
          <input
            id="youtube"
            type="url"
            dir="ltr"
            value={youtube}
            onChange={(e) => setYoutube(e.target.value)}
            placeholder="https://youtube.com/watch?v=…"
            className={fieldClass}
          />
          <p className="mt-1 text-xs text-muted-foreground">
            الرابط بيتحفظ في خطتك عشان ترجعله بسرعة؛ التطبيق مش بيقرأ محتوى الفيديو.
          </p>
        </div>
      </div>

      <button
        type="submit"
        className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-gradient-primary text-lg font-black text-on-gradient shadow-glow"
      >
        <Sparkles className="size-5" />
        اعمل خطتي
      </button>
    </form>
  );
}
