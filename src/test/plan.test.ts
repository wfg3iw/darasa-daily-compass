import { describe, expect, it } from "vitest";

import {
  MAX_ENERGY,
  REFILL_MS,
  buildSessions,
  currentEnergy,
  gradeExam,
  sessionStatus,
  starsFor,
  streakOf,
} from "@/lib/study/plan";

const topics = ["النحو", "البلاغة", "التعبير"];

describe("study plan", () => {
  it("builds a day-by-day plan that ends with a mock exam before the exam date", () => {
    const sessions = buildSessions(topics, "A", "2026-01-11", "2026-01-01");
    expect(sessions).toHaveLength(7);
    expect(sessions[0]?.date).toBe("2026-01-01");
    expect(sessions.at(-1)?.type).toBe("mock");
    expect(sessions.at(-1)?.date).toBe("2026-01-10");
    expect(sessions.slice(0, 3).map((s) => s.topic)).toEqual(topics);
    expect(sessions.every((s) => s.date < "2026-01-11")).toBe(true);
  });

  it("locks a session until the one before it is done", () => {
    const sessions = buildSessions(topics, "pass", "2026-01-11", "2026-01-01");
    expect(sessionStatus(sessions, 0)).toBe("current");
    expect(sessionStatus(sessions, 1)).toBe("locked");
    const first = sessions[0];
    if (first) first.done = true;
    expect(sessionStatus(sessions, 0)).toBe("done");
    expect(sessionStatus(sessions, 1)).toBe("current");
    expect(sessionStatus(sessions, 2)).toBe("locked");
  });

  it("gives 1 to 3 stars per quiz", () => {
    expect(starsFor(5, 5)).toBe(3);
    expect(starsFor(3, 5)).toBe(2);
    expect(starsFor(1, 5)).toBe(1);
  });

  it("lists the topics of wrong exam answers as weak topics", () => {
    const q = (topic: string) => ({ q: "?", options: ["a", "b"], answer: 0, explanation: "", topic });
    const r = gradeExam([q("النحو"), q("البلاغة"), q("النحو")], [1, 0, null]);
    expect(r.score).toBe(1);
    expect(r.weak).toEqual(["النحو"]);
    expect(r.wrong).toHaveLength(2);
  });

  it("counts a streak of consecutive study days", () => {
    const activity = { "2026-01-03": 25, "2026-01-04": 25, "2026-01-05": 25 };
    expect(streakOf(activity, "2026-01-05")).toBe(3);
    expect(streakOf(activity, "2026-01-06")).toBe(3);
    expect(streakOf(activity, "2026-01-07")).toBe(0);
  });

  it("refills one energy point every 20 minutes up to the maximum", () => {
    expect(currentEnergy({ energy: 2, energyAt: 0 }, REFILL_MS * 2)).toBe(4);
    expect(currentEnergy({ energy: 2, energyAt: 0 }, REFILL_MS * 50)).toBe(MAX_ENERGY);
  });
});
