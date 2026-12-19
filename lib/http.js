import crypto from "node:crypto";

export function sendJson(res, status, body) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  return res.status(status).json(body);
}

export function parseCookies(req) {
  return Object.fromEntries(
    (req.headers.cookie || "")
      .split(";")
      .map((part) => {
        const index = part.indexOf("=");
        if (index < 0) return ["", ""];
        try {
          return [
            part.slice(0, index).trim(),
            decodeURIComponent(part.slice(index + 1).trim())
          ];
        } catch {
          return ["", ""];
        }
      })
      .filter(([key]) => key)
  );
}

function cookieFlags(maxAge) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

function appendCookie(res, cookie) {
  const previous = res.getHeader("Set-Cookie");
  const cookies = previous
    ? (Array.isArray(previous) ? previous : [previous])
    : [];
  res.setHeader("Set-Cookie", [...cookies, cookie]);
}

export function setCookie(res, name, value, maxAge) {
  appendCookie(res, `${name}=${encodeURIComponent(value)}; ${cookieFlags(maxAge)}`);
}

export function clearCookie(res, name) {
  setCookie(res, name, "", 0);
}

function sign(value, secret) {
  return crypto.createHmac("sha256", secret).update(value).digest("base64url");
}

function safeEqual(a, b) {
  const left = Buffer.from(a || "");
  const right = Buffer.from(b || "");
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

export function createSessionToken(user) {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must be at least 32 characters.");
  }
  const payload = Buffer.from(JSON.stringify({
    user,
    exp: Math.floor(Date.now() / 1000) + 604800
  })).toString("base64url");

  return `${payload}.${sign(payload, secret)}`;
}

export function readSession(req) {
  const token = parseCookies(req).rz0vn_session;
  const secret = process.env.SESSION_SECRET;
  if (!token || !secret || secret.length < 32) return null;

  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra ||
      !safeEqual(signature, sign(payload, secret))) {
    return null;
  }

  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return data.user && data.exp >= Math.floor(Date.now() / 1000)
      ? data.user
      : null;
  } catch {
    return null;
  }
}

export function requireSameOrigin(req) {
  const origin = req.headers.origin;
  const allowed = process.env.APP_ORIGIN;
  if (!origin || !allowed) return false;

  try {
    return new URL(origin).origin === new URL(allowed).origin;
  } catch {
    return false;
  }
}

export function getRequestUrl(req) {
  const protocol = req.headers["x-forwarded-proto"] || "https";
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  return new URL(req.url, `${protocol}://${host}`);
}
