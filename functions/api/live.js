import { json } from "../_lib/util.js";
import { liveNow } from "../_lib/kick.js";

// Who is live right now. Cached for 60 seconds so we don't hammer Kick.
export async function onRequestGet({ env, request, waitUntil }) {
  const cache = caches.default;
  const key = new Request(new URL("/api/live", request.url).toString());
  const hit = await cache.match(key);
  if (hit) return hit;
  let live = {};
  try {
    const { results } = await env.DB.prepare("SELECT user_id FROM listings").all();
    live = await liveNow(env, results.map(r => r.user_id));
  } catch (e) {
    return json({ live: {}, error: "Couldn't check who's live right now." }, 200, { "cache-control": "no-store" });
  }
  const res = json({ live, checkedAt: Date.now() }, 200, { "cache-control": "public, max-age=60" });
  waitUntil(cache.put(key, res.clone()));
  return res;
}
