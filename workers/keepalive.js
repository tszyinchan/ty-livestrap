/**
 * Static-asset worker plus a daily ping so the Supabase project does not
 * pause after a week with no traffic.
 *
 * Set SUPABASE_URL and SUPABASE_KEY on the Worker (publishable key only).
 * Public files and prerendered pages are served as assets. Panel, overlay,
 * and other app routes fall back to the client-rendered shell so a
 * prerendered homepage is not sent to OBS or the Panel.
 */
export default {
  /**
   * @param {Request} request
   * @param {{ ASSETS: { fetch: (request: Request) => Promise<Response> }, SUPABASE_URL?: string, SUPABASE_KEY?: string }} env
   */
  async fetch(request, env) {
    const url = new URL(request.url);
    if (isPrivateAppPath(url.pathname)) {
      return privateShell(request, env, url);
    }
    const asset = await env.ASSETS.fetch(request);
    if (asset.status !== 404) return withStaticType(url.pathname, asset);
    if (wantsHtml(request)) {
      return spaShell(request, env, url);
    }
    return asset;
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

/**
 * @param {string} pathname
 * @returns {boolean}
 */
function isPrivateAppPath(pathname) {
  return (
    pathname === '/account' ||
    pathname === '/panel' ||
    pathname.startsWith('/panel/') ||
    pathname.startsWith('/o/') ||
    pathname === '/dev/kitchen-sink' ||
    pathname.startsWith('/dev/')
  );
}

/**
 * @param {Request} request
 * @returns {boolean}
 */
function wantsHtml(request) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return false;
  const accept = request.headers.get('Accept') ?? '';
  return accept.includes('text/html') || request.headers.get('Sec-Fetch-Mode') === 'navigate';
}

/**
 * @param {Request} request
 * @param {{ ASSETS: { fetch: (request: Request) => Promise<Response> } }} env
 * @param {URL} url
 * @returns {Promise<Response>}
 */
async function privateShell(request, env, url) {
  const shell = await spaShell(request, env, url);
  const headers = new Headers(shell.headers);
  headers.set('X-Robots-Tag', 'noindex, nofollow');
  return new Response(shell.body, { status: shell.status, headers });
}

/**
 * @param {Request} request
 * @param {{ ASSETS: { fetch: (request: Request) => Promise<Response> } }} env
 * @param {URL} url
 * @returns {Promise<Response>}
 */
async function spaShell(request, env, url) {
  // Ask for `/index.csr`, not `/index.csr.html`. Cloudflare HTML handling
  // redirects the `.html` URL, and a redirect would change `/o/:token` in OBS.
  const csr = await env.ASSETS.fetch(new Request(new URL('/index.csr', url), request));
  if (csr.ok) return csr;
  return env.ASSETS.fetch(new Request(new URL('/', url), request));
}

/**
 * @param {string} pathname
 * @param {Response} response
 * @returns {Response}
 */
function withStaticType(pathname, response) {
  const type = staticContentType(pathname);
  if (!type) return response;
  const headers = new Headers(response.headers);
  headers.set('Content-Type', type);
  return new Response(response.body, { status: response.status, headers });
}

/**
 * @param {string} pathname
 * @returns {string | null}
 */
function staticContentType(pathname) {
  if (pathname === '/robots.txt') return 'text/plain; charset=utf-8';
  if (pathname === '/sitemap.xml') return 'application/xml; charset=utf-8';
  if (pathname === '/favicon.ico') return 'image/x-icon';
  return null;
}
