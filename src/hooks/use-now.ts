import { useEffect, useState } from "react";

/** Current time, refreshed every `ms`; 0 until the browser has mounted. */
export function useNow(ms: number): number {
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const t = window.setInterval(() => setNow(Date.now()), ms);
    return () => window.clearInterval(t);
  }, [ms]);
  return now;
}
