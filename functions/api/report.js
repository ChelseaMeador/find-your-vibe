import { json, clean } from "../_lib/util.js";
export async function onRequestPost({ env, request }) {
  let b; try { b = await request.json(); } catch { return json({ error: "Bad request." }, 400); }
  if (!b.id) return json({ error: "Missing listing." }, 400);
  await env.DB.prepare("INSERT INTO reports (listing_user_id, reason, created_at) VALUES (?, ?, ?)")
    .bind(String(b.id).slice(0, 40), clean(b.reason, 200), Date.now()).run();
  return json({ ok: true });
}
