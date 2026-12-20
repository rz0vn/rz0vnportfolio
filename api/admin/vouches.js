import { getSql } from "../../lib/db.js";
import { requireAdmin } from "../../lib/admin.js";
import { requireSameOrigin, sendJson } from "../../lib/http.js";

export default async function handler(req, res) {
  const admin = requireAdmin(req, res);
  if (!admin) return;

  try {
    const sql = getSql();
    await sql`
      ALTER TABLE portfolio_vouches
        ADD COLUMN IF NOT EXISTS is_visible BOOLEAN NOT NULL DEFAULT TRUE
    `;

    if (req.method === "GET") {
      const vouches = await sql`
        SELECT discord_id AS "discordId", username,
               avatar_url AS "avatarUrl", message,
               created_at AS "createdAt", is_visible AS "isVisible"
        FROM portfolio_vouches
        ORDER BY created_at DESC
        LIMIT 200
      `;
      return sendJson(res, 200, { vouches });
    }

    if (req.method !== "POST") {
      res.setHeader("Allow", "GET, POST");
      return sendJson(res, 405, { error: "Method not allowed." });
    }

    if (!requireSameOrigin(req)) {
      return sendJson(res, 403, { error: "Request origin was not allowed." });
    }

    const id = typeof req.body?.discordId === "string" ? req.body.discordId : "";
    const action = req.body?.action;
    if (!/^\d{17,20}$/.test(id)) {
      return sendJson(res, 400, { error: "A valid vouch identifier is required." });
    }

    if (action === "hide" || action === "restore") {
      const isVisible = action === "restore";
      const updated = await sql`
        UPDATE portfolio_vouches
        SET is_visible = ${isVisible}
        WHERE discord_id = ${id}
        RETURNING discord_id
      `;
      if (!updated.length) return sendJson(res, 404, { error: "That vouch could not be found." });
      return sendJson(res, 200, { ok: true, action });
    }

    if (action === "delete") {
      const deleted = await sql`
        DELETE FROM portfolio_vouches
        WHERE discord_id = ${id}
        RETURNING discord_id
      `;
      if (!deleted.length) return sendJson(res, 404, { error: "That vouch could not be found." });
      return sendJson(res, 200, { ok: true, action });
    }

    return sendJson(res, 400, { error: "Unsupported moderation action." });
  } catch (error) {
    console.error("Admin vouches API error:", error.message);
    return sendJson(res, 503, { error: "The vouch database is unavailable or not configured yet." });
  }
}
