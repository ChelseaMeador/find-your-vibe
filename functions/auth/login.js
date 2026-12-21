import { randomString, sha256, cookie } from "../_lib/util.js";

// Sends the streamer to Kick to sign in (OAuth 2.1 + PKCE).
export async function onRequestGet({ env, request }) {
  const state = randomString(16);
  const verifier = randomString(48);
  const challenge = await sha256(verifier);
  const redirect = new URL("/auth/callback", request.url).toString();
  const url = new URL("https://id.kick.com/oauth/authorize");
  url.search = new URLSearchParams({
    response_type: "code",
    client_id: env.KICK_CLIENT_ID,
    redirect_uri: redirect,
    scope: "user:read",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  }).toString();
  const h = new Headers({ Location: url.toString() });
  h.append("Set-Cookie", cookie("fyv_oauth", state + "." + verifier, 600));
  return new Response(null, { status: 302, headers: h });
}
