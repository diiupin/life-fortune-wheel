/* Напоминания раз в месяц: сервис для Cloudflare Workers (настройка в README.md рядом).
   Хранит только номер пользователя Telegram и дату следующего напоминания. Оценки и желания сюда не попадают.
   Нужны: KV-хранилище SUBS, секрет BOT_TOKEN, переменная APP_URL (адрес мини-приложения), запуск по расписанию раз в час. */
const PER_RUN=40; // на бесплатном тарифе не больше 50 внешних запросов за запуск
const HOUR=36e5,MAX_AGE=24*HOUR;
const TEXT='Привет! Прошёл месяц. Как твои желания? Загляни в своё колесо: обнови сферы, выбери шаг на неделю и отметь, что уже сбылось.';
const enc=new TextEncoder();

async function hmac(key,text){
 const k=await crypto.subtle.importKey('raw',typeof key==='string'?enc.encode(key):key,{name:'HMAC',hash:'SHA-256'},false,['sign']);
 return new Uint8Array(await crypto.subtle.sign('HMAC',k,enc.encode(text)))}

/* Проверяем подпись Telegram, чтобы никто не мог подписать или отписать чужого человека */
export async function userFrom(initData,token,now=Date.now()){
 const p=new URLSearchParams(initData),hash=p.get('hash')||'';p.delete('hash');
 const text=[...p].map(([k,v])=>k+'='+v).sort().join('\n');
 const want=await hmac(await hmac('WebAppData',token),text);
 if(!/^[0-9a-f]{64}$/.test(hash))return null;
 let diff=0;want.forEach((b,i)=>{diff|=b^parseInt(hash.substr(i*2,2),16)});
 if(diff||now-Number(p.get('auth_date'))*1000>MAX_AGE)return null;
 try{const id=JSON.parse(p.get('user')).id;return Number.isSafeInteger(id)?String(id):null}catch(e){return null}}

export function nextMonth(t){
 const d=new Date(t),day=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+1);
 d.setUTCDate(Math.min(day,new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate()));return+d}

const put=(env,id,next)=>env.SUBS.put(id,'1',{metadata:{next}});

async function send(env,id){
 const r=await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`,{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({chat_id:Number(id),text:TEXT,reply_markup:{inline_keyboard:[[{text:'Открыть колесо',web_app:{url:env.APP_URL}}]]}})});
 return r.status}

export default{
 async fetch(req,env){
  const cors={'Access-Control-Allow-Origin':new URL(env.APP_URL).origin,'Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'POST'};
  const json=(o,status=200)=>Response.json(o,{status,headers:cors});
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
  if(req.method!=='POST')return json({error:'method'},405);
  let b;try{b=await req.json()}catch(e){return json({error:'json'},400)}
  const id=await userFrom(String(b&&b.initData||''),env.BOT_TOKEN);
  if(!id)return json({error:'auth'},401);
  if(b.action==='on'){await put(env,id,nextMonth(Date.now()));return json({on:true})}
  if(b.action==='off'){await env.SUBS.delete(id);return json({on:false})}
  if(b.action==='status')return json({on:(await env.SUBS.get(id))!==null});
  return json({error:'action'},400)},

 async scheduled(event,env){
  const now=Date.now(),due=[];let cursor;
  do{const page=await env.SUBS.list({cursor});
   for(const k of page.keys)if(k.metadata&&k.metadata.next<=now&&due.length<PER_RUN)due.push(k.name);
   cursor=page.list_complete?null:page.cursor}while(cursor&&due.length<PER_RUN);
  for(const id of due){
   try{
    /* Сначала сдвигаем дату: если что-то сломается, человек не получит одно и то же дважды */
    await put(env,id,nextMonth(now));
    const status=await send(env,id);
    if(status===403||status===400)await env.SUBS.delete(id); // бот заблокирован или чат удалён
    else if(status!==200){console.log('Telegram ответил',status);await new Promise(r=>setTimeout(r,1100));await put(env,id,now+HOUR)}
   }catch(e){console.log('Не отправлено',e.message)}}}
};
