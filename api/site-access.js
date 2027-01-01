const crypto = require('node:crypto');
const CENTER = { lat: 25.2043181, lon: 88.2181445 };
const RADIUS_METERS = 50;
const SESSION_MS = 12 * 60 * 60 * 1000;

function distanceMeters(lat, lon) {
  const rad = Math.PI / 180;
  const dLat = (lat - CENTER.lat) * rad;
  const dLon = (lon - CENTER.lon) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(CENTER.lat * rad) * Math.cos(lat * rad) * Math.sin(dLon / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
function safeNext(value) {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') && !/[\r\n]/.test(value) ? value : '/';
}
function send(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

module.exports = function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { ok: false, message: 'Method not allowed.' });
  const configured = process.env.SITE_GATE_PASSWORD;
  if (!configured) return send(res, 503, { ok: false, message: 'Access is not configured yet.' });
  let body = req.body;
  try { if (typeof body === 'string') body = JSON.parse(body); } catch (_) { body = {}; }
  if (!body || typeof body !== 'object') body = {};

  let allowed = false;
  if (typeof body.password === 'string' && body.password.length <= 256) {
    const a = Buffer.from(body.password);
    const b = Buffer.from(configured);
    allowed = a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  if (!allowed && Number.isFinite(body.lat) && Number.isFinite(body.lon) && Math.abs(body.lat) <= 90 && Math.abs(body.lon) <= 180) {
    allowed = distanceMeters(body.lat, body.lon) <= RADIUS_METERS;
  }
  if (!allowed) return send(res, 401, { ok: false, message: 'That password is not correct, or the location is outside the 50-metre area.' });

  const expiry = String(Date.now() + SESSION_MS);
  const token = expiry + '.' + crypto.createHmac('sha256', configured).update('golpo-solpo-site-gate:' + expiry).digest('hex');
  const secure = req.headers['x-forwarded-proto'] === 'https' || process.env.NODE_ENV === 'production';
  res.setHeader('Set-Cookie', 'gs_site_access=' + token + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' + Math.floor(SESSION_MS / 1000) + (secure ? '; Secure' : ''));
  return send(res, 200, { ok: true, next: safeNext(body.next) });
};
