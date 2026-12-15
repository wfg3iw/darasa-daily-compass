import type {
  AppState,
  Grade,
  Plan,
  Question,
  SessionType,
  StudySession,
  SubjectId,
  WrongItem,
} from "./types";

export const SUBJECTS: { id: SubjectId; name: string; emoji: string }[] = [
  { id: "arabic", name: "اللغة العربية", emoji: "📖" },
  { id: "physics", name: "الفيزياء", emoji: "⚛️" },
  { id: "biology", name: "الأحياء", emoji: "🧬" },
  { id: "chemistry", name: "الكيمياء", emoji: "🧪" },
  { id: "math", name: "الرياضيات", emoji: "📐" },
  { id: "english", name: "اللغة الإنجليزية", emoji: "🔤" },
  { id: "history", name: "التاريخ", emoji: "🏛️" },
];

export const GRADES: { id: Grade; label: string }[] = [
  { id: "A+", label: "A+" },
  { id: "A", label: "A" },
  { id: "B", label: "B" },
  { id: "pass", label: "نجاح فقط" },
];

export const TYPE_META: Record<SessionType, { label: string; xp: number; duration: number }> = {
  revision: { label: "مراجعة", xp: 40, duration: 25 },
  flashcards: { label: "بطاقات", xp: 50, duration: 25 },
  quiz: { label: "اختبار", xp: 60, duration: 25 },
  mock: { label: "امتحان تجريبي", xp: 150, duration: 20 },
};

/** How many times each topic is studied before the exam, by target grade. */
export const REPS: Record<Grade, number> = { "A+": 3, A: 2, B: 2, pass: 1 };
export const MAX_SESSIONS = 30;
export const MAX_ENERGY = 5;
export const REFILL_MS = 20 * 60 * 1000;
export const XP_PER_LEVEL = 200;
export const EXAM_MINUTES = 20;
export const EXAM_QUESTIONS = 10;

export function subjectOf(id: SubjectId) {
  return SUBJECTS.find((s) => s.id === id) ?? { id, name: id, emoji: "📚" };
}

