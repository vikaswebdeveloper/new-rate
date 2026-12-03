"use client";
import { useEffect, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";

/**
 * Live dashboards without wasting the free database.
 *
 * Every poll asks a tiny endpoint "did anything change?". The moment the answer differs (the owner approved a store,
 * a new alert arrived, ...) the page data is re-fetched. To keep database use low the poll speed adapts:
 *   - you are active (touched, typed, scrolled in the last 45 s) ........ every 20 s
 *   - idle for 45 s - 5 min ............................................ every 60 s
 *   - idle for more than 5 min ......................................... every 3 min
 *   - tab hidden ........................................................ not at all (one check when you come back)
 *   - the server or network fails ...................................... backs off 5 s, 10 s, ... up to 60 s
 * It also re-syncs every 5 minutes (time-left counters). Switching back to the tab or window checks immediately. While you type in a field the refresh waits until you leave it.
 */
export function LiveRefresh({ poll = 20_000, minute = 5 * 60_000 }: { poll?: number; minute?: number }) {
  const router = useRouter();
  const [, start] = useTransition();
  const version = useRef<string | null>(null);
  const pendingRefresh = useRef(false);
  const lastFull = useRef(Date.now());
  const lastActive = useRef(Date.now());
  const busy = useRef(false);
  const fails = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const typing = () => {
      const a = document.activeElement as HTMLElement | null;
      return !!a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA" || a.tagName === "SELECT");
    };
    const refresh = () => {
      if (typing()) { pendingRefresh.current = true; return; }
      pendingRefresh.current = false;
      lastFull.current = Date.now();
      start(() => router.refresh());
    };

    const delay = () => {
      if (fails.current > 0) return Math.min(60_000, 5_000 * 2 ** (fails.current - 1));
      const idle = Date.now() - lastActive.current;
      return idle < 45_000 ? poll : idle < 5 * 60_000 ? 60_000 : 180_000;
    };
    const schedule = () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = document.hidden ? null : setTimeout(check, delay());
    };

    async function check() {
      if (document.hidden || busy.current) return schedule();
      busy.current = true;
      try {
        const res = await fetch("/api/live", { cache: "no-store", credentials: "same-origin" });
        if (res.status === 401) { refresh(); return; } // signed out: the server redirects to the login page
        if (!res.ok) { fails.current++; return; }
        fails.current = 0;
        const { v } = (await res.json()) as { v: string };
        if (version.current !== null && v !== version.current) refresh();
        version.current = v;
        if (Date.now() - lastFull.current >= minute) refresh();
      } catch { fails.current++; /* offline: back off */ } finally { busy.current = false; schedule(); }
    }

    const markActive = () => { lastActive.current = Date.now(); };
    const onVisible = () => { if (!document.hidden) { markActive(); fails.current = 0; void check(); } };
    const onBlur = () => { if (pendingRefresh.current) setTimeout(refresh, 50); };
    const activity = ["pointerdown", "keydown", "touchstart", "scroll"] as const;
    activity.forEach((e) => window.addEventListener(e, markActive, { passive: true }));
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    window.addEventListener("online", onVisible);
    document.addEventListener("focusout", onBlur);
    void check();
    return () => {
      if (timer.current) clearTimeout(timer.current);
      activity.forEach((e) => window.removeEventListener(e, markActive));
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
      window.removeEventListener("online", onVisible);
      document.removeEventListener("focusout", onBlur);
    };
  }, [poll, minute, router]);

  return null;
}
