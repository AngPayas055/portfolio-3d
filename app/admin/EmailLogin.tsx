"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { api } from "../api-origin";

export type Session = { token: string; expiresAt: string };

export default function EmailLogin({ onLogin }: { onLogin: (session: Session) => void }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);
  const [error, setError] = useState("");


  useEffect(() => {
    if (!wait) return;
    const timer = window.setTimeout(() => setWait(wait - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [wait]);

  async function submit(code?: string) {
    if (!api || !/^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$)/.test(api)) {
      setError("Configure an HTTPS API or a local development server.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch(api + "/api/admin/" + (code ? "verify" : "request-code"), {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), code }),
        cache: "no-store", redirect: "error",
      });
      if (response.status === 429 || (!code && response.status === 202)) {
        setSent(true);
        setWait(60);
        if (response.status === 429) setError("Use your latest code or wait before requesting another.");
      } else if (response.status === 401) {
        setError("Invalid or expired code. Check the latest email or request another code.");
      } else if (response.status === 503) {
        setError("Email sign-in is not configured on the server.");
      } else if (code && response.ok) {
        const session: Session = await response.json();
        if (!session.token || !Number.isFinite(Date.parse(session.expiresAt))) throw new Error();
        onLogin(session);
      } else throw new Error();
    } catch {
      setError("Could not complete sign-in. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={event => {
      event.preventDefault();
      const input = event.currentTarget.elements.namedItem("code") as HTMLInputElement | null;
      const code = input?.value;
      if (input) input.value = "";
      void submit(code);
    }}>
      {!sent ? <>
        <label htmlFor="email">Admin email</label>
        <input type="email" id="email" autoComplete="email" required maxLength={254}
          value={email} disabled={busy} onChange={event => setEmail(event.target.value)} />
      </> : <>
        <p role="status">If {email} is the admin address, check your inbox for a six-digit code. It expires in 10 minutes.</p>
        <label htmlFor="code">One-time code</label>
        <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}"
          maxLength={6} required disabled={busy} />
      </>}
      <button disabled={busy}>{busy ? "Please wait…" : sent ? "Verify and view visits" : "Email me a code"} <ArrowUpRight size={18} /></button>
      {sent && <div>
        <button type="button" disabled={busy || wait > 0} onClick={() => submit()}>
          {wait ? "Resend in " + wait + "s" : "Resend code"}
        </button>
        <button type="button" disabled={busy} onClick={() => { setSent(false); setError(""); }}>Change email</button>
      </div>}
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
