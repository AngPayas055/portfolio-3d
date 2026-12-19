"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { preference, setPreference, notifyPreferences } from "./preferences";

function allowed() {
  return preference("portfolio_exclude") !== "1" && preference("portfolio_analytics") === "yes";
}

function send(data: object) {
  return fetch("/admin/session?view=track", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data), keepalive: true,
  }).catch(() => null);
}

function observe(path: string) {
  let stopped = false;
  const listeners = new AbortController();
  const { signal } = listeners;
  let flush = () => {};
  async function start() {
    if (!allowed() || (await send({ check: true }))?.status !== 200 || stopped || !allowed()) return;
    if (!preference("portfolio_visitor")) setPreference("portfolio_visitor", crypto.randomUUID());
    const visitor = preference("portfolio_visitor");
    if (!visitor) return;
    const session = crypto.randomUUID();
    const interactions = [path === "/" ? "Home" : path === "/services" ? "Services" : "Portfolio"];
    let visible = document.hidden ? null : performance.now();
    let elapsed = 0;
    let previous = "";
    function active() {
      return allowed() && visitor === preference("portfolio_visitor");
    }
    flush = () => {
      if (!active()) return;
      const duration = Math.floor((elapsed + (visible === null ? 0 : performance.now() - visible)) / 1000);
      const key = duration + "/" + interactions.length;
      if (previous === key) return;
      previous = key;
      void send({ session, duration, interactions }).then(response => {
        if (!response?.ok && previous === key) previous = "";
      });
    };
    function record(action: string) {
      if (active() && interactions.length < 50) interactions.push(action);
    }
    window.addEventListener("portfolio-section", e => record((e as CustomEvent).detail), { signal });
    document.addEventListener("click", e => {
      const item = e.target instanceof Element && e.target.closest("a,button");
      if (!item || item.closest(".cookie-choice")) return;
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
    clearTimeout(timer);
    listeners.abort();
    flush();
  };
}

export default function VisitHistory() {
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
    if (enabled && !admin && !adminSession) return observe(path);
  }, [enabled, admin, adminSession, path]);
  function choose(value: string) {
    setPreference("portfolio_analytics", value);
    if (value === "no") setPreference("portfolio_visitor", "");
    setChoice(value);
    setEnabled(allowed());
    setOpen(false);
    notifyPreferences();
  }
  if (admin || !choice) return null;
  return <aside className="cookie-choice" aria-label="Cookie preferences">
    {open || choice === "unset" ? <>
      <p>Allow analytics cookies? An anonymous browser ID helps me count return visits, visible time and clicks. You can change this anytime.</p>
      <button onClick={() => choose("no")}>Reject</button>
      <button onClick={() => choose("yes")}>Accept analytics</button>
    </> : <button onClick={() => setOpen(true)}>Cookies</button>}
  </aside>;
}
