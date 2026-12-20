import crypto from "node:crypto";
import { clearCookie, getRequestUrl, setCookie } from "../../../lib/http.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).send("Method not allowed");
  }

  const { DISCORD_CLIENT_ID, DISCORD_REDIRECT_URI } = process.env;
  if (!DISCORD_CLIENT_ID || !DISCORD_REDIRECT_URI) {
    return res.status(500).send("Discord OAuth is not configured. Check the Vercel environment variables.");
  }

  const nextPath = getRequestUrl(req).searchParams.get("next");
  if (nextPath === "/admin") setCookie(res, "rz0vn_oauth_next", "/admin", 600);
  else clearCookie(res, "rz0vn_oauth_next");

  const state = crypto.randomBytes(32).toString("hex");
  setCookie(res, "rz0vn_oauth_state", state, 600);

  const target = new URL("https://discord.com/oauth2/authorize");
  target.search = new URLSearchParams({
    client_id: DISCORD_CLIENT_ID,
    response_type: "code",
    redirect_uri: DISCORD_REDIRECT_URI,
    scope: "identify",
    state
  }).toString();

  res.setHeader("Cache-Control", "no-store");
  return res.redirect(302, target.toString());
}
