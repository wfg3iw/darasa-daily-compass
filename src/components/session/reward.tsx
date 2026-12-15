import { Sparkles } from "lucide-react";
import type { ReactNode } from "react";

import { Stars } from "@/components/study-ui";
import { BADGES } from "@/lib/study/plan";
import type { Reward } from "@/lib/study/store";

export function RewardCard({
  title,
  reward,
  children,
}: {
  title: string;
  reward: Reward;
  children: ReactNode;
}) {
  const badges = BADGES.filter((b) => reward.newBadges.includes(b.id));
  return (
    <div className="card-soft flex flex-col items-center gap-3 p-6 text-center">
      <p className="text-6xl">🎉</p>
      <h2 className="text-2xl font-black">{title}</h2>
      <Stars count={reward.stars} className="[&_svg]:size-9" />
      <p className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-lg font-black text-accent-foreground">
        <Sparkles className="size-5 text-xp" />+{reward.xp} XP
      </p>
      {badges.map((b) => (
        <p key={b.id} className="rounded-2xl bg-muted px-4 py-2 font-bold">
          {b.emoji} شارة جديدة: {b.name}
        </p>
      ))}
      <div className="mt-2 flex w-full flex-col gap-2">{children}</div>
    </div>
  );
}
