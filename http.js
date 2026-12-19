import crypto from "node:crypto";
export function sendJson(res, status, body) { res.setHeader("Content-Type","application/json; charset=utf-8"); res.setHeader("Cache-Control","no-store"); return res.status(status).json(body); }
export function parseCookies(req) { return Object.fromEntries((req.headers.cookie||"").split(";").map(p=>{const i=p.indexOf("=");return i<0?["",""]:[p.slice(0,i).trim(),decodeURIComponent(p.slice(i+1).trim())]}).filter(([k])=>k)); }
function cookieFlags(age) { const secure=process.env.NODE_ENV==="production"?"; Secure":""; return `Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${secure}`; }
function appendCookie(res, cookie) { const previous=res.getHeader("Set-Cookie"); const current=previous ? (Array.isArray(previous) ? previous : [previous]) : []; res.setHeader("Set-Cookie", [...current, cookie]); }
export function setCookie(res,name,value,age) { appendCookie(res,`${name}=${encodeURIComponent(value)}; ${cookieFlags(age)}`); }
export function clearCookie(res,name) { setCookie(res,name,"",0); }
function sign(value,secret) { return crypto.createHmac("sha256",secret).update(value).digest("base64url"); }
function equal(a,b) { const x=Buffer.from(a||""),y=Buffer.from(b||""); return x.length===y.length&&crypto.timingSafeEqual(x,y); }
export function createSessionToken(user) { const secret=process.env.SESSION_SECRET; if(!secret||secret.length<32) throw new Error("SESSION_SECRET must be at least 32 characters."); const p=Buffer.from(JSON.stringify({user,exp:Math.floor(Date.now()/1000)+604800})).toString("base64url"); return `${p}.${sign(p,secret)}`; }
export function readSession(req) { const token=parseCookies(req).rz0vn_session,secret=process.env.SESSION_SECRET; if(!token||!secret||secret.length<32)return null; const [p,s,extra]=token.split("."); if(!p||!s||extra||!equal(s,sign(p,secret)))return null; try {const d=JSON.parse(Buffer.from(p,"base64url").toString("utf8"));return d.user&&d.exp>=Math.floor(Date.now()/1000)?d.user:null;}catch{return null;} }
export function requireSameOrigin(req) { const origin=req.headers.origin,allowed=process.env.APP_ORIGIN; if(!origin||!allowed)return false; try{return new URL(origin).origin===new URL(allowed).origin;}catch{return false;} }
export function getRequestUrl(req) { const proto=req.headers["x-forwarded-proto"]||"https",host=req.headers["x-forwarded-host"]||req.headers.host; return new URL(req.url,`${proto}://${host}`); }
