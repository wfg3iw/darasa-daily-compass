import { createServerFn } from "@tanstack/react-start";
import type { ResponsesInputItem } from "@lovable.dev/ai-gateway";
import { z } from "zod";

import { runJson, runText } from "./ai.server";

const str = { type: "string" };
const strList = { type: "array", items: str };
const obj = (properties: Record<string, unknown>) => ({
  type: "object",
  additionalProperties: false,
  required: Object.keys(properties),
  properties,
});
const questionSchema = obj({
  q: str,
  options: strList,
  answer: { type: "integer" },
  explanation: str,
  topic: str,
});
const explanationProps = { summary: str, keyPoints: strList, examples: strList };

const Question = z.object({
  q: z.string(),
  options: z.array(z.string()).min(2),
  answer: z.number().int(),
  explanation: z.string(),
  topic: z.string(),
});
const Explanation = z.object({
  summary: z.string(),
  keyPoints: z.array(z.string()),
  examples: z.array(z.string()),
});
const SessionContent = Explanation.extend({
  flashcards: z.array(z.object({ front: z.string(), back: z.string() })).min(1),
  quiz: z.array(Question).min(1),
  checklist: z.array(z.string()),
});

type Q = z.infer<typeof Question>;

/** Models favour one answer slot, so shuffle the options and fix the index. */
function shuffleOptions(q: Q): Q {
  const answer = Math.min(Math.max(q.answer, 0), q.options.length - 1);
  const order = q.options.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const a = order[i] ?? 0;
    order[i] = order[j] ?? 0;
    order[j] = a;
  }
  return {
    ...q,
    options: order.map((i) => q.options[i] ?? ""),
    answer: order.indexOf(answer),
  };
}

const TEACHER =
  "أنت مدرس مصري شاطر ومحبوب بتجهّز محتوى مذاكرة لطلاب المرحلة الثانوية. اكتب بعربية مبسطة وواضحة وودودة، وكن دقيقاً علمياً. لو المادة هي اللغة الإنجليزية خلّي الأمثلة والأسئلة بالإنجليزية والشرح بالعربية. لو فيه ملاحظات من مذكرة الطالب اعتمد عليها أولاً. متستخدمش Markdown.";

const Ctx = z.object({
  subject: z.string().min(1).max(60),
  grade: z.string().max(20),
  topics: z.array(z.string().max(120)).max(40),
  notes: z.string().max(8000),
});

