import { getSql } from "../../lib/db.js";
import { requireAdmin } from "../../lib/admin.js";
import { requireSameOrigin, sendJson } from "../../lib/http.js";
import { ensureExperienceTable, EXPERIENCE_SELECT } from "../../lib/experience.js";

function cleanText(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function validImagePath(value) {
  if (!value) return true;
  return (value.startsWith("/") && !value.startsWith("//") && !value.includes("..")) ||
    /^https:\/\//i.test(value);
}

function validHttpUrl(value) {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch { return false; }
}

function slugify(value) {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
}

function validate(body) {
  const item = {
    title: cleanText(body?.title, 100),
    status: body?.status === "past" ? "past" : body?.status === "current" ? "current" : "",
    category: cleanText(body?.category, 120),
    orgUrl: cleanText(body?.orgUrl, 500),
    description: cleanText(body?.description, 2000),
    caseStudyOverview: cleanText(body?.caseStudyOverview, 2000),
    caseStudyResponsibilities: cleanText(body?.caseStudyResponsibilities, 2000),
    caseStudyOutcomes: cleanText(body?.caseStudyOutcomes, 2000),
    period: cleanText(body?.period, 120),
    role: cleanText(body?.role, 160),
    imageKey: cleanText(body?.imageKey, 80),
    imagePath: cleanText(body?.imagePath, 500),
    sortOrder: Number.isInteger(Number(body?.sortOrder)) ? Math.max(0, Math.min(999, Number(body.sortOrder))) : 0
  };
  if (!item.title || !item.status || !item.description) return { error: "Title, status, and description are required." };
  if (!validHttpUrl(item.orgUrl)) return { error: "Organization link must be a valid HTTP or HTTPS URL." };
  if (!validImagePath(item.imagePath)) return { error: "Image path must be a site-relative path or an HTTP(S) URL." };
  return { item };
}

export default async function handler(req, res) {
  const admin = requireAdmin(req, res);
  if (!admin) return;
  if (!["GET", "POST", "PUT", "DELETE"].includes(req.method)) {
    res.setHeader("Allow", "GET, POST, PUT, DELETE");
    return sendJson(res, 405, { error: "Method not allowed." });
  }
  if (req.method !== "GET" && !requireSameOrigin(req)) {
    return sendJson(res, 403, { error: "Request origin was not allowed." });
  }

  try {
    const sql = getSql();
    await ensureExperienceTable(sql);

    if (req.method === "GET") {
      const rows = await EXPERIENCE_SELECT(sql);
      rows.sort((a, b) => a.status === b.status
        ? a.sortOrder - b.sortOrder
        : a.status === "current" ? -1 : 1);
      return sendJson(res, 200, { experience: rows });
    }

    if (req.method === "POST") {
      const checked = validate(req.body);
      if (checked.error) return sendJson(res, 400, { error: checked.error });
      const item = checked.item;
      const id = slugify(cleanText(req.body?.id, 80) || item.title) || `work-${Date.now()}`;
      const inserted = await sql`
        INSERT INTO portfolio_experience
          (id, title, status, category, org_url, description, case_study_overview, case_study_responsibilities, case_study_outcomes, period, role, image_key, image_path, sort_order)
        VALUES
          (${id}, ${item.title}, ${item.status}, ${item.category}, ${item.orgUrl},
           ${item.description}, ${item.caseStudyOverview}, ${item.caseStudyResponsibilities}, ${item.caseStudyOutcomes},
           ${item.period}, ${item.role}, ${item.imageKey}, ${item.imagePath}, ${item.sortOrder})
        RETURNING id
      `;
      return sendJson(res, 201, { ok: true, id: inserted[0].id });
    }

    if (req.method === "PUT") {
      const id = cleanText(req.body?.id, 80);
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) return sendJson(res, 400, { error: "Invalid experience entry ID." });
      const checked = validate(req.body);
      if (checked.error) return sendJson(res, 400, { error: checked.error });
      const item = checked.item;
      const updated = await sql`
        UPDATE portfolio_experience SET
          title = ${item.title}, status = ${item.status}, category = ${item.category},
          org_url = ${item.orgUrl}, description = ${item.description},
          case_study_overview = ${item.caseStudyOverview},
          case_study_responsibilities = ${item.caseStudyResponsibilities},
          case_study_outcomes = ${item.caseStudyOutcomes},
          period = ${item.period}, role = ${item.role}, image_key = ${item.imageKey},
          image_path = ${item.imagePath}, sort_order = ${item.sortOrder}, updated_at = NOW()
        WHERE id = ${id}
        RETURNING id
      `;
      if (!updated.length) return sendJson(res, 404, { error: "Experience entry not found." });
      return sendJson(res, 200, { ok: true, id });
    }

    if (req.method === "DELETE") {
      const id = cleanText(req.body?.id, 80);
      const deleted = await sql`DELETE FROM portfolio_experience WHERE id = ${id} RETURNING id`;
      if (!deleted.length) return sendJson(res, 404, { error: "Experience entry not found." });
      return sendJson(res, 200, { ok: true });
    }

    res.setHeader("Allow", "GET, POST, PUT, DELETE");
    return sendJson(res, 405, { error: "Method not allowed." });
  } catch (error) {
    console.error("Admin experience API error:", error.message);
    if (error.code === "23505") return sendJson(res, 409, { error: "An entry with this ID already exists. Choose a different ID." });
    return sendJson(res, 503, { error: "Experience management is temporarily unavailable." });
  }
}
