import { getSql } from "../lib/db.js";
import { ensureExperienceTable, EXPERIENCE_SELECT } from "../lib/experience.js";
import { sendJson } from "../lib/http.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return sendJson(res, 405, { error: "Method not allowed." });
  }

  try {
    const sql = getSql();
    await ensureExperienceTable(sql);
    const rows = await EXPERIENCE_SELECT(sql);
    rows.sort((a, b) => a.status === b.status
      ? a.sortOrder - b.sortOrder
      : a.status === "current" ? -1 : 1);
    res.setHeader("Cache-Control", "s-maxage=60, stale-while-revalidate=300");
    return sendJson(res, 200, { experience: rows });
  } catch (error) {
    console.error("Public experience API error:", error.message);
    return sendJson(res, 503, { error: "Experience data is temporarily unavailable." });
  }
}