function contextText(c: z.infer<typeof Ctx>): string {
  return [
    `المادة: ${c.subject}`,
    `الدرجة المستهدفة: ${c.grade}`,
    `موضوعات الخطة: ${c.topics.join("، ")}`,
    c.notes ? `ملاحظات من مذكرة الطالب:\n${c.notes}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

const PASS_HINT = [
  "دي أول مرة الطالب يذاكر الموضوع: ابدأ من الأساسيات.",
  "دي مراجعة تانية: ركّز على التفاصيل والأخطاء الشائعة وخلّي الأسئلة أصعب شوية.",
  "دي مراجعة نهائية قبل الامتحان: أسئلة بمستوى الامتحان وتطبيقات غير مباشرة.",
];

export const generateSession = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    Ctx.extend({ topic: z.string().min(1).max(120), pass: z.number().int().min(0).max(5) }).parse(
      d,
    ),
  )
  .handler(async ({ data }) => {
    const res = await runJson(
      TEACHER,
      `${contextText(data)}\n\nجهّز جلسة مذاكرة 25 دقيقة عن موضوع: «${data.topic}».\n${PASS_HINT[Math.min(data.pass, 2)]}\n\nالمطلوب:\n- summary: ملخص قصير للموضوع (من 90 إلى 140 كلمة).\n- keyPoints: من 4 إلى 6 نقاط أساسية.\n- examples: 2 أو 3 أمثلة بسيطة.\n- flashcards: 6 بطاقات (سؤال قصير في الوجه، وإجابة قصيرة في الظهر).\n- quiz: 5 أسئلة اختيار من متعدد، كل سؤال له 4 اختيارات، answer هو رقم الاختيار الصحيح بداية من 0، explanation شرح قصير للإجابة الصحيحة، topic هو «${data.topic}».\n- checklist: من 4 إلى 5 حاجات لازم الطالب يذكرها لو شرح الموضوع بصوته.`,
      "study_session",
      obj({
        ...explanationProps,
        flashcards: { type: "array", items: obj({ front: str, back: str }) },
        quiz: { type: "array", items: questionSchema },
        checklist: strList,
      }),
      (raw) => SessionContent.parse(raw),
    );
    if (!res.ok) return res;
    return {
      ok: true as const,
      data: {
        ...res.data,
        flashcards: res.data.flashcards.slice(0, 8),
        quiz: res.data.quiz.slice(0, 5).map((q) => shuffleOptions({ ...q, topic: data.topic })),
      },
    };
  });

export const explainAgain = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        subject: z.string().min(1).max(60),
        topic: z.string().min(1).max(120),
        previous: z.string().max(3000),
      })
      .parse(d),
  )
  .handler(async ({ data }) =>
    runJson(
      TEACHER,
      `المادة: ${data.subject}\nالموضوع: «${data.topic}»\n\nالطالب مفهمش الشرح ده:\n${data.previous}\n\nاشرح الموضوع تاني بطريقة مختلفة وأبسط، باللهجة المصرية، واستخدم تشبيه من الحياة اليومية.\n- summary: الشرح الجديد (من 90 إلى 140 كلمة).\n- keyPoints: من 3 إلى 5 نقاط بأبسط صياغة.\n- examples: مثالين جداد أسهل.`,
      "explanation",
      obj(explanationProps),
      (raw) => Explanation.parse(raw),
    ),
  );

export const generateExam = createServerFn({ method: "POST" })
  .inputValidator((d) => Ctx.extend({ weak: z.array(z.string().max(120)).max(40) }).parse(d))
  .handler(async ({ data }) => {
    const res = await runJson(
      TEACHER,
      `${contextText(data)}\n${data.weak.length ? `الطالب ضعيف في: ${data.weak.join("، ")} — زوّد أسئلتها.\n` : ""}\nاكتب امتحان تجريبي من 10 أسئلة اختيار من متعدد بمستوى الامتحان الحقيقي، موزعة على كل موضوعات الخطة. كل سؤال له 4 اختيارات، answer رقم الاختيار الصحيح بداية من 0، explanation شرح قصير للإجابة الصحيحة، topic لازم يكون اسم واحد من موضوعات الخطة بنفس كتابته بالظبط.`,
      "mock_exam",
      obj({ questions: { type: "array", items: questionSchema } }),
      (raw) => z.object({ questions: z.array(Question).min(1) }).parse(raw),
    );
    if (!res.ok) return res;
    const fallback = data.topics[0] ?? "";
    return {
      ok: true as const,
      data: res.data.questions.slice(0, 10).map((q) =>
        shuffleOptions({ ...q, topic: data.topics.includes(q.topic) ? q.topic : fallback }),
      ),
    };
  });

export const tutorChat = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        context: z.string().max(1500),
        messages: z
          .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) }))
          .min(1)
          .max(20),
      })
      .parse(d),
  )
  .handler(async ({ data }) =>
    runText(
      `أنت «فلو»، مدرس خصوصي ذكي جوه تطبيق StudyFlow. بترد دايماً باللهجة المصرية العامية، بأسلوب ودود ومشجع ومختصر. اشرح خطوة خطوة بأمثلة بسيطة، ولو الطالب سأل عن حاجة برا المذاكرة رجّعه بلطف للمذاكرة. متستخدمش Markdown ولا نجوم؛ اكتب نص عادي وسطور قصيرة.\n${data.context}`,
      data.messages.map((m) => ({ role: m.role, content: m.content })),
    ),
  );

const MAX_FILE_CHARS = 4_500_000;

export const summarizeMaterial = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        subject: z.string().min(1).max(60),
        text: z.string().max(20000),
        files: z
          .array(
            z.object({
              name: z.string().max(200),
              kind: z.enum(["pdf", "image"]),
              dataUrl: z.string().startsWith("data:").max(MAX_FILE_CHARS),
            }),
          )
          .max(3),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const content: Extract<ResponsesInputItem, { role?: "user" }>["content"] = [
      {
        type: "input_text",
        text: `دي مذكرة طالب في مادة ${data.subject}. استخرج منها ملاحظات مذاكرة منظمة بالعربية (تعريفات، قواعد، قوانين، أمثلة مهمة) في حدود 600 كلمة، من غير مقدمات.${data.text ? `\n\nنص من الطالب:\n${data.text}` : ""}`,
      },
    ];
    for (const f of data.files) {
      if (f.kind === "pdf")
        content.push({ type: "input_file", filename: f.name, file_data: f.dataUrl });
      else content.push({ type: "input_image", image_url: f.dataUrl, detail: "auto" });
    }
    return runText(TEACHER, [{ role: "user", content }]);
  });
