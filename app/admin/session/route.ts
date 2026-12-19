import { NextRequest, NextResponse } from "next/server";
import { api } from "../../api-origin";

const cookie = "portfolio_admin";
const options = {
  httpOnly: true, secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const, path: "/admin/session",
};
const headers = { "Cache-Control": "private, no-store" };

function empty(status: number, clear = false) {
  const result = new NextResponse(null, { status, headers });
  if (clear) result.cookies.set(cookie, "", { ...options, maxAge: 0 });
  return result;
}

function upstream(path: string, init: RequestInit) {
  if (!api || !/^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$)/.test(api)) {
    throw new Error("Invalid portfolio API origin");
  }
  return fetch(api + "/api/" + path, { ...init, cache: "no-store", redirect: "error" });
}

export async function GET(request: NextRequest) {
  const token = request.cookies.get(cookie)?.value;
  if (!token) return empty(401);
  try {
    const params = request.nextUrl.searchParams;
    const before = params.get("before");
    if (before && !/^[a-f0-9]{24}$/.test(before)) return empty(400);
    const path = params.get("view") === "inbox"
      ? "contact" + (before ? "?before=" + before : "")
      : params.get("view") === "portfolio" ? "portfolio/editor" : "visits";
    const response = await upstream(path, { headers: { Authorization: "Bearer " + token } });
    if (!response.ok) return empty(response.status);
    const report = await response.json();
    const { exp } = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString());
    return NextResponse.json({ ...report, expiresAt: exp * 1000 }, { headers });
  } catch {
    return empty(502);
  }
}

export async function PUT(request: NextRequest) {
  if (request.headers.get("origin") !== request.nextUrl.origin ||
      request.headers.get("content-type") !== "application/json") return empty(403);
  const token = request.cookies.get(cookie)?.value;
  if (!token) return empty(401);
  try {
    const response = await upstream("portfolio", {
      method: "PUT",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: await request.text(),
    });
    return empty(response.status);
  } catch {
    return empty(502);
  }
}

export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== request.nextUrl.origin ||
      request.headers.get("content-type") !== "application/json") return empty(403);
  const view = request.nextUrl.searchParams.get("view");
  if (view === "track" || view === "contact") {
    const get = (name: string) => request.cookies.get(name)?.value;
    const allowed = get("portfolio_exclude") !== "1" && get("portfolio_analytics") === "yes";
    if (view === "track" && !allowed) return empty(204);
    const token = get(cookie);
    const body = await request.text();
    if (body.length > (view === "contact" ? 24576 : 1024)) return empty(413);
    if (view === "track" && !token && body === '{"check":true}') return empty(200);
    const visitor = get("portfolio_visitor") ?? "";
    try {
      const response = await upstream(view === "contact" ? "contact" : "visits", {
        method: "POST", body,
        headers: {
          Origin: request.nextUrl.origin, "Content-Type": "application/json",
          "User-Agent": request.headers.get("user-agent") ?? "",
          Cookie: allowed ? "portfolio_analytics=yes; portfolio_visitor=" + encodeURIComponent(visitor) : "",
          ...(token ? { Authorization: "Bearer " + token } : {}),
        },
      });
      return empty(response.status);
    } catch {
      return empty(502);
    }
  }
  const payload = await request.json().catch(() => null);
  if (!payload || typeof payload.action !== "string") return empty(400);
  const { action, email, password, purpose, code } = payload;
  if (!["login", "verify", "request-code", "register", "reset", "logout"].includes(action)) return empty(400);
  const logout = action === "logout";
  const token = request.cookies.get(cookie)?.value;
  if (logout && !token) return empty(204, true);
  try {
    const response = await upstream("admin/" + action, {
      method: "POST",
      headers: logout ? { Authorization: "Bearer " + token } : { "Content-Type": "application/json" },
      body: logout ? undefined : JSON.stringify({ email, password, purpose, code }),
    });
    if (logout) return empty(response.status === 401 ? 204 : response.status, true);
    if (!response.ok || (action !== "login" && action !== "verify")) {
      return empty(response.status, response.ok && (action === "reset" || action === "register"));
    }
    const session = await response.json();
    if (!session.token || !session.expiresAt) return empty(502);
    const result = empty(204);
    result.cookies.set(cookie, session.token, { ...options, expires: new Date(session.expiresAt) });
    return result;
  } catch {
    return empty(502, logout);
  }
}
