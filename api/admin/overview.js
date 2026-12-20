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

    await sql`
      CREATE TABLE IF NOT EXISTS portfolio_analytics_daily (
        event_date DATE NOT NULL,
        event_name TEXT NOT NULL,
        section_name TEXT NOT NULL DEFAULT '',
        event_count BIGINT NOT NULL DEFAULT 0,
        PRIMARY KEY (event_date, event_name, section_name)
      )
    `;
    const [analytics] = await sql`
      SELECT COALESCE(SUM(event_count), 0)::bigint AS page_views_7d,
             COALESCE(SUM(event_count) FILTER (WHERE event_date = CURRENT_DATE), 0)::bigint AS page_views_today
      FROM portfolio_analytics_daily
      WHERE event_name = 'page_view' AND event_date >= CURRENT_DATE - INTERVAL '6 days'
    `;

    const sections = await sql`
      SELECT section_name AS section, SUM(event_count)::bigint AS views
      FROM portfolio_analytics_daily
      WHERE event_name = 'section_view'
        AND event_date >= CURRENT_DATE - INTERVAL '6 days'
      GROUP BY section_name
      ORDER BY SUM(event_count) DESC, section_name ASC
    `;
    const daily = await sql`
      SELECT event_date::text AS date,
             COALESCE(SUM(event_count) FILTER (WHERE event_name = 'page_view'), 0)::bigint AS views
      FROM portfolio_analytics_daily
      WHERE event_date >= CURRENT_DATE - INTERVAL '6 days'
      GROUP BY event_date
      ORDER BY event_date ASC
    `;

    return sendJson(res, 200, {
      admin: { username: admin.globalName || admin.username, avatarUrl: admin.avatarUrl },
      stats: {
        totalVouches: counts?.total ?? 0,
        visibleVouches: counts?.visible ?? 0,
        hiddenVouches: counts?.hidden ?? 0,
        pageViews7d: Number(analytics?.page_views_7d || 0),
        pageViewsToday: Number(analytics?.page_views_today || 0)
      },
      analytics: {
        sections: sections.map(row => ({ section: row.section, views: Number(row.views) })),
        daily: daily.map(row => ({ date: row.date, views: Number(row.views) }))
      }
    });
  } catch (error) {
    console.error("Admin overview API error:", error.message);
    return sendJson(res, 503, { error: "The dashboard database is unavailable or not configured yet." });
  }
}
