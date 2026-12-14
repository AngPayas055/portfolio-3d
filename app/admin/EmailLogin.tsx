"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";

type Mode = "login" | "register" | "reset" | "code";
const titles = { login: "Sign in", register: "Register", reset: "Reset password", code: "Sign in by email" };

export default function EmailLogin({ onLogin }: { onLogin: () => void }) {
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);
  const [message, setMessage] = useState("");
  const needsPassword = mode === "login" || (sent && mode !== "code");

  useEffect(() => {
    if (!wait) return;
    const timer = window.setTimeout(() => setWait(wait - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [wait]);

  function select(next: Mode) {
    setMode(next);
    setSent(false);
    setWait(0);
    setMessage("");
  }

  async function submit(fields?: FormData) {
    const request = !fields || (!sent && mode !== "login");
    const action = request ? "request-code" : mode === "code" ? "verify" : mode;
    const password = fields?.get("password");
    if (sent && needsPassword && fields && password !== fields.get("confirm")) {
      setMessage("The passwords do not match.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/admin/session", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action, email: email.trim(), password, code: fields?.get("code"),
          purpose: mode === "code" ? "login" : mode,
        }),
      });
      if (request && (response.status === 202 || response.status === 429)) {
        setSent(true);
        setWait(60);
        if (response.status === 429) setMessage("Use the latest code or wait to resend.");
      } else if (response.status === 429) {
        setMessage("Too many attempts. Use email sign-in or try again in 15 minutes.");
      } else if (response.status === 401) {
        setMessage(mode === "login" ? "Check your email and password." : "Invalid or expired code. Try the latest email.");
      } else if (response.status === 503) {
        setMessage("Sign-in is not configured on the server.");
      } else if (!response.ok) {
        setMessage("Could not complete this request. Please try again.");
      } else if (mode === "register" || mode === "reset") {
        select("login");
        setMessage(mode === "register" ? "Account created. Sign in below. Analytics require an admin role." : "Password updated. Sign in again.");
      } else onLogin();
    } catch {
      setMessage("Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form key={mode + sent} method="post" onSubmit={event => {
      event.preventDefault();
      void submit(new FormData(event.currentTarget));
    }}>
      <h3>{titles[mode]}</h3>
      {mode === "register" && <p>Anyone can register. New accounts have standard access.</p>}
      <label htmlFor="email">Email</label>
      <input type="email" id="email" name="email" autoComplete="username" required maxLength={254}
        value={email} readOnly={sent} disabled={busy} onChange={event => setEmail(event.target.value)} />
      {sent && <>
        <p role="status">If eligible, you’ll receive a six-digit code. It expires in 10 minutes.</p>
        <label htmlFor="code">Email code</label>
        <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}"
          maxLength={6} required disabled={busy} />
      </>}
      {needsPassword && <>
        <label htmlFor="password">{sent ? "New password (10–128 characters)" : "Password"}</label>
        <input id="password" name="password" type="password" required minLength={10} maxLength={128}
          autoComplete={sent ? "new-password" : "current-password"} disabled={busy} />
        {sent && <>
          <label htmlFor="confirm">Confirm password</label>
          <input id="confirm" name="confirm" type="password" autoComplete="new-password" required disabled={busy} />
        </>}
      </>}
      {message && <p role="status">{message}</p>}
      <button disabled={busy}>{busy ? "Please wait…" : !sent && mode !== "login" ? "Email me a code" : titles[mode]} <ArrowUpRight size={18} /></button>
      {mode === "login" ? <>
        <div>
          <button type="button" disabled={busy} onClick={() => select("register")}>Register</button>
          <button type="button" disabled={busy} onClick={() => select("reset")}>Forgot password?</button>
        </div>
        <div><button type="button" disabled={busy} onClick={() => select("code")}>Sign in with an email code</button></div>
        <p>You’ll stay signed in for seven days on this browser.</p>
      </> : <div>
        <button type="button" disabled={busy} onClick={() => select("login")}>Back to sign in</button>
        {sent && <button type="button" disabled={busy || wait > 0} onClick={() => submit()}>
          {wait ? "Resend in " + wait + "s" : "Resend code"}
        </button>}
      </div>}
    </form>
  );
}
