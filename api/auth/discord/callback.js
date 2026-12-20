import {
  clearCookie,
  createSessionToken,
  getRequestUrl,
  parseCookies,
  setCookie,
  constantTimeEqual
} from "../../../lib/http.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).send("Method not allowed");
  }

  const {
    APP_ORIGIN,
    DISCORD_CLIENT_ID,
    DISCORD_CLIENT_SECRET,
    DISCORD_REDIRECT_URI,
    SESSION_SECRET
  } = process.env;

  if (!APP_ORIGIN || !DISCORD_CLIENT_ID || !DISCORD_CLIENT_SECRET ||
      !DISCORD_REDIRECT_URI || !SESSION_SECRET) {
    return res.status(500).send("Discord OAuth is not fully configured.");
  }

  const url = getRequestUrl(req);
  const cookies = parseCookies(req);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const savedState = cookies.rz0vn_oauth_state;
  const nextPath = cookies.rz0vn_oauth_next === "/admin" ? "/admin" : "/#vouches";
  clearCookie(res, "rz0vn_oauth_state");
  clearCookie(res, "rz0vn_oauth_next");

  const failUrl = new URL("/?vouchAuth=failed#vouches", APP_ORIGIN).toString();
  if (url.searchParams.get("error") || !code || !state || !savedState || !constantTimeEqual(state, savedState)) {
    return res.redirect(302, failUrl);
  }

  try {
    const tokenResponse = await fetch("https://discord.com/api/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: DISCORD_CLIENT_ID,
        client_secret: DISCORD_CLIENT_SECRET,
        grant_type: "authorization_code",
        code,
        redirect_uri: DISCORD_REDIRECT_URI
      })
    });

    const token = await tokenResponse.json();
    if (!tokenResponse.ok || !token.access_token) {
      throw new Error("Discord token exchange failed");
    }

    const userResponse = await fetch("https://discord.com/api/users/@me", {
      headers: { Authorization: `Bearer ${token.access_token}` }
    });
    const discord = await userResponse.json();
    if (!userResponse.ok || !discord.id || !discord.username) {
      throw new Error("Discord identity lookup failed");
    }

    const fallbackAvatar = Number(BigInt(discord.id) % 6n);
    const avatarUrl = discord.avatar
      ? `https://cdn.discordapp.com/avatars/${discord.id}/${discord.avatar}.png?size=96`
      : `https://cdn.discordapp.com/embed/avatars/${fallbackAvatar}.png`;

    const user = {
      id: String(discord.id),
      username: String(discord.username).slice(0, 80),
      globalName: String(discord.global_name || discord.username).slice(0, 80),
      avatarUrl
    };

    setCookie(res, "rz0vn_session", createSessionToken(user), 604800);
    return res.redirect(302, new URL(nextPath, APP_ORIGIN).toString());
  } catch (error) {
    console.error("Discord OAuth callback failed:", error.message);
    return res.redirect(302, failUrl);
  }
}
