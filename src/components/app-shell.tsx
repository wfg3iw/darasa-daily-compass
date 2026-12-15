import { Link } from "@tanstack/react-router";
import { Home, Library, Moon, PlusCircle, Sun, Zap } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { TutorChat } from "@/components/tutor-chat";
import { useNow } from "@/hooks/use-now";
import { clock } from "@/lib/study/format";
import { MAX_ENERGY, currentEnergy, msToNextEnergy } from "@/lib/study/plan";
import { useApp } from "@/lib/study/store";

const THEME_KEY = "studyflow:theme";

const NAV = [
  { to: "/", label: "الرئيسية", icon: Home },
  { to: "/new", label: "خطة جديدة", icon: PlusCircle },
  { to: "/library", label: "المكتبة", icon: Library },
] as const;

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2" aria-label="StudyFlow الرئيسية">
      <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-primary text-on-gradient shadow-glow">
        <Zap className="size-5 fill-current" />
      </span>
      <span className="text-xl font-black text-gradient-primary" dir="ltr">
        StudyFlow
      </span>
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const app = useApp();
  const now = useNow(15_000);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem(THEME_KEY);
    const isDark = saved
      ? saved === "dark"
      : window.matchMedia("(prefers-color-scheme: dark)").matches;
    setDark(isDark);
    document.documentElement.classList.toggle("dark", isDark);
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    window.localStorage.setItem(THEME_KEY, next ? "dark" : "light");
  };

  const energy = currentEnergy(app, now);
  const wait = msToNextEnergy(app, now);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-2 px-4">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex" aria-label="التنقل الرئيسي">
            {NAV.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                activeOptions={{ exact: true }}
                className="rounded-full px-3 py-2 text-sm font-bold text-muted-foreground hover:bg-accent"
                activeProps={{ className: "bg-accent text-accent-foreground" }}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <span
              className="inline-flex h-9 items-center gap-1 rounded-full bg-secondary px-3 text-sm font-bold"
              title={wait ? `نقطة طاقة جديدة بعد ${clock(wait)}` : "الطاقة كاملة"}
            >
              <Zap className="size-4 fill-energy text-energy" />
              <span aria-label="الطاقة">
                {energy}/{MAX_ENERGY}
              </span>
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={dark ? "الوضع النهاري" : "الوضع الليلي"}
              className="inline-flex size-9 items-center justify-center rounded-full bg-secondary hover:bg-accent"
            >
              {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pt-5 pb-28 md:pb-12">{children}</main>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 backdrop-blur-md md:hidden"
        aria-label="التنقل السفلي"
      >
        <div className="mx-auto grid max-w-3xl grid-cols-3">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: true }}
              className="flex flex-col items-center gap-1 py-2.5 text-xs font-bold text-muted-foreground"
              activeProps={{ className: "text-primary" }}
            >
              <n.icon className="size-5" />
              {n.label}
            </Link>
          ))}
        </div>
      </nav>

      <TutorChat />
    </div>
  );
}
