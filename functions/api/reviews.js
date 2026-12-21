import { json, currentUser, isAdmin, clean } from "../_lib/util.js";

// Read reviews for one streamer: /api/reviews?id=STREAMER_ID
export async function onRequestGet({ env, request }) {
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return json({ error: "Missing streamer." }, 400);
  const { results } = await env.DB.prepare(
    "SELECT reviewer_id, reviewer_handle, rating, body, created_at FROM reviews WHERE streamer_id = ? ORDER BY created_at DESC LIMIT 200").bind(id).all();
  return json({ reviews: results.map(r => ({ reviewerId: r.reviewer_id, reviewer: r.reviewer_handle, rating: r.rating, body: r.body, createdAt: r.created_at })) });
}

// Add or update YOUR review of a streamer (one per person per streamer).
export async function onRequestPut({ env, request }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: "Sign in with Kick to leave a review." }, 401);
  let b; try { b = await request.json(); } catch { return json({ error: "Bad request." }, 400); }
  const id = String(b.id || "");
  const rating = Math.round(Number(b.rating));
  if (!id) return json({ error: "Missing streamer." }, 400);
  if (id === user.user_id) return json({ error: "You can't review your own stream." }, 400);
  if (!(rating >= 1 && rating <= 5)) return json({ error: "Pick 1 to 5 stars." }, 400);
  const exists = await env.DB.prepare("SELECT 1 FROM listings WHERE user_id = ?").bind(id).first();
  if (!exists) return json({ error: "That streamer isn't listed." }, 404);
  await env.DB.prepare(`INSERT INTO reviews (streamer_id, reviewer_id, reviewer_handle, rating, body, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)
    ON CONFLICT(streamer_id, reviewer_id) DO UPDATE SET reviewer_handle=?3, rating=?4, body=?5, created_at=?6`)
    .bind(id, user.user_id, user.handle, rating, clean(b.body, 280), Date.now()).run();
  return json({ ok: true });
}

// Delete your own review. The admin can delete any review with &reviewer=ID.
export async function onRequestDelete({ env, request }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: "Sign in with Kick first." }, 401);
  const u = new URL(request.url);
  const id = u.searchParams.get("id");
  const reviewer = u.searchParams.get("reviewer") || user.user_id;
  if (reviewer !== user.user_id && !isAdmin(env, user)) return json({ error: "You can only delete your own review." }, 403);
  await env.DB.prepare("DELETE FROM reviews WHERE streamer_id = ? AND reviewer_id = ?").bind(id, reviewer).run();
  return json({ ok: true });
}
