import { api } from "../api-origin";

// The contact API stores the message before attempting email delivery.
export async function sendContact(fields: Record<string, FormDataEntryValue>) {
  try {
    if (!api) throw new Error();
    const { linkVisits, ...contact } = fields;
    const linked = typeof linkVisits === "string" && linkVisits.length > 0;
    const result = await fetch(linked ? "/admin/session?view=contact" : api + "/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(linked ? { ...contact, linkVisits: true, session: linkVisits } : contact),
      redirect: "error",
      signal: AbortSignal.timeout(30000),
    });
    if (result.status === 429)
      return "Too many messages. Please try again later or use the email link.";
    if (result.status === 400)
      return "Check your name, email address and message, then try again.";
    if (result.ok) {
      window.dispatchEvent(new CustomEvent("portfolio-section", { detail: "Message sent" }));
      return "";
    }
  } catch {
    // A timeout can also occur after the server saved the message.
  }
  return "I couldn’t confirm your message. Please try again or use the email link.";
}
