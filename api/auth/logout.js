import { clearCookie, requireSameOrigin, sendJson } from "../../lib/http.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return sendJson(res, 405, { error: "Method not allowed." });
  }
  if (!requireSameOrigin(req)) {
    return sendJson(res, 403, { error: "Request origin was not allowed." });
  }
  clearCookie(res, "rz0vn_session");
  return sendJson(res, 200, { ok: true });
}
