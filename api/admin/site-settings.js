import { getSql } from "../../lib/db.js";
import { requireAdmin } from "../../lib/admin.js";
import { requireSameOrigin, sendJson } from "../../lib/http.js";
import { ensureSiteSettings, readSiteSettings } from "../../lib/site-settings.js";

function clean(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function validate(body) {
  const settings = {
    availability: ["available", "limited", "unavailable"].includes(body?.availability) ? body.availability : "",
    availabilityLabel: clean(body?.availabilityLabel, 120),
    heroDescription: clean(body?.heroDescription, 500),
    aboutLead: clean(body?.aboutLead, 300),
    announcementEnabled: body?.announcementEnabled === true,
    announcement: clean(body?.announcement, 500)
  };
  if (!settings.availability) return { error: "Choose a valid availability status." };
  if (!settings.availabilityLabel || !settings.heroDescription || !settings.aboutLead) {
    return { error: "Availability label, hero description, and About introduction are required." };
  }
  if (settings.announcementEnabled && !settings.announcement) {
    return { error: "Enter announcement text or turn announcements off." };
  }
  return { settings };
}

export default async function handler(req, res) {
  const owner = requireAdmin(req, res);
  if (!owner) return;
  if (!["GET", "PUT"].includes(req.method)) {
    res.setHeader("Allow", "GET, PUT");
    return sendJson(res, 405, { error: "Method not allowed." });
  }
  if (req.method === "PUT" && !requireSameOrigin(req)) {
    return sendJson(res, 403, { error: "Request origin was not allowed." });
  }
  try {
    const sql = getSql();
    await ensureSiteSettings(sql);
    if (req.method === "GET") return sendJson(res, 200, { settings: await readSiteSettings(sql) });
    const checked = validate(req.body);
    if (checked.error) return sendJson(res, 400, { error: checked.error });
    const s = checked.settings;
    await sql`
      UPDATE portfolio_site_settings SET
        availability = ${s.availability},
        availability_label = ${s.availabilityLabel},
        hero_description = ${s.heroDescription},
        about_lead = ${s.aboutLead},
        announcement_enabled = ${s.announcementEnabled},
        announcement = ${s.announcement},
        updated_at = NOW()
      WHERE id = 1
    `;
    return sendJson(res, 200, { ok: true, settings: s });
  } catch (error) {
    console.error("Admin site settings API error:", error.message);
    return sendJson(res, 503, { error: "Profile settings could not be saved. Check the database configuration." });
  }
}
