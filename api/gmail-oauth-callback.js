const crypto = require('node:crypto');
const REDIRECT = 'https://golpo-solpo-2.vercel.app/api/gmail-oauth-callback';
function page(title, text, token) {
  const safeToken = token ? token.replace(/[&<>"']/g, '') : '';
  return '<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>LOKA Gmail setup</title><body style="font:16px system-ui;max-width:680px;margin:50px auto;padding:24px;color:#10214a"><h1>' + title + '</h1><p>' + text + '</p>' + (safeToken ? '<label>Refresh token (copy it into Vercel as GMAIL_REFRESH_TOKEN; do not share it):</label><p><textarea readonly style="box-sizing:border-box;width:100%;min-height:100px;padding:12px">' + safeToken + '</textarea></p><button onclick="navigator.clipboard.writeText(document.querySelector(\'textarea\').value)">Copy token</button><p>After you save it in Vercel, close this page and clear it from browser history.</p>' : '') + '</body></html>';
}
module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  const cookies = Object.fromEntries(String(req.headers.cookie || '').split(';').map(x => x.trim()).filter(Boolean).map(x => { const i=x.indexOf('='); return [x.slice(0,i),x.slice(i+1)]; }));
  const cookieState = cookies.loka_oauth_state || '';
  const state = String(req.query.state || '');
  res.setHeader('Set-Cookie', 'loka_oauth_state=; Path=/api/gmail-oauth-callback; HttpOnly; SameSite=Lax; Max-Age=0; Secure');
  if (!state || !cookieState || state.length !== cookieState.length || !crypto.timingSafeEqual(Buffer.from(state), Buffer.from(cookieState))) return res.status(400).send(page('Setup expired', 'Start the Gmail connection again from your website.'));
  if (req.query.error) return res.status(400).send(page('Google connection cancelled', 'No sender connection was saved. You can close this page.'));
  const code = String(req.query.code || '');
  const clientId = process.env.GMAIL_CLIENT_ID, clientSecret = process.env.GMAIL_CLIENT_SECRET;
  if (!code || !clientId || !clientSecret) return res.status(400).send(page('Setup incomplete', 'The authorization code or Vercel credentials are missing.'));
  try {
    const form = new URLSearchParams({ code, client_id: clientId, client_secret: clientSecret, redirect_uri: REDIRECT, grant_type: 'authorization_code' });
    const response = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.refresh_token) return res.status(400).send(page('No refresh token received', 'Google did not return a refresh token. Revoke the previous consent in your Google Account and start the connection again.'));
    return res.status(200).send(page('Gmail connected', 'Copy the refresh token below and save it as the Secret environment variable GMAIL_REFRESH_TOKEN in Vercel. Do not send it in chat or commit it to Git.', data.refresh_token));
  } catch (_) {
    return res.status(503).send(page('Could not connect Gmail', 'Please try again later.'));
  }
};
