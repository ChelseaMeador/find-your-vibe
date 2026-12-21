import { getCookie, cookie } from "../_lib/util.js";
export async function onRequestPost({ env, request }) {
  const sid = getCookie(request, "fyv_session");
  if (sid) await env.DB.prepare("DELETE FROM sessions WHERE id = ?").bind(sid).run();
  return new Response(null, { status: 204, headers: { "Set-Cookie": cookie("fyv_session", "", 0) } });
}
