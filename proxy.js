const crypto = require('node:crypto');
const COOKIE = 'gs_site_access';
const SESSION_MS = 12 * 60 * 60 * 1000;

function signature(expiry, password) {
  return crypto.createHmac('sha256', password).update('golpo-solpo-site-gate:' + expiry).digest('hex');
}
function hasValidCookie(request, password) {
  const raw = request.headers.get('cookie') || '';
  const match = raw.match(/(?:^|;\s*)gs_site_access=(\d+)\.([a-f0-9]{64})(?:;|$)/);
  if (!match) return false;
  const expiry = Number(match[1]);
  if (!Number.isFinite(expiry) || expiry < Date.now() || expiry > Date.now() + SESSION_MS + 60_000) return false;
  const expected = Buffer.from(signature(match[1], password));
  const actual = Buffer.from(match[2]);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

module.exports = function proxy(request) {
  const url = new URL(request.url);
  if (url.pathname === '/access.html' || url.pathname === '/api/site-access' || url.pathname === '/api/loka-code' || url.pathname === '/api/gmail-oauth-start' || url.pathname === '/api/gmail-oauth-callback') return;
  const password = process.env.SITE_GATE_PASSWORD;
  if (!password) return new Response('Site access is temporarily unavailable.', { status: 503, headers: { 'Cache-Control': 'no-store' } });
  if (hasValidCookie(request, password)) return;
  const next = url.pathname + url.search;
  return Response.redirect(new URL('/access.html?next=' + encodeURIComponent(next), url), 307);
};
