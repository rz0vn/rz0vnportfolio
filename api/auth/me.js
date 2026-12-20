import { readSession, sendJson } from "../../lib/http.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return sendJson(res, 405, { error: "Method not allowed." });
  }
  const user = readSession(req);
  const ownerId = process.env.OWNER_DISCORD_ID;
  const isOwner = Boolean(user && ownerId && String(user.id) === String(ownerId));
  return sendJson(res, 200, { user, isOwner });
}
