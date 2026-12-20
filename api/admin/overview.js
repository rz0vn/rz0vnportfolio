import { getSql } from "../../lib/db.js";
import { requireAdmin } from "../../lib/admin.js";
import { sendJson } from "../../lib/http.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return sendJson(res, 405, { error: "Method not allowed." });
  }

  const admin = requireAdmin(req, res);
  if (!admin) return;

  try {
    const sql = getSql();
    await sql`
      ALTER TABLE portfolio_vouches
        ADD COLUMN IF NOT EXISTS is_visible BOOLEAN NOT NULL DEFAULT TRUE
    `;

    const [counts] = await sql`
      SELECT COUNT(*)::int AS total,
             COUNT(*) FILTER (WHERE is_visible = TRUE)::int AS visible,
             COUNT(*) FILTER (WHERE is_visible = FALSE)::int AS hidden
      FROM portfolio_vouches
    `;

    return sendJson(res, 200, {
      admin: { username: admin.globalName || admin.username, avatarUrl: admin.avatarUrl },
      stats: {
        totalVouches: counts?.total ?? 0,
        visibleVouches: counts?.visible ?? 0,
        hiddenVouches: counts?.hidden ?? 0
      }
    });
  } catch (error) {
    console.error("Admin overview API error:", error.message);
    return sendJson(res, 503, { error: "The dashboard database is unavailable or not configured yet." });
  }
}
