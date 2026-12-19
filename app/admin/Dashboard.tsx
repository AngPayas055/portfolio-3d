"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, LockKeyhole, RefreshCw } from "lucide-react";

import { preference, setPreference, notifyPreferences } from "../preferences";
import Editor from "./Editor";
import Inbox from "./Inbox";
import EmailLogin from "./EmailLogin";
import styles from "./admin.module.css";

type Visit = { visitorId?: string; duration?: number; interactions?: string[]; at: string; session: string | null; browser: string; device: string };
type LinkedContact = { visitorId: string; name: string; email: string; createdAt: string };
type Report = { linked?: LinkedContact[]; expiresAt: number; total: number; visits: Visit[] };

const timeZone = "Asia/Manila";
const timestamp = new Intl.DateTimeFormat("en-PH", {
  timeZone, dateStyle: "medium", timeStyle: "medium",
});
const day = new Intl.DateTimeFormat("en-GB", {
  timeZone, month: "short", day: "numeric", year: "numeric",
});

export default function Dashboard() {
  const pending = useRef<AbortController | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [tab, setTab] = useState("Visits");
  const [restricted, setRestricted] = useState(false);
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState("");

  async function logout() {
    pending.current?.abort();
    setReport(null);
    setRestricted(false);
    setTab("Visits");
    setBusy(true);
    setMessage("");
    try {
      const result = await fetch("/admin/session", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "logout" }),
      });
      notifyPreferences("logout");
      if (!result.ok) throw new Error();
    } catch {
      setMessage("Could not confirm sign-out. Reconnect and try again.");
    } finally {
      setBusy(false);
    }
  }

  const load = useCallback(async (background = false) => {
    const request = new AbortController();
    pending.current?.abort();
    pending.current = request;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/admin/session", { cache: "no-store", signal: request.signal });
      if (request.signal.aborted) return;
      setRestricted(response.status === 403);
      if (response.status === 401 || response.status === 403) {
        setReport(null);
        return;
      }
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (!request.signal.aborted) {
        notifyPreferences("admin");
        setReport(data);
      }
    } catch {
      if (!request.signal.aborted) {
        if (!background) setReport(null);
        setMessage("Could not load visits. Check your connection and try again.");
      }
    } finally {
      if (!request.signal.aborted) setBusy(false);
    }
  }, []);

  const showVisits = !!report && tab === "Visits";
  useEffect(() => {
    if (!showVisits || busy) return;
    const refresh = () => {
      if (!document.hidden) void load(true);
    };
    const timer = window.setInterval(refresh, 30000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [showVisits, busy, load]);

  useEffect(() => {
    const timer = window.setTimeout(() => load(), 0);
    const restore = (event: PageTransitionEvent) => { if (event.persisted) void load(); };
    window.addEventListener("pageshow", restore);
    return () => {
      window.clearTimeout(timer);
      pending.current?.abort();
      window.removeEventListener("pageshow", restore);
    };
  }, [load]);

  useEffect(() => {
    if (!report) return;
    const timer = window.setTimeout(() => setReport(null), Math.max(0, report.expiresAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [report]);

  return (
    <main className={styles.page}>
      <div className={styles.wrap}>
        <div className={styles.top}>
          <span>JM / PORTFOLIO</span>
          {report || restricted ? <button onClick={logout}><LockKeyhole size={15} /> Sign out</button> :
            <Link href="/">Portfolio <ArrowUpRight size={16} /></Link>}
        </div>
        <div className={report ? styles.heading : styles.login}>
          <div className="kicker">PRIVATE / DASHBOARD</div>
          <h1>{restricted ? "Signed in" : !report ? "Dashboard" : tab === "Visits" ? "Visit history" : tab}<em>.</em></h1>
          {restricted && <>
            <p>Your account has standard access. Only admins can view analytics and messages.</p>
            <Link href="/">Return to portfolio <ArrowUpRight size={16} /></Link>
            <button disabled={busy} onClick={() => load()}>Check access again</button>
          </>}
          {!restricted && !report && (busy ? <p role="status">Checking session...</p> : <EmailLogin onLogin={load} />)}
          {message && <p role="alert">{message}</p>}
        </div>
        {report && <>
          <div className={styles.tabs}>
            {["Visits", "Inbox", "Website"].map(name => (
              <button key={name} aria-pressed={tab === name} onClick={() => setTab(name)}>{name}</button>
            ))}
          </div>
          {tab === "Website" ? <Editor checkAccess={load} /> : tab === "Inbox" ? <Inbox checkAccess={load} /> : <History report={report} busy={busy} refresh={() => load()} />}
        </>}
      </div>
    </main>
  );
}

function History({ report, busy, refresh }: { report: Report; busy: boolean; refresh: () => void }) {
  const [device, setDevice] = useState("");
  const [browser, setBrowser] = useState("");
  const [period, setPeriod] = useState("all");
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);
  const [excluded, setExcluded] = useState(() => preference("portfolio_exclude") === "1");
  function toggle() {
    setPreference("portfolio_exclude", excluded ? "" : "1");
    setExcluded(preference("portfolio_exclude") === "1");
    notifyPreferences();
  }
  const days = Array.from({ length: 7 }, (_, i) => day.format(now - (6 - i) * 86400000));
  const visits = report.visits.filter(v =>
    (!device || v.device === device) && (!browser || v.browser === browser) &&
    (period === "all" || days.slice(-Number(period)).includes(day.format(new Date(v.at))))
  );
  const first = new Map<string, Visit>();
  for (const v of report.visits) if (v.visitorId) first.set(v.visitorId, v);
  const groups = new Map<string, Visit[]>();
  const contacts = new Map<string, LinkedContact[]>();
  for (const contact of report.linked ?? []) {
    if (!contacts.has(contact.visitorId)) contacts.set(contact.visitorId, []);
    contacts.get(contact.visitorId)!.push(contact);
  }
  const returning = new Set<string>();
  let seconds = 0, measured = 0;
  visits.forEach((v, i) => {
    const id = v.visitorId || "legacy-" + i;
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id)!.push(v);
    if (v.visitorId && first.get(id) !== v) returning.add(id);
    if (v.duration != null) {
      seconds += v.duration;
      measured++;
    }
  });
  const unique = [...groups.keys()].filter(id => first.has(id)).length;
  function duration(s: number) {
    return Math.floor(s / 60) + "m " + s % 60 + "s";
  }
  const counts = days.map(d => visits.filter(v => day.format(new Date(v.at)) === d).length);
  const peak = Math.max(1, ...counts);
  const devices = Array.from(new Set(report.visits.map(v => v.device))).sort();
  const browsers = Array.from(new Set(report.visits.map(v => v.browser))).sort();

  return <>
    <div className={styles.toolbar}>
      <label><input type="checkbox" role="switch" checked={excluded} onChange={toggle} /> Exclude My Visits</label>
      <select aria-label="Period" value={period} onChange={e => setPeriod(e.target.value)}>
        <option value="all">All retained visits</option>
        <option value="7">Last 7 days</option>
        <option value="1">Today</option>
      </select>
      <select aria-label="Device" value={device} onChange={e => setDevice(e.target.value)}>
        <option value="">All devices</option>
        {devices.map(d => <option key={d}>{d}</option>)}
      </select>
      <select aria-label="Browser" value={browser} onChange={e => setBrowser(e.target.value)}>
        <option value="">All browsers</option>
        {browsers.map(b => <option key={b}>{b}</option>)}
      </select>
      <button disabled={busy} onClick={refresh}><RefreshCw size={15} /> {busy ? "Refreshing…" : "Refresh"}</button>
    </div>
    <p>Visits refresh every 30 seconds while visible. Admin sessions are always excluded. The switch keeps this browser excluded after sign-out.</p>
    <div className={styles.metrics}>
      <div><small>Unique visitors</small><strong>{unique}</strong></div>
      <div><small>Returning visitors</small><strong>{returning.size}</strong></div>
      <div><small>Avg. session duration</small><strong>{measured ? duration(Math.round(seconds / measured)) : "N/A"}</strong></div>
    </div>
    <div className={styles.panels}>
      <div>
        <small>Total visits &middot; lifetime</small><strong>{report.total.toLocaleString()}</strong>
        <small>Matching records</small><strong>{visits.length}</strong>
      </div>
      <div>
        <small>Visits · Last 7 days</small>
        <div className={styles.chart}>
          {days.map((d, i) => <div key={d} title={d}>
            {counts[i]}<i style={{ height: 90 * counts[i] / peak }} />
            <span>{d.split(" ")[0]}</span>
          </div>)}
        </div>
      </div>
      <div>
        <small>Devices</small>
        {devices.map(d => {
          const n = visits.filter(v => v.device === d).length;
          return n > 0 && <div className={styles.device} key={d}>
            {d} <span>{n}</span><progress value={n} max={visits.length} />
          </div>;
        })}
        {!visits.length && <p>No matching devices</p>}
      </div>
    </div>
    <p>Manila time &middot; Each page load starts a visit. Visitor metrics use matching identified visits and visible time. Legacy records count only toward visits.</p>
    <div className={styles.scroll}>
      <table>
        <thead><tr><th>Visitor / history</th><th>Visits</th><th>Latest visit</th><th>Device</th></tr></thead>
        <tbody>
          {[...groups].map(([key, rows]) => {
            const latest = rows[0];
            const submitted = contacts.get(key) ?? [];
            const label = submitted.length === 1 ? submitted[0].name :
              submitted.length ? submitted.length + " linked messages" : "Anonymous " + key.slice(0, 12);
            return <tr key={key}>
              <td><details>
                <summary>{latest.visitorId ? label + " \u00b7 " + (returning.has(key) ? "Returning" : "New") : "Legacy"}</summary>
                {submitted.map((contact, i) => <div key={i}>
                  <b>Contact submitted &middot; {timestamp.format(new Date(contact.createdAt))}</b>
                  <div>{contact.name} &middot; {contact.email}</div>
                  <small>Self-reported &middot; Unverified</small>
                </div>)}
                {rows.map((v, i) => <div key={i}>
                  <b>{timestamp.format(new Date(v.at))} &middot; {v.browser} &middot; {v.device}</b>
                  <div>{v.visitorId ? (first.get(key) === v ? "New" : "Returning") : "Legacy"} &middot; {v.duration == null ? "Duration unavailable" : duration(v.duration)} &middot; {v.session || "Ungrouped"}</div>
                  <div>{v.interactions?.join(" \u2192 ")}</div>
                </div>)}
              </details></td>
              <td>{rows.length}</td><td>{timestamp.format(new Date(latest.at))}</td>
              <td>{latest.browser} &middot; {latest.device}</td>
            </tr>;
          })}
          {!visits.length && <tr><td colSpan={4}>No visits match these filters.</td></tr>}
        </tbody>
      </table>
    </div>
  </>;
}
