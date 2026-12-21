import { getCookie, cookie, randomString } from "../_lib/util.js";

// Kick sends the streamer back here. We swap the code for a token,
// ask Kick who they are, and start a session. We never see their password.
export async function onRequestGet({ env, request }) {
  const u = new URL(request.url);
  const code = u.searchParams.get("code");
  const state = u.searchParams.get("state");
  const saved = getCookie(request, "fyv_oauth") || "";
  const [savedState, verifier] = saved.split(".");
  if (!code || !state || state !== savedState || !verifier) return fail("Sign-in expired. Please try again.");

  const tokenRes = await fetch("https://id.kick.com/oauth/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: new URL("/auth/callback", request.url).toString(),
      client_id: env.KICK_CLIENT_ID,
      client_secret: env.KICK_CLIENT_SECRET,
      code_verifier: verifier,
    }),
  });
  if (!tokenRes.ok) return fail("Kick didn't accept the sign-in. Please try again.");
  const { access_token } = await tokenRes.json();

  const meRes = await fetch("https://api.kick.com/public/v1/users", { headers: { Authorization: "Bearer " + access_token } });
  if (!meRes.ok) return fail("Couldn't read your Kick profile.");
  const body = await meRes.json();
  const me = Array.isArray(body.data) ? body.data[0] : (body.data || body);
  const userId = String(me?.user_id ?? me?.id ?? "");
  const handle = String(me?.name ?? me?.username ?? "");
  if (!userId || !handle) return fail("Couldn't read your Kick profile.");
  const avatar = typeof me.profile_picture === "string" && me.profile_picture.startsWith("https://") ? me.profile_picture : null;

  // We only needed the token to learn who they are, so we don't store it.
  const sid = randomString(32);
  const maxAge = 60 * 60 * 24 * 30;
  await env.DB.prepare("INSERT INTO sessions (id, user_id, handle, avatar, expires_at) VALUES (?, ?, ?, ?, ?)")
    .bind(sid, userId, handle, avatar, Date.now() + maxAge * 1000).run();
  await env.DB.prepare("UPDATE listings SET handle = ?, avatar = ? WHERE user_id = ?").bind(handle, avatar, userId).run();

  const h = new Headers({ Location: "/#join" });
  h.append("Set-Cookie", cookie("fyv_session", sid, maxAge));
  h.append("Set-Cookie", cookie("fyv_oauth", "", 0));
  return new Response(null, { status: 302, headers: h });
}
function fail(msg) {
  return new Response(null, { status: 302, headers: { Location: "/?error=" + encodeURIComponent(msg) } });
}
