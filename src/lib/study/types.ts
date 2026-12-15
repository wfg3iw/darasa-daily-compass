export type SubjectId =
  | "arabic"
  | "physics"
  | "biology"
  | "chemistry"
  | "math"
  | "english"
  | "history";
export type Grade = "A+" | "A" | "B" | "pass";
export type SessionType = "revision" | "flashcards" | "quiz" | "mock";

export interface Flashcard {
  front: string;
  back: string;
}

export interface Question {
  q: string;
  options: string[];
  answer: number;
  explanation: string;
  topic: string;
}

export interface Explanation {
  summary: string;
  keyPoints: string[];
  examples: string[];
}

export interface SessionContent extends Explanation {
  flashcards: Flashcard[];
  quiz: Question[];
  checklist: string[];
}

export interface StudySession {
  id: string;
  date: string;
  topic: string;
  type: SessionType;
  pass: number;
  durationMin: number;
  xp: number;
  done: boolean;
  stars: number;
  quizScore: number | null;
  content: SessionContent | null;
}

export interface WrongItem {
  q: string;
  options: string[];
  answer: number;
  chosen: number | null;
  explanation: string;
  topic: string;
}

export interface ExamAttempt {
  date: string;
  score: number;
  total: number;
  wrong: WrongItem[];
  weak: string[];
}

export interface Plan {
  id: string;
  subject: SubjectId;
  examDate: string;
  grade: Grade;
  topics: string[];
  materialNotes: string;
  youtubeUrl: string;
  createdAt: string;
  sessions: StudySession[];
  examQuestions: Question[] | null;
  attempts: ExamAttempt[];
}

export interface ChatMsg {
  role: "user" | "assistant";
  content: string;
}

export interface AppState {
  plans: Plan[];
  xp: number;
  energy: number;
  energyAt: number;
  activity: Record<string, number>;
  badges: string[];
  chat: ChatMsg[];
}
