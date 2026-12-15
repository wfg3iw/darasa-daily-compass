import { useState } from "react";

import { Bar } from "@/components/study-ui";
import type { Flashcard } from "@/lib/study/types";

export function Flashcards({ cards, onDone }: { cards: Flashcard[]; onDone: () => void }) {
  // Cards the student doesn't know come back once at the end of the deck.
  const [queue, setQueue] = useState(() => cards.map((_, i) => i));
  const [pos, setPos] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState(0);
  const [repeated, setRepeated] = useState<number[]>([]);

  const cardIndex = queue[pos];
  const card = cardIndex === undefined ? undefined : cards[cardIndex];

  if (!card || cardIndex === undefined) {
    return (
      <div className="card-soft flex flex-col items-center gap-3 p-6 text-center">
        <p className="text-5xl">🃏</p>
        <h2 className="text-2xl font-black">خلصت البطاقات!</h2>
        <p className="text-muted-foreground">
          عرفت {Math.min(known, cards.length)} من {cards.length} بطاقة
        </p>
        <button
          type="button"
          onClick={onDone}
          className="mt-2 h-12 w-full rounded-full bg-gradient-primary font-bold text-on-gradient shadow-glow"
        >
          يلا على الاختبار
        </button>
      </div>
    );
  }

  const answer = (knows: boolean) => {
    if (knows) setKnown((k) => k + 1);
    else if (!repeated.includes(cardIndex)) {
      setRepeated((r) => [...r, cardIndex]);
      setQueue((q) => [...q, cardIndex]);
    }
    setFlipped(false);
    setPos((p) => p + 1);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Bar value={(pos / queue.length) * 100} />
        <span className="shrink-0 text-sm font-bold text-muted-foreground">
          {pos + 1}/{queue.length}
        </span>
      </div>
      <button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        aria-label={flipped ? "اقلب البطاقة للسؤال" : "اقلب البطاقة للإجابة"}
        className="flip-scene block h-64 w-full"
      >
        <div className="flip-inner size-full" data-flipped={flipped}>
          <div className="flip-face card-soft flex flex-col items-center justify-center gap-3 p-6 text-center">
            <span className="text-xs font-bold text-muted-foreground">السؤال</span>
            <p className="text-xl leading-relaxed font-extrabold" dir="auto">
              {card.front}
            </p>
            <span className="text-xs text-muted-foreground">دوس عشان تشوف الإجابة</span>
          </div>
          <div className="flip-face flip-back flex flex-col items-center justify-center gap-3 rounded-lg bg-gradient-primary p-6 text-center text-on-gradient shadow-glow">
            <span className="text-xs font-bold opacity-80">الإجابة</span>
            <p className="text-xl leading-relaxed font-extrabold" dir="auto">
              {card.back}
            </p>
          </div>
        </div>
      </button>
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => answer(false)}
          className="h-12 rounded-full border-2 border-destructive/40 font-bold text-destructive hover:bg-destructive/10"
        >
          مش عارف 🤔
        </button>
        <button
          type="button"
          onClick={() => answer(true)}
          className="h-12 rounded-full bg-success font-bold text-success-foreground"
        >
          عارف ✅
        </button>
      </div>
    </div>
  );
}
