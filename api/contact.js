const PACKAGES = ['First Light — $999','Sunrise — $1,999','Full Dawn — $3,499','From the Pulpit — $4,999','From the Pulpit — Wesleyan pastor rate $2,499','Not sure yet'];
const rateLimitHits = new Map();
const clean = (v,max=5000)=>String(v||'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,'').trim().slice(0,max);
const oneLine = (v,max=200)=>clean(v,max).replace(/[\r\n]+/g,' ');
const esc = v=>v.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
function uniqueLinks(value){
 const re=/(?:https?:\/\/|www\.)[^\s<>()]+|(?<![@\w])(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}(?:\/[^\s<>()]*)?/gi,out=new Set();
 for(const m of String(value||'').matchAll(re)){const raw=m[0].replace(/[.,!?;:)\]}>'"]+$/g,'');try{out.add(new URL(/^https?:\/\//i.test(raw)?raw:'https://'+raw).href.replace(/\/$/,'').toLowerCase());}catch{out.add(raw.toLowerCase());}}
 return out;
}
function hasMarketingPitch(t){return [
 /\b(?:seo|search engine optimization)\s+(?:services|campaigns|work|help|package)\b/i,
 /\b(?:we|i)\s+(?:offer|provide|build|sell|create)\s+(?:quality\s+)?(?:backlinks?|guest posts?)\b/i,
 /\b(?:backlinks?|guest posts?)\s+(?:available|for sale|included)\b/i,
 /\b(?:rank|ranking)\s+(?:on|in)\s+(?:google|the first page)\b/i,
 /\bfirst page of google\b/i,
 /\bincrease\s+(?:your\s+)?(?:website\s+)?(?:traffic|leads|sales)\b/i,
 /\b(?:digital|social media)\s+marketing\s+(?:services|campaigns|solutions)\b/i,
 /\bweb\s+(?:design|redesign)\s+(?:services|projects|solutions)\b/i,
 /\blead generation\s+(?:services|solutions)\b/i,
 /\bwe can help you rank\b/i,
 /\b(?:marketing|seo|web design)\s+agency\b/i,
 /\bwe\s+(?:offer|provide)\s+(?:seo|backlinks?|guest posts?|lead generation|web design|digital marketing)\b/i
 ].some(p=>p.test(t));}
function isSilentSpam(body,now){
 if(clean(body.website,500)||clean(body.company_website,500))return true;
 const ts=body.form_started_at;
 if(ts!==undefined&&ts!==null&&String(ts).trim()!==''){const started=Number(ts);
  // Ignore absent/malformed timestamps for no-JS, assistive-tech, and cached-page compatibility.
  // Valid timestamps under three seconds old, including future timestamps, are silently dropped.
  if(Number.isFinite(started)&&now-started<3000)return true;}
 const text=['name','email','phone','package','manuscript','message'].map(k=>String(body[k]||'')).join('\n'),links=uniqueLinks(text);
 return links.size>=3||(links.size>=1&&hasMarketingPitch(text));
}
// Best-effort only: serverless instances do not share this in-memory map.
export function __resetRateLimit(){rateLimitHits.clear();}
export function createHandler({fetchImpl=globalThis.fetch,env=process.env,now=()=>Date.now(),logger=console}={}){
 return async function contactHandler(req,res){
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({ok:false,error:'Method not allowed.'});}
  const origin=req.headers.origin;
  try{if(origin&&new URL(origin).host!==req.headers.host)return res.status(403).json({ok:false,error:'Forbidden.'});}
  catch{return res.status(403).json({ok:false,error:'Forbidden.'});}
  let body=req.body||{};if(typeof body==='string'){try{body=JSON.parse(body);}catch{body={};}}
  // Spam checks run before validation. Silent drops return the success shape and never send email.
  if(isSilentSpam(body,now()))return res.status(200).json({ok:true});
  const name=oneLine(body.name,100),email=oneLine(body.email,254),phone=oneLine(body.phone,40),pkg=oneLine(body.package,120),manuscript=oneLine(body.manuscript,200),message=clean(body.message,5000);
  if(name.length<2||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!PACKAGES.includes(pkg)||message.length<10)
   return res.status(400).json({ok:false,error:'Please complete your name, a valid email, a package, and a message of at least 10 characters.'});
  const ip=String(req.headers['x-forwarded-for']||'unknown').split(',')[0].trim(),current=now(),recent=(rateLimitHits.get(ip)||[]).filter(t=>current-t<3600000);
  if(recent.length>=5)return res.status(429).json({ok:false,error:'Too many messages. Please email brian@swingarmstudios.com directly.'});
  recent.push(current);rateLimitHits.set(ip,recent);
  const apiKey=env.RESEND_API_KEY;
  if(!apiKey){logger.error('RESEND_API_KEY is not configured');return res.status(500).json({ok:false,error:'The form is temporarily unavailable. Please email brian@swingarmstudios.com.'});}
  const lines=['New Firstsong inquiry','','Name: '+name,'Email: '+email,'Phone: '+(phone||'Not provided'),'Package: '+pkg,'Manuscript: '+(manuscript||'Not provided'),'','Message:',message];
  try{
   const response=await fetchImpl('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+apiKey,'Content-Type':'application/json'},body:JSON.stringify({
    from:env.CONTACT_FROM_EMAIL||'Firstsong <firstsong@swingarmstudios.com>',to:[env.CONTACT_TO_EMAIL||'brian@swingarmstudios.com'],reply_to:email,
    subject:'Firstsong inquiry — '+pkg+' — '+name,text:lines.join('\n'),html:'<p>'+lines.map(esc).join('<br>')+'</p>'
   })});
   if(!response.ok){logger.error('Resend rejected contact email',response.status);return res.status(502).json({ok:false,error:'Your message could not be sent. Please email brian@swingarmstudios.com.'});}
   return res.status(200).json({ok:true});
  }catch(error){logger.error('Contact email failed',error&&error.name);return res.status(502).json({ok:false,error:'Your message could not be sent. Please email brian@swingarmstudios.com.'});}
 };
}
export default async function handler(req,res){return createHandler()(req,res);}
