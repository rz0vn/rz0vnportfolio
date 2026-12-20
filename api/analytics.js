import { getSql } from "../lib/db.js";
import { requireSameOrigin, sendJson } from "../lib/http.js";

const ALLOWED_EVENTS = new Set(["page_view", "section_view"]);
const ALLOWED_SECTIONS = new Set(["about", "expertise", "work", "music", "vouches", "contact"]);

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return sendJson(res, 405, { error: "Method not allowed." });
  }

  if (!requireSameOrigin(req)) {
    return sendJson(res, 403, { error: "Request origin was not allowed." });
  }

  const event = req.body?.event;
  const section = req.body?.section || "";
  if (!ALLOWED_EVENTS.has(event) || (event === "section_view" && !ALLOWED_SECTIONS.has(section))) {
    return sendJson(res, 400, { error: "Unsupported analytics event." });
  }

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
    await sql`
      INSERT INTO portfolio_analytics_daily (event_date, event_name, section_name, event_count)
      VALUES (CURRENT_DATE, ${event}, ${event === "section_view" ? section : ""}, 1)
      ON CONFLICT (event_date, event_name, section_name)
      DO UPDATE SET event_count = portfolio_analytics_daily.event_count + 1
    `;
    return sendJson(res, 200, { ok: true });
  } catch (error) {
    console.error("Analytics event error:", error.message);
    return sendJson(res, 503, { error: "Analytics are temporarily unavailable." });
  }
}
