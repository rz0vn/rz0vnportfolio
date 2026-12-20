import { getSql } from "../lib/db.js";
import { readSession, requireSameOrigin, sendJson } from "../lib/http.js";

export default async function handler(req, res) {
  try {
    const sql = getSql();
    await sql`
      ALTER TABLE portfolio_vouches
        ADD COLUMN IF NOT EXISTS terms_version TEXT,
        ADD COLUMN IF NOT EXISTS privacy_version TEXT,
        ADD COLUMN IF NOT EXISTS accepted_at TIMESTAMPTZ,
        ADD COLUMN IF NOT EXISTS is_visible BOOLEAN NOT NULL DEFAULT TRUE
    `;

    if (req.method === "GET") {
      const vouches = await sql`
        SELECT username, avatar_url AS "avatarUrl", message,
               created_at AS "createdAt"
        FROM portfolio_vouches
        WHERE is_visible = TRUE
        ORDER BY created_at DESC
        LIMIT 50
      `;
      return sendJson(res, 200, { vouches });
    }

    if (req.method === "POST") {
      if (!requireSameOrigin(req)) {
        return sendJson(res, 403, { error: "Request origin was not allowed." });
      }

      const user = readSession(req);
      if (!user) {
        return sendJson(res, 401, { error: "Sign in with Discord before posting a vouch." });
      }

      if (req.body?.accepted !== true) {
        return sendJson(res, 400, { error: "Please accept the Terms of Service and acknowledge the Privacy Policy before posting." });
      }

      const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
      if (message.length < 5 || message.length > 500) {
        return sendJson(res, 400, { error: "Your vouch must be between 5 and 500 characters." });
      }

      // Idempotent upgrade for existing databases. Consent evidence stays private
      // on the vouch row and is never selected by the public GET endpoint.
      await sql`
        ALTER TABLE portfolio_vouches
          ADD COLUMN IF NOT EXISTS terms_version TEXT,
          ADD COLUMN IF NOT EXISTS privacy_version TEXT,
          ADD COLUMN IF NOT EXISTS accepted_at TIMESTAMPTZ,
          ADD COLUMN IF NOT EXISTS is_visible BOOLEAN NOT NULL DEFAULT TRUE
      `;

      const inserted = await sql`
        INSERT INTO portfolio_vouches
          (discord_id, username, avatar_url, message, terms_version, privacy_version, accepted_at)
        VALUES
          (${user.id}, ${user.username}, ${user.avatarUrl}, ${message},
           ${"2026-12-19-v1"}, ${"2026-12-19-v1"}, NOW())
        ON CONFLICT (discord_id) DO NOTHING
        RETURNING username, avatar_url AS "avatarUrl", message,
                  created_at AS "createdAt"
      `;

      if (!inserted.length) {
        return sendJson(res, 409, { error: "This Discord account has already posted a vouch." });
      }
      return sendJson(res, 201, { vouch: inserted[0] });
    }

    res.setHeader("Allow", "GET, POST");
    return sendJson(res, 405, { error: "Method not allowed." });
  } catch (error) {
    console.error("Vouch API error:", error.message);
    return sendJson(res, 503, {
      error: "The vouch database is unavailable or not configured yet."
    });
  }
}
