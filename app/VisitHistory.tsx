"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { preference, setPreference, notifyPreferences } from "./preferences";

const Preferences = createContext<() => void>(() => {});

export function CookiePreferences() {
  const show = useContext(Preferences);
  return <button type="button" data-preferences onClick={show}>Cookie preferences</button>;
}

function allowed() {
  return preference("portfolio_exclude") !== "1" && preference("portfolio_analytics") === "yes";
}

function send(data: object) {
  return fetch("/admin/session?view=track", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data), keepalive: true,
  }).catch(() => null);
}

export const ActiveVisit = createContext("");

function observe(path: string, setSession: (session: string) => void) {
  let stopped = false;
  const listeners = new AbortController();
  const { signal } = listeners;
  let flush = () => {};
  let retry = 0;
  async function start(attempt = 0) {
    if (stopped || !allowed()) return;
    const check = await send({ check: true });
    if (stopped || !allowed()) return;
    if (check?.status !== 200) {
      if ((!check || check.status >= 500) && attempt < 2) {
        retry = window.setTimeout(() => start(attempt + 1), 1500 * (attempt + 1));
      }
      return;
    }
    if (!preference("portfolio_visitor")) setPreference("portfolio_visitor", crypto.randomUUID());
    const visitor = preference("portfolio_visitor");
    if (!visitor) return;
    const session = crypto.randomUUID();
    setSession(session);
    const interactions = [path === "/" ? "Home" : path === "/services" ? "Services" : "Portfolio"];
    let visible = document.hidden ? null : performance.now();
    let elapsed = 0;
    let previous = "";
    function active() {
      return allowed() && visitor === preference("portfolio_visitor");
    }
    let retries = 0;
    flush = () => {
      if (!active()) return;
      const duration = Math.floor((elapsed + (visible === null ? 0 : performance.now() - visible)) / 1000);
      const key = duration + "/" + interactions.length;
      if (previous === key) return;
      previous = key;
      void send({ session, duration, interactions }).then(response => {
        if (stopped || previous !== key || response?.ok) return;
        previous = "";
        if ((!response || response.status >= 500) && retries < 2 && active()) {
          window.clearTimeout(retry);
          retry = window.setTimeout(() => flush(), 1500 * ++retries);
        }
      });
    };
    function record(action: string) {
      if (active() && interactions.length < 50) interactions.push(action);
    }
    window.addEventListener("portfolio-section", e => record((e as CustomEvent).detail), { signal });
    document.addEventListener("click", e => {
      const item = e.target instanceof Element && e.target.closest("a,button");
      if (!item || item.closest(".cookie-choice, [data-preferences]")) return;
      record(item.getAttribute("data-visit") || (item.matches("a") ? "Link" : "Button"));
    }, { signal, capture: true });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        if (visible !== null) elapsed += performance.now() - visible;
        visible = null;
        flush();
      } else visible ??= performance.now();
    }, { signal });
    window.addEventListener("pagehide", () => flush(), { signal });
    const timer = setInterval(() => { if (!document.hidden) flush(); }, 60000);
    signal.addEventListener("abort", () => clearInterval(timer));
    flush();
  }
  const timer = setTimeout(start, 0);
  return () => {
    stopped = true;
    setSession("");
    clearTimeout(timer);
    clearTimeout(retry);
    listeners.abort();
    flush();
  };
}

export default function VisitHistory({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState("");
  const path = usePathname();
  const [choice, setChoice] = useState("");
  const [open, setOpen] = useState(false);
  const [adminSession, setAdminSession] = useState(false);
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    function sync() {
      setChoice(preference("portfolio_analytics") || "unset");
      setEnabled(allowed());
    }
    sync();
    const channel = typeof BroadcastChannel !== "undefined" && new BroadcastChannel("portfolio-preferences");
    if (channel) channel.onmessage = ({ data }) => {
      if (data === "admin" || data === "logout") setAdminSession(data === "admin");
      sync();
    };
    window.addEventListener("focus", sync);
    return () => {
      if (channel) channel.close();
      window.removeEventListener("focus", sync);
    };
  }, []);
  const admin = path.startsWith("/admin");
  useEffect(() => {
    if (enabled && !admin && !adminSession) return observe(path, setSession);
  }, [enabled, admin, adminSession, path]);
  function choose(value: string) {
    setPreference("portfolio_analytics", value);
    if (value === "no") setPreference("portfolio_visitor", "");
    setChoice(value);
    setEnabled(allowed());
    setOpen(false);
    notifyPreferences();
  }
  return <ActiveVisit.Provider value={enabled && !admin && !adminSession ? session : ""}>
    <Preferences.Provider value={() => setOpen(true)}>{children}</Preferences.Provider>
    {!admin && (open || choice === "unset") && <aside className="cookie-choice" aria-label="Cookie preferences">
      <p>Allow analytics cookies? An anonymous browser ID helps me count return visits, visible time and clicks. You can change this anytime.</p>
      <button onClick={() => choose("no")}>Reject</button>
      <button onClick={() => choose("yes")}>Accept analytics</button>
    </aside>}
  </ActiveVisit.Provider>;
}
