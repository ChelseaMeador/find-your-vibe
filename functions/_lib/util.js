export const VIBES = ["Chill","Lurk-friendly","Low-talk","Chatty","Funny","Cozy","Competitive","Newbie-friendly","Late night","Music","Sober","LGBTQ+ friendly","Family-friendly","18+"];
export const SIZES = ["Just starting (0–5 viewers)","Growing (5–20 viewers)","Rising (20–60 viewers)"];

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", ...headers } });
}
export function getCookie(req, name) {
  const m = (req.headers.get("cookie") || "").match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
  return m ? decodeURIComponent(m[1]) : null;
}
export function cookie(name, value, maxAge) {
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}
export function randomString(bytes = 32) {
  const a = new Uint8Array(bytes); crypto.getRandomValues(a);
  return b64url(a);
}
export function b64url(buf) {
  let s = ""; for (const b of new Uint8Array(buf)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export async function sha256(str) {
  return b64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str)));
}
export async function currentUser(env, request) {
  const sid = getCookie(request, "fyv_session");
  if (!sid) return null;
  const row = await env.DB.prepare("SELECT * FROM sessions WHERE id = ? AND expires_at > ?").bind(sid, Date.now()).first();
  return row || null;
}
export function isAdmin(env, user) {
  return !!user && !!env.ADMIN_HANDLE && user.handle.toLowerCase() === env.ADMIN_HANDLE.toLowerCase();
}
export function clean(s, max) { return String(s ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max); }
