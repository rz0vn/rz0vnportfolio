import { readSession, sendJson } from "./http.js";

export function requireAdmin(req, res) {
  const user = readSession(req);
  if (!user) {
    sendJson(res, 401, { error: "Sign in with Discord to access the owner dashboard." });
    return null;
  }

  const ownerId = process.env.OWNER_DISCORD_ID;
  if (!ownerId) {
    sendJson(res, 503, { error: "The owner dashboard is not configured yet. Add OWNER_DISCORD_ID in Vercel." });
    return null;
  }

  if (String(user.id) !== String(ownerId)) {
    sendJson(res, 403, { error: "This Discord account is not authorized to access the owner dashboard." });
    return null;
  }

  return user;
}
