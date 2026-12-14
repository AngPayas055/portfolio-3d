import { useCallback, useEffect, useRef, useState } from "react";
import { Mail, RefreshCw } from "lucide-react";
import styles from "./admin.module.css";

type Message = {
  _id: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
  notification: "pending" | "sent" | "partial" | "failed";
};

const delivery = {
  pending: "Email notification pending",
  sent: "Notification accepted by SES",
  partial: "Some notifications failed",
  failed: "Email notification failed",
};

const timestamp = new Intl.DateTimeFormat("en-PH", {
  timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "short",
});

export default function Inbox({ checkAccess }: { checkAccess: () => void }) {
  const [items, setItems] = useState<Message[]>([]);
  const [next, setNext] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState(false);
  const pending = useRef<AbortController | null>(null);

  const load = useCallback(async (cursor?: string) => {
    pending.current?.abort();
    const request = new AbortController();
    pending.current = request;
    setBusy(true);
    setError(false);
    try {
      const response = await fetch("/admin/session?view=inbox" + (cursor ? "&before=" + cursor : ""), {
        cache: "no-store", signal: request.signal,
      });
      if (request.signal.aborted) return;
      if ([401, 403].includes(response.status)) {
        setItems([]);
        checkAccess();
        return;
      }
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (request.signal.aborted) return;
      setItems(previous => cursor ? [...previous, ...data.messages] : data.messages);
      setNext(data.next);
    } catch {
      if (!request.signal.aborted) setError(true);
    } finally {
      if (!request.signal.aborted) setBusy(false);
    }
  }, [checkAccess]);

  useEffect(() => {
    const timer = window.setTimeout(load, 0);
    return () => {
      window.clearTimeout(timer);
      pending.current?.abort();
    };
  }, [load]);

  return (
    <div className={styles.inbox}>
      <div className={styles.toolbar}>
        <small>Newest first · Manila time</small>
        <button disabled={busy} onClick={() => load()}><RefreshCw size={15} /> Refresh</button>
      </div>
      {items.map(item => <article key={item._id}>
        <div>
          <h3>{item.name}</h3>
          <time dateTime={item.createdAt}>{timestamp.format(new Date(item.createdAt))}</time>
        </div>
        <a href={"mailto:" + encodeURIComponent(item.email).replace("%40", "@")}>
          <Mail size={16} /> {item.email}
        </a>
        <p>{item.message}</p>
        <span data-status={item.notification}>{delivery[item.notification]}</span>
      </article>)}
      {error && <p role="alert">Could not load messages. Please try again.</p>}
      {busy && <p role="status">Loading messages…</p>}
      {!busy && !error && !items.length && <p>No contact messages yet.</p>}
      {next && <button disabled={busy} onClick={() => load(next)}>Load older messages</button>}
    </div>
  );
}
