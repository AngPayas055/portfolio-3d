"use client";

import { useState, type FormEvent } from "react";
import { ArrowUpRight, CheckCircle2 } from "lucide-react";
import LinkVisits from "./LinkVisits";
import { sendContact } from "./sendContact";

export default function ContactForm() {
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setSending(true);
    setError("");
    const problem = await sendContact(fields);
    setError(problem);
    setSent(!problem);
    setSending(false);
  }

  return (
    <div className="contact-box">
      {sent ? <div role="status">
        <CheckCircle2 size={34} />
        <h3>Message received.</h3>
        <p>Thanks for getting in touch!</p>
        <button data-visit="New message" type="button" onClick={() => setSent(false)}>Send another message</button>
      </div> : <form onSubmit={submit} method="post">
        <h3>Send a message<em>.</em></h3>
        <label>Your name
          <input name="name" autoComplete="name" maxLength={80} required pattern=".*\S.*" />
        </label>
        <label>Email address
          <input name="email" type="email" autoComplete="email" required maxLength={254} />
        </label>
        <label>Message
          <textarea name="message" rows={5} maxLength={3000} required placeholder="What would you like to talk about?" />
        </label>
        <input hidden name="website" autoComplete="off" tabIndex={-1} aria-hidden="true" />
        <LinkVisits disabled={sending} />
        <p>Your message and contact details go to my private inbox so I can reply.</p>
        {error && <p role="alert">{error}</p>}
        <button data-visit="Send message" disabled={sending}>{sending ? "Sending…" : "Send message"} <ArrowUpRight size={19} /></button>
      </form>}
    </div>
  );
}
