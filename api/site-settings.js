import { getSql } from "../lib/db.js";
import { ensureSiteSettings, readSiteSettings } from "../lib/site-settings.js";
import { sendJson } from "../lib/http.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return sendJson(res, 405, { error: "Method not allowed." });
  }
  try {
    const sql = getSql();
    await ensureSiteSettings(sql);
    const settings = await readSiteSettings(sql);
    res.setHeader("Cache-Control", "s-maxage=30, stale-while-revalidate=120");
    return sendJson(res, 200, { settings });
  } catch (error) {
    console.error("Public site settings API error:", error.message);
    return sendJson(res, 503, { error: "Site settings are temporarily unavailable." });
  }
}
