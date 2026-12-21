import { json, currentUser, isAdmin, clean, VIBES, SIZES } from "../_lib/util.js";

const out = r => ({ id: r.user_id, handle: r.handle, avatar: r.avatar, size: r.size,
  vibes: JSON.parse(r.vibes), games: JSON.parse(r.games), schedule: r.schedule, about: r.about, updatedAt: r.updated_at,
  rating: r.avg_rating ? Math.round(r.avg_rating * 10) / 10 : null, reviews: r.review_count || 0 });

// Everyone can browse.
export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare(`SELECT l.*, AVG(r.rating) AS avg_rating, COUNT(r.rating) AS review_count
    FROM listings l LEFT JOIN reviews r ON r.streamer_id = l.user_id GROUP BY l.user_id ORDER BY l.updated_at DESC LIMIT 1000`).all();
  return json({ listings: results.map(out) });
}

// Signed-in streamers add or update THEIR OWN listing. The Kick name comes from Kick.
export async function onRequestPut({ env, request }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: "Sign in with Kick first." }, 401);
  let b; try { b = await request.json(); } catch { return json({ error: "Bad request." }, 400); }
  const vibes = [...new Set((b.vibes || []).filter(v => VIBES.includes(v)))].slice(0, 5);
  if (!vibes.length) return json({ error: "Pick at least one vibe." }, 400);
  const size = SIZES.includes(b.size) ? b.size : SIZES[0];
  const games = (Array.isArray(b.games) ? b.games : []).map(g => clean(g, 30)).filter(Boolean).slice(0, 6);
  await env.DB.prepare(`INSERT INTO listings (user_id, handle, avatar, size, vibes, games, schedule, about, updated_at)
    VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)
    ON CONFLICT(user_id) DO UPDATE SET handle=?2, avatar=?3, size=?4, vibes=?5, games=?6, schedule=?7, about=?8, updated_at=?9`)
    .bind(user.user_id, user.handle, user.avatar, size, JSON.stringify(vibes), JSON.stringify(games),
      clean(b.schedule, 80), clean(b.about, 160), Date.now()).run();
  return json({ ok: true });
}

// Remove your own listing. The site owner (ADMIN_HANDLE) can remove any listing.
export async function onRequestDelete({ env, request }) {
  const user = await currentUser(env, request);
  if (!user) return json({ error: "Sign in with Kick first." }, 401);
  const id = new URL(request.url).searchParams.get("id") || user.user_id;
  if (id !== user.user_id && !isAdmin(env, user)) return json({ error: "You can only remove your own listing." }, 403);
  await env.DB.prepare("DELETE FROM listings WHERE user_id = ?").bind(id).run();
  await env.DB.prepare("DELETE FROM reviews WHERE streamer_id = ?").bind(id).run();
  return json({ ok: true });
}
