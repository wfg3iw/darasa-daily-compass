export async function celebrate() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const confetti = (await import("canvas-confetti")).default;
  const colors = ["#4f46e5", "#a855f7", "#f59e0b", "#22c55e"];
  void confetti({ particleCount: 120, spread: 80, origin: { y: 0.65 }, colors });
  window.setTimeout(() => {
    void confetti({ particleCount: 70, spread: 110, origin: { y: 0.55 }, colors });
  }, 300);
}
