import { useSyncExternalStore } from "react";
import {
  BADGES,
  MAX_ENERGY,
  REFILL_MS,
  buildSessions,
  currentEnergy,
  gradeExam,
  starsFor,
  toISO,
} from "./plan";
import type {
  AppState,
  ChatMsg,
  Grade,
  Plan,
  Question,
  SessionContent,
  SubjectId,
} from "./types";

const KEY = "studyflow:v1";

const DEFAULT: AppState = {
  plans: [],
  xp: 0,
  energy: MAX_ENERGY,
  energyAt: 0,
  activity: {},
  badges: [],
  chat: [],
};

let state: AppState = DEFAULT;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) state = { ...DEFAULT, ...(JSON.parse(raw) as Partial<AppState>) };
  } catch {
    state = DEFAULT;
  }
}

function commit(next: AppState) {
  const today = toISO(new Date());
  const badges = BADGES.filter((b) => next.badges.includes(b.id) || b.earned(next, today)).map(
    (b) => b.id,
  );
  state = { ...next, badges };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage full or blocked: keep working in memory.
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function getState(): AppState {
  load();
  return state;
}

export function useApp(): AppState {
  return useSyncExternalStore(subscribe, getState, () => DEFAULT);
}

const noop = () => () => {};
/** False during server render and hydration; saved data is only readable after it. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}

function updatePlan(planId: string, fn: (p: Plan) => Plan, extra?: Partial<AppState>) {
  const s = getState();
  commit({ ...s, ...extra, plans: s.plans.map((p) => (p.id === planId ? fn(p) : p)) });
}

export function createPlan(input: {
  subject: SubjectId;
  examDate: string;
  grade: Grade;
  topics: string[];
  materialNotes: string;
  youtubeUrl: string;
}): Plan {
  const today = toISO(new Date());
  const plan: Plan = {
    ...input,
    id: `p${Date.now().toString(36)}`,
    createdAt: today,
    sessions: buildSessions(input.topics, input.grade, input.examDate, today),
    examQuestions: null,
    attempts: [],
  };
  const s = getState();
  commit({ ...s, plans: [plan, ...s.plans] });
  return plan;
}

export function deletePlan(planId: string) {
  const s = getState();
  commit({ ...s, plans: s.plans.filter((p) => p.id !== planId) });
}

export function setSessionContent(planId: string, sessionId: string, content: SessionContent) {
  updatePlan(planId, (p) => ({
    ...p,
    sessions: p.sessions.map((x) => (x.id === sessionId ? { ...x, content } : x)),
  }));
}

function logActivity(s: AppState, minutes: number): Record<string, number> {
  const today = toISO(new Date());
  return { ...s.activity, [today]: (s.activity[today] ?? 0) + minutes };
}

export interface Reward {
  xp: number;
  stars: number;
  newBadges: string[];
}

export function completeSession(
  planId: string,
  sessionId: string,
  score: number,
  total: number,
): Reward {
  const s = getState();
  const session = s.plans.find((p) => p.id === planId)?.sessions.find((x) => x.id === sessionId);
  if (!session) return { xp: 0, stars: 0, newBadges: [] };
  const stars = starsFor(score, total);
  // A repeat only pays out for the stars it adds.
  const xp = session.done ? Math.max(0, stars - session.stars) * 10 : session.xp + stars * 10;
  const before = s.badges;
  updatePlan(
    planId,
    (p) => ({
      ...p,
      sessions: p.sessions.map((x) =>
        x.id === sessionId
          ? {
              ...x,
              done: true,
              stars: Math.max(x.stars, stars),
              quizScore: Math.max(x.quizScore ?? 0, score),
            }
          : x,
      ),
    }),
    { xp: s.xp + xp, activity: logActivity(s, session.durationMin) },
  );
  return { xp, stars, newBadges: getState().badges.filter((b) => !before.includes(b)) };
}

export function setExamQuestions(planId: string, questions: Question[]) {
  updatePlan(planId, (p) => ({ ...p, examQuestions: questions }));
}

export function recordExamAttempt(planId: string, answers: (number | null)[]): Reward {
  const s = getState();
  const plan = s.plans.find((p) => p.id === planId);
  const mock = plan?.sessions.find((x) => x.type === "mock");
  if (!plan || !mock || !plan.examQuestions) return { xp: 0, stars: 0, newBadges: [] };
  const result = gradeExam(plan.examQuestions, answers);
  const stars = starsFor(result.score, result.total);
  const xp = mock.done ? 30 : mock.xp + stars * 10;
  const before = s.badges;
  updatePlan(
    planId,
    (p) => ({
      ...p,
      examQuestions: null,
      attempts: [...p.attempts, { date: toISO(new Date()), ...result }],
      sessions: p.sessions.map((x) =>
        x.type === "mock"
          ? {
              ...x,
              done: true,
              stars: Math.max(x.stars, stars),
              quizScore: Math.max(x.quizScore ?? 0, result.score),
            }
          : x,
      ),
    }),
    { xp: s.xp + xp, activity: logActivity(s, mock.durationMin) },
  );
  return { xp, stars, newBadges: getState().badges.filter((b) => !before.includes(b)) };
}

/** Spends one energy point; false when the student has none left. */
export function spendEnergy(): boolean {
  const s = getState();
  const now = Date.now();
  const cur = currentEnergy(s, now);
  if (cur < 1) return false;
  const gained = Math.floor(Math.max(0, now - s.energyAt) / REFILL_MS);
  const energyAt = cur >= MAX_ENERGY ? now : s.energyAt + gained * REFILL_MS;
  commit({ ...s, energy: cur - 1, energyAt });
  return true;
}

export function setChat(chat: ChatMsg[]) {
  commit({ ...getState(), chat: chat.slice(-40) });
}
