const crypto = require('node:crypto');
const CENTER = { lat: 25.2043181, lon: 88.2181445 };
const RADIUS_METERS = 50;
const SESSION_MS = 12 * 60 * 60 * 1000;
const COOKIE = 'gs_site_access';
function distanceMeters(lat, lon) {
  const rad = Math.PI / 180, dLat = (lat - CENTER.lat) * rad, dLon = (lon - CENTER.lon) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(CENTER.lat * rad) * Math.cos(lat * rad) * Math.sin(dLon / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
function safeNext(v) { return typeof v === 'string' && v.startsWith('/') && !v.startsWith('//') && !/[\r\n]/.test(v) ? v : '/'; }
function send(res, code, data) { res.statusCode=code; res.setHeader('Content-Type','application/json; charset=utf-8'); res.setHeader('Cache-Control','no-store'); res.end(JSON.stringify(data)); }
function issueCookie(req,res,body,secret) {
  const exp=String(Date.now()+SESSION_MS), sig=crypto.createHmac('sha256',secret).update('golpo-solpo-site-gate:'+exp).digest('hex');
  const secure=req.headers['x-forwarded-proto']==='https'||process.env.NODE_ENV==='production';
  res.setHeader('Set-Cookie',COOKIE+'='+exp+'.'+sig+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+Math.floor(SESSION_MS/1000)+(secure?'; Secure':''));
  return send(res,200,{ok:true,next:safeNext(body.next)});
}
function sb() { return {url:(process.env.SUPABASE_URL||'').replace(/\/$/,''),key:process.env.SUPABASE_SERVICE_ROLE_KEY||''}; }
async function sbRequest(path,body,accessToken) {
  const c=sb(); if(!c.url||!c.key) throw new Error('Supabase server access is not configured.');
  const headers={apikey:c.key,Authorization:'Bearer '+(accessToken||c.key),'Content-Type':'application/json'};
  const r=await fetch(c.url+'/auth/v1/'+path,{method:'POST',headers,body:JSON.stringify(body)});
  const d=await r.json().catch(()=>({})); if(!r.ok){const e=new Error(d.msg||d.message||d.error_description||'Supabase sign-in failed.');e.status=r.status;throw e;} return d;
}
async function verifySupabaseAccessToken(token) {
  const c=sb(); if(!c.url||!c.key) throw new Error('Supabase server access is not configured.');
  const r=await fetch(c.url+'/auth/v1/user',{headers:{apikey:c.key,Authorization:'Bearer '+token}});
  if(!r.ok) throw new Error('That sign-in link is invalid or has expired. Request a new link.');
  return r.json();
}
module.exports=async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST')return send(res,405,{ok:false,message:'Method not allowed.'});
  const secret=process.env.SITE_GATE_PASSWORD;if(!secret)return send(res,503,{ok:false,message:'Site access is not configured yet.'});
  let body=req.body;try{if(typeof body==='string')body=JSON.parse(body)}catch(_){body={}}if(!body||typeof body!=='object')body={};
  try{
    if(body.action==='send-email-link'){
      const email=String(body.email||'').trim().toLowerCase();
      if(email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return send(res,400,{ok:false,message:'Enter a valid email address.'});
      const redirect='https://golpo-solpo-2.vercel.app/access.html?next='+encodeURIComponent(safeNext(body.next));
      await sbRequest('otp?redirect_to='+encodeURIComponent(redirect),{email,create_user:true});
      return send(res,200,{ok:true,message:'Check your inbox for the Supabase sign-in link. Open it on this device to continue.'});
    }
    if(body.action==='verify-email-link'){
      const token=String(body.access_token||'');if(token.length<40||token.length>5000)return send(res,400,{ok:false,message:'The sign-in link is missing or invalid. Request a new one.'});
      await verifySupabaseAccessToken(token);
      return issueCookie(req,res,body,secret);
    }
    if(Number.isFinite(body.lat)&&Number.isFinite(body.lon)&&Math.abs(body.lat)<=90&&Math.abs(body.lon)<=180&&distanceMeters(body.lat,body.lon)<=RADIUS_METERS)return issueCookie(req,res,body,secret);
    return send(res,401,{ok:false,message:'Outside the restaurant area. Sign in with email to continue.'});
  }catch(e){const status=e.status&&e.status>=400&&e.status<500?e.status:503;return send(res,status,{ok:false,message:e.message||'Email sign-in is temporarily unavailable.'});}
};
