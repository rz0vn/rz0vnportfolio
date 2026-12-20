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
      CREATE TABLE IF NOT EXISTS portfolio_analytics_daily (
        event_date DATE NOT NULL,
        event_name TEXT NOT NULL,
        section_name TEXT NOT NULL DEFAULT '',
        event_count BIGINT NOT NULL DEFAULT 0,
        PRIMARY KEY (event_date, event_name, section_name)
      )
    `;
    const [totals] = await sql`
      SELECT
        COALESCE(SUM(event_count) FILTER (WHERE event_name = 'page_view'), 0)::bigint AS page_views_7d,
        COALESCE(SUM(event_count) FILTER (WHERE event_name = 'page_view' AND event_date = CURRENT_DATE), 0)::bigint AS page_views_today
      FROM portfolio_analytics_daily
      WHERE event_date >= CURRENT_DATE - INTERVAL '6 days'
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
      pageViews7d: Number(totals?.page_views_7d || 0),
      pageViewsToday: Number(totals?.page_views_today || 0),
      sections: sections.map(row => ({ section: row.section, views: Number(row.views) })),
      daily: daily.map(row => ({ date: row.date, views: Number(row.views) }))
    });
  } catch (error) {
    console.error("Admin analytics API error:", error.message);
    return sendJson(res, 503, { error: "Analytics are not available until the database is configured." });
  }
}