export function toISO(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export function parseISO(s: string): Date {
  const [y = 1970, m = 1, d = 1] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(iso: string, n: number): string {
  const d = parseISO(iso);
  d.setDate(d.getDate() + n);
  return toISO(d);
}

export function daysBetween(fromISO: string, toISODate: string): number {
  return Math.round((parseISO(toISODate).getTime() - parseISO(fromISO).getTime()) / 86_400_000);
}

const PASS_TYPES: SessionType[] = ["revision", "flashcards", "quiz"];

/**
 * Day-by-day plan from today until the day before the exam: every topic is
 * studied once per pass, then the plan ends with one mock exam.
 */
export function buildSessions(
  topics: string[],
  grade: Grade,
  examDate: string,
  today: string,
): StudySession[] {
  const days = Math.max(1, daysBetween(today, examDate));
  const n = topics.length;
  if (n === 0) return [];
  const study = Math.min(MAX_SESSIONS, n * REPS[grade], Math.max(n, days - 1));
  const total = study + 1;
  const sessions: StudySession[] = [];
  for (let i = 0; i < study; i++) {
    const pass = Math.floor(i / n);
    const type = PASS_TYPES[pass] ?? "quiz";
    sessions.push({
      id: `s${i + 1}`,
      date: addDays(today, Math.floor((i * days) / total)),
      topic: topics[i % n] ?? "",
      type,
      pass,
      durationMin: TYPE_META[type].duration,
      xp: TYPE_META[type].xp,
      done: false,
      stars: 0,
      quizScore: null,
      content: null,
    });
  }
  sessions.push({
    id: "mock",
    date: addDays(today, days - 1),
    topic: "كل الموضوعات",
    type: "mock",
    pass: 0,
    durationMin: TYPE_META.mock.duration,
    xp: TYPE_META.mock.xp,
    done: false,
    stars: 0,
    quizScore: null,
    content: null,
  });
  return sessions;
}

export type SessionStatus = "done" | "current" | "locked";

/** A session opens only once every session before it is done. */
export function sessionStatus(sessions: StudySession[], index: number): SessionStatus {
  const s = sessions[index];
  if (!s) return "locked";
  if (s.done) return "done";
  return sessions.slice(0, index).every((p) => p.done) ? "current" : "locked";
}

/** 1 to 3 stars for a quiz: 90%+ is 3, 60%+ is 2, anything else is 1. */
export function starsFor(score: number, total: number): number {
  const pct = total > 0 ? score / total : 0;
  if (pct >= 0.9) return 3;
  if (pct >= 0.6) return 2;
  return 1;
}

export function levelFor(xp: number) {
  return {
    level: Math.floor(xp / XP_PER_LEVEL) + 1,
    into: xp % XP_PER_LEVEL,
    need: XP_PER_LEVEL,
  };
}

/** Consecutive study days ending today, or yesterday when today is still empty. */
export function streakOf(activity: Record<string, number>, today: string): number {
  let day = (activity[today] ?? 0) > 0 ? today : addDays(today, -1);
  let count = 0;
  while ((activity[day] ?? 0) > 0) {
    count++;
    day = addDays(day, -1);
  }
  return count;
}

export function progressOf(plan: Plan) {
  const done = plan.sessions.filter((s) => s.done).length;
  return { done, total: plan.sessions.length };
}

/** Readiness 0-100: study progress weighted by quiz results, then mostly the mock exam. */
export function readinessOf(plan: Plan): number {
  const study = plan.sessions.filter((s) => s.type !== "mock");
  const done = study.filter((s) => s.done);
  const doneFrac = study.length ? done.length / study.length : 0;
  const scored = done.filter((s) => s.quizScore !== null);
  const avgQuiz = scored.length
    ? scored.reduce((a, s) => a + (s.quizScore ?? 0) / (s.content?.quiz.length || 5), 0) /
      scored.length
    : 0;
  const base = doneFrac * (0.5 + 0.5 * avgQuiz);
  const last = plan.attempts.at(-1);
  if (!last) return Math.round(100 * base);
  return Math.round(100 * (0.6 * (last.score / last.total) + 0.4 * base));
}

export function gradeExam(questions: Question[], answers: (number | null)[]) {
  const wrong: WrongItem[] = [];
  const misses = new Map<string, number>();
  questions.forEach((q, i) => {
    const chosen = answers[i] ?? null;
    if (chosen === q.answer) return;
    wrong.push({ ...q, chosen });
    misses.set(q.topic, (misses.get(q.topic) ?? 0) + 1);
  });
  const weak = [...misses.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t);
  return { score: questions.length - wrong.length, total: questions.length, wrong, weak };
}

export function currentEnergy(state: Pick<AppState, "energy" | "energyAt">, now: number): number {
  const gained = Math.floor(Math.max(0, now - state.energyAt) / REFILL_MS);
  return Math.min(MAX_ENERGY, state.energy + gained);
}

export function msToNextEnergy(state: Pick<AppState, "energy" | "energyAt">, now: number): number {
  if (currentEnergy(state, now) >= MAX_ENERGY) return 0;
  return REFILL_MS - (Math.max(0, now - state.energyAt) % REFILL_MS);
}

export function isActivePlan(plan: Plan, today: string): boolean {
  return plan.examDate >= today;
}

export interface BadgeDef {
  id: string;
  name: string;
  desc: string;
  emoji: string;
  earned: (s: AppState, today: string) => boolean;
}

const allSessions = (s: AppState) => s.plans.flatMap((p) => p.sessions);

export const BADGES: BadgeDef[] = [
  {
    id: "first",
    name: "أول خطوة",
    desc: "خلّص أول جلسة",
    emoji: "🚀",
    earned: (s) => allSessions(s).some((x) => x.done),
  },
  {
    id: "ten",
    name: "مجتهد",
    desc: "خلّص 10 جلسات",
    emoji: "📚",
    earned: (s) => allSessions(s).filter((x) => x.done).length >= 10,
  },
  {
    id: "stars3",
    name: "نجم الاختبارات",
    desc: "هات 3 نجوم في اختبار",
    emoji: "⭐",
    earned: (s) => allSessions(s).some((x) => x.stars === 3),
  },
  {
    id: "streak3",
    name: "على الطريق",
    desc: "ذاكر 3 أيام ورا بعض",
    emoji: "🔥",
    earned: (s, t) => streakOf(s.activity, t) >= 3,
  },
  {
    id: "streak7",
    name: "أسبوع كامل",
    desc: "ذاكر 7 أيام ورا بعض",
    emoji: "🏅",
    earned: (s, t) => streakOf(s.activity, t) >= 7,
  },
  {
    id: "xp500",
    name: "جامع النقاط",
    desc: "اجمع 500 XP",
    emoji: "💎",
    earned: (s) => s.xp >= 500,
  },
  {
    id: "mock80",
    name: "جاهز للامتحان",
    desc: "هات 80% أو أكتر في الامتحان التجريبي",
    emoji: "🎓",
    earned: (s) => s.plans.some((p) => p.attempts.some((a) => a.score / a.total >= 0.8)),
  },
  {
    id: "planDone",
    name: "خطة كاملة",
    desc: "خلّص كل جلسات خطة",
    emoji: "🏆",
    earned: (s) => s.plans.some((p) => p.sessions.length > 0 && p.sessions.every((x) => x.done)),
  },
];
