import { json, currentUser, isAdmin } from "../_lib/util.js";
export async function onRequestGet({ env, request }) {
  const user = await currentUser(env, request);
  if (!user) return json({ user: null });
  return json({ user: { id: user.user_id, handle: user.handle, avatar: user.avatar, admin: isAdmin(env, user) } });
}
