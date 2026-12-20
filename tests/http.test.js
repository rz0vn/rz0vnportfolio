import test from "node:test";
import assert from "node:assert/strict";
import {
  constantTimeEqual,
  createSessionToken,
  readSession,
  requireSameOrigin
} from "../lib/http.js";

const originalSecret = process.env.SESSION_SECRET;
const originalOrigin = process.env.APP_ORIGIN;
process.env.SESSION_SECRET = "test-only-session-secret-with-more-than-32-characters";
process.env.APP_ORIGIN = "https://portfolio.example";

function requestWithCookie(token) {
  return { headers: { cookie: `rz0vn_session=${encodeURIComponent(token)}` } };
}

test("session token round-trips a valid Discord identity", () => {
  const user = {
    id: "12345678901234567",
    username: "test-user",
    globalName: "Test User",
    avatarUrl: "https://cdn.discordapp.com/avatars/12345678901234567/hash.png"
  };
  const token = createSessionToken(user);
  assert.deepEqual(readSession(requestWithCookie(token)), user);
});

test("session rejects a modified signature", () => {
  const token = createSessionToken({
    id: "12345678901234567",
    username: "test-user",
    avatarUrl: "https://cdn.discordapp.com/embed/avatars/0.png"
  });
  const [payload, signature] = token.split(".");
  const changed = signature[0] === "a" ? "b" + signature.slice(1) : "a" + signature.slice(1);
  assert.equal(readSession(requestWithCookie(`${payload}.${changed}`)), null);
});

test("session rejects oversized tokens", () => {
  assert.equal(readSession(requestWithCookie("x".repeat(4097))), null);
});

test("constant-time comparison accepts equal non-empty values only", () => {
  assert.equal(constantTimeEqual("same-value", "same-value"), true);
  assert.equal(constantTimeEqual("same-value", "different"), false);
  assert.equal(constantTimeEqual("", ""), false);
});

test("same-origin guard accepts the configured origin and rejects foreign or missing origins", () => {
  assert.equal(requireSameOrigin({ headers: { origin: "https://portfolio.example" } }), true);
  assert.equal(requireSameOrigin({ headers: { origin: "https://portfolio.example.attacker.test" } }), false);
  assert.equal(requireSameOrigin({ headers: {} }), false);
});

test("same-origin guard rejects a different port", () => {
  assert.equal(requireSameOrigin({ headers: { origin: "https://portfolio.example:444" } }), false);
});

test("test environment is restored after the suite", () => {
  if (originalSecret === undefined) delete process.env.SESSION_SECRET;
  else process.env.SESSION_SECRET = originalSecret;
  if (originalOrigin === undefined) delete process.env.APP_ORIGIN;
  else process.env.APP_ORIGIN = originalOrigin;
});
