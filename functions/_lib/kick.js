// Server-to-server Kick access (app token), used to check who is live.
let cached = null; // { token, expiresAt }

export async function appToken(env) {
  if (cached && cached.expiresAt > Date.now() + 60000) return cached.token;
  const res = await fetch("https://id.kick.com/oauth/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: env.KICK_CLIENT_ID, client_secret: env.KICK_CLIENT_SECRET }),
  });
  if (!res.ok) throw new Error("token " + res.status);
  const d = await res.json();
  cached = { token: d.access_token, expiresAt: Date.now() + (d.expires_in || 3600) * 1000 };
  return cached.token;
}

// Returns { [broadcaster_user_id]: { viewers, title, category, startedAt } } for those who are live.
export async function liveNow(env, ids) {
  const out = {};
  if (!ids.length) return out;
  const token = await appToken(env);
  for (let i = 0; i < ids.length; i += 50) {
    const qs = new URLSearchParams();
    ids.slice(i, i + 50).forEach(id => qs.append("broadcaster_user_id", id));
    qs.append("limit", "100");
    const res = await fetch("https://api.kick.com/public/v1/livestreams?" + qs, { headers: { Authorization: "Bearer " + token, Accept: "application/json" } });
    if (!res.ok) throw new Error("livestreams " + res.status);
    const { data } = await res.json();
    for (const s of data || []) {
      out[String(s.broadcaster_user_id)] = {
        viewers: Number(s.viewer_count) || 0,
        title: String(s.stream_title || "").slice(0, 140),
        category: String(s.category?.name || "").slice(0, 60),
        startedAt: s.started_at || null,
      };
    }
  }
  return out;
}
