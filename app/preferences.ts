export function preference(name: string) {
  return document.cookie.split(/;\s*/).find(c => c.startsWith(name + "="))?.slice(name.length + 1);
}

export function setPreference(name: string, value: string) {
  document.cookie = name + "=" + value + "; Path=/; SameSite=Lax; Max-Age=" +
    (value ? 31536000 : 0) + (location.protocol === "https:" ? "; Secure" : "");
}

export function notifyPreferences(event = "changed") {
  if (typeof BroadcastChannel === "undefined") return;
  const channel = new BroadcastChannel("portfolio-preferences");
  channel.postMessage(event);
  channel.close();
}
