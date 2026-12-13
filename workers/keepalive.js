/**
 * Static-asset worker plus a daily ping so the Supabase project does not
 * pause after a week with no traffic.
 *
 * Set SUPABASE_URL and SUPABASE_KEY on the Worker (publishable key only).
 * The fetch handler hands every request to the asset bundle, including the
 * SPA fallback configured in wrangler.jsonc.
 */
export default {
  /**
   * @param {Request} request
   * @param {{ ASSETS: { fetch: (request: Request) => Promise<Response> }, SUPABASE_URL?: string, SUPABASE_KEY?: string }} env
   */
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },

  /** @param {unknown} _event @param {{ SUPABASE_URL?: string, SUPABASE_KEY?: string }} env */
  async scheduled(_event, env) {
    const url = env.SUPABASE_URL;
    const key = env.SUPABASE_KEY;
    if (!url || !key) return;
    await fetch(`${url}/rest/v1/livestrap_guest_limit?select=key&limit=1`, {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
    });
  },
};
