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
module.exports=async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST')return send(res,405,{ok:false,message:'Method not allowed.'});
  const secret=process.env.SITE_GATE_PASSWORD;if(!secret)return send(res,503,{ok:false,message:'Location access is not configured yet.'});
  let body=req.body;try{if(typeof body==='string')body=JSON.parse(body)}catch(_){body={}}if(!body||typeof body!=='object')body={};
  const lat=Number(body.lat),lon=Number(body.lon);
  if(Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180&&distanceMeters(lat,lon)<=RADIUS_METERS)return issueCookie(req,res,body,secret);
  if(typeof body.password==='string'){
    const supplied=Buffer.from(body.password,'utf8'),expected=Buffer.from(secret,'utf8');
    if(supplied.length===expected.length&&crypto.timingSafeEqual(supplied,expected))return issueCookie(req,res,body,secret);
    return send(res,401,{ok:false,message:'Incorrect password. Try again.'});
  }
  return send(res,403,{ok:false,message:'Outside the restaurant area. Enter the site access password to continue.'});
};
