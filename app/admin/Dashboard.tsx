"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, LockKeyhole, RefreshCw } from "lucide-react";
import { api } from "../api-origin";
import EmailLogin, { type Session } from "./EmailLogin";
import styles from "./admin.module.css";

type Visit = { at: string; session: string | null; browser: string; device: string };
type Report = { total: number; visits: Visit[] };

const timeZone = "Asia/Manila";
const timestamp = new Intl.DateTimeFormat("en-PH", {
  timeZone, dateStyle: "medium", timeStyle: "medium",
});
const day = new Intl.DateTimeFormat("en-GB", {
  timeZone, month: "short", day: "numeric", year: "numeric",
});

export default function Dashboard() {
  const session = useRef<Session | null>(null);
  const expiry = useRef<number | undefined>(undefined);
  const pending = useRef<AbortController | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const [report, setReport] = useState<Report | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const lock = useCallback(() => {
    pending.current?.abort();
    window.clearTimeout(expiry.current);
    const active = session.current;
    session.current = null;
    if (active) {
      void fetch(api + "/api/admin/logout", {
        method: "POST", redirect: "error", keepalive: true,
        headers: { Authorization: "Bearer " + active.token },
      }).catch(() => {});
    }
    setSignedIn(false);
    setReport(null);
    setBusy(false);
    setMessage("");
  }, []);

  useEffect(() => {
    window.addEventListener("pagehide", lock);
    return () => {
      window.removeEventListener("pagehide", lock);
      pending.current?.abort();
      window.clearTimeout(expiry.current);
    };
  }, [lock]);

  function login(active: Session) {
    setSignedIn(true);
    session.current = active;
    expiry.current = window.setTimeout(lock, Math.max(0, Date.parse(active.expiresAt) - Date.now()));
    void load();
  }

  async function load() {
    const secret = session.current?.token;
    if (!secret) return;
    if (!api || (!api.startsWith("https://") && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(api))) {
      setMessage("Configure an HTTPS API or a local development server.");
      return;
    }
    const request = new AbortController();
    pending.current?.abort();
    pending.current = request;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(api + "/api/visits", {
        headers: { Authorization: "Bearer " + secret },
        cache: "no-store", redirect: "error", signal: request.signal,
      });
      if (request.signal.aborted) return;
      if (response.status === 401) {
        lock();
        setMessage("Your session expired. Sign in again.");
        return;
      }
      if (!response.ok) throw new Error();
      const data: Report = await response.json();
      if (request.signal.aborted) return;
      if (!Array.isArray(data.visits) || !Number.isFinite(data.total)) throw new Error();
      setReport(data);
    } catch {
      if (!request.signal.aborted) setMessage("Could not load visits. Check the API and allowed frontend origin.");
    } finally {
      if (!request.signal.aborted) setBusy(false);
    }
  }

  return (
    <main className={styles.page}>
      <div className={styles.wrap}>
        <div className={styles.top}>
          <span>JM / PORTFOLIO</span>
          {signedIn ? <button onClick={lock}><LockKeyhole size={15} /> Lock</button> :
            <Link href="/">Portfolio <ArrowUpRight size={16} /></Link>}
        </div>
        <div className={report ? styles.heading : styles.login}>
          <div className="kicker">PRIVATE / ANALYTICS</div>
          <h1>Visit history<em>.</em></h1>
          {!signedIn && <EmailLogin onLogin={login} />}
          {signedIn && !report && <button disabled={busy} onClick={load}>{busy ? "Loading visits..." : "Retry"}</button>}
          {message && <p role="alert">{message}</p>}
        </div>
        {report && <History report={report} busy={busy} refresh={load} />}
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
  const days = Array.from({ length: 7 }, (_, i) => day.format(now - (6 - i) * 86400000));
  const visits = report.visits.filter(v =>
    (!device || v.device === device) && (!browser || v.browser === browser) &&
    (period === "all" || days.slice(-Number(period)).includes(day.format(new Date(v.at))))
  );
  const counts = days.map(d => visits.filter(v => day.format(new Date(v.at)) === d).length);
  const peak = Math.max(1, ...counts);
  const devices = Array.from(new Set(report.visits.map(v => v.device))).sort();
  const browsers = Array.from(new Set(report.visits.map(v => v.browser))).sort();

  return <>
    <div className={styles.toolbar}>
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
    <div className={styles.panels}>
      <div>
        <small>Lifetime page loads</small><strong>{report.total.toLocaleString()}</strong>
        <small>Matching records</small><strong>{visits.length}</strong>
      </div>
      <div>
        <small>Page loads · Last 7 days</small>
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
    <p>Latest {report.visits.length} of up to 500 records · Manila time · Matching labels usually indicate the same tab. Reloads and bots count.</p>
    <div className={styles.scroll}>
      <table>
        <thead><tr><th>Page loaded</th><th>Tab label</th><th>Browser</th><th>Device</th></tr></thead>
        <tbody>
          {visits.map((v, i) => <tr key={i}>
            <td>{timestamp.format(new Date(v.at))}</td><td><code>{v.session || "Ungrouped"}</code></td>
            <td>{v.browser}</td><td>{v.device}</td>
          </tr>)}
          {!visits.length && <tr><td colSpan={4}>No visits match these filters.</td></tr>}
        </tbody>
      </table>
    </div>
  </>;
}
