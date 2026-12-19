import { readSession, sendJson } from "../../lib/http.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return sendJson(res, 405, { error: "Method not allowed." });
  }
  return sendJson(res, 200, { user: readSession(req) });
}
