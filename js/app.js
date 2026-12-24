/* Колесо жизненной фортуны: мини-приложение Telegram. Данные хранятся на устройстве пользователя. */
(function(){
const tg=window.Telegram&&window.Telegram.WebApp;
const KEY='lfw:v1';
const app=document.getElementById('app'),overlay=document.getElementById('overlay');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let state=load(),aura=null,cleanups=[];
try{history.scrollRestoration='manual'}catch(e){}
const toTop=()=>{window.scrollTo(0,0);document.documentElement.scrollTop=0;document.body.scrollTop=0};

function fresh(){return{now:Array(10).fill(5),want:Array(10).fill(8),wishes:Array.from({length:10},()=>[]),notes:Array(10).fill(''),seed:7,view:'aura',started:false,theme:'dark',palette:0,hue:0,layout:'collage',mseed:1,history:{},remind:false}}
function load(){try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.now&&s.now.length===10)return upgrade(Object.assign(fresh(),s))}catch(e){}return fresh()}
/* Желание: картинка, первый шаг на неделю, сделанные шаги и дата «сбылось» (0, пока не сбылось) */
function newWish(src,ar){return{id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),src,ar:ar||0,star:false,step:'',stepBy:0,past:[],done:0}}
/* Раньше желание было просто строкой с картинкой */
function upgrade(s){s.wishes=s.wishes.map(l=>l.map(w=>typeof w==='string'?newWish(w):w));
 if(!Object.keys(s.history).length&&s.now.some(v=>v!==5))s.history[dayKey()]=s.now.slice();return s}
let saveT,saveWarned=false;
function save(){clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){if(!saveWarned){saveWarned=true;toast('Не хватило места на устройстве: удали часть картинок')}}},250)}
function toast(t){const d=document.createElement('div');d.textContent=t;d.setAttribute('role','status');d.style.cssText='position:fixed;left:16px;right:16px;bottom:24px;background:#F6F0FA;color:#0B0A1A;padding:14px 16px;border-radius:14px;font-size:14px;z-index:20;text-align:center';document.body.appendChild(d);setTimeout(()=>d.remove(),3500)}
function h(tag,attrs,...kids){const e=document.createElement(tag);for(const k in attrs||{}){if(k==='class')e.className=attrs[k];else if(k.startsWith('on'))e.addEventListener(k.slice(2),attrs[k]);else e.setAttribute(k,attrs[k])}kids.flat().forEach(c=>e.append(c&&c.nodeType?c:document.createTextNode(c==null?'':c)));return e}
const DAY=864e5,MONTHS=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const dateText=(t,year)=>{const d=new Date(t);return d.getDate()+' '+MONTHS[d.getMonth()]+(year?' '+d.getFullYear():'')};
function dayKey(d){d=d||new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
const keyDate=k=>{const[y,m,d]=k.split('-');return new Date(y,m-1,d)};
const allWishes=()=>state.wishes.flatMap((l,i)=>l.map(w=>({w,i})));
const active=i=>state.wishes[i].filter(w=>!w.done);
const fmt=v=>String(v).replace('.',',');
const cols=()=>paletteHex(state.palette,state.hue),labs=()=>paletteLab(state.palette,state.hue);

/* Тема и Telegram */
function applyTheme(){
 const dark=state.theme!=='light';document.documentElement.dataset.theme=dark?'dark':'light';
 const bg=dark?'#0B0A1A':'#FFFBF7',m=document.getElementById('tc');m&&m.setAttribute('content',bg);
 window.Sky&&Sky.set(dark);
 if(tg){try{tg.setHeaderColor(bg);tg.setBackgroundColor(bg)}catch(e){}}
}
if(tg){try{tg.ready();tg.expand()}catch(e){}}
applyTheme();
const buzz=()=>{try{tg&&tg.HapticFeedback&&tg.HapticFeedback.selectionChanged()}catch(e){}};
let backFn=null;
function setBack(fn){if(!tg||!tg.BackButton)return;try{if(backFn)tg.BackButton.offClick(backFn);backFn=fn;if(fn){tg.BackButton.onClick(fn);tg.BackButton.show()}else tg.BackButton.hide()}catch(e){}}
function goWheel(){location.hash='#wheel'}
function markStarted(){state.started=true;save();try{tg&&tg.CloudStorage&&tg.CloudStorage.setItem('started','1')}catch(e){}}

/* Экраны */
let wishFrom='#wishes';
const goTo=x=>()=>{location.hash=x};
function route(){
 if(aura){aura.dispose();aura=null}
 cleanups.forEach(f=>f());cleanups=[];
 const hash=location.hash.replace('#','');
 app.replaceChildren();toTop();requestAnimationFrame(toTop);setTimeout(toTop,60);
 if(hash==='intro'){setBack(null);return intro()}
 if(/^s\d$/.test(hash)){setBack(goWheel);wishFrom='#'+hash;return sphere(+hash[1])}
 if(hash==='wishes'){setBack(goWheel);wishFrom='#wishes';return wishlist()}
 if(hash==='done'){setBack(goWheel);wishFrom='#done';return gallery()}
 if(hash==='year'){setBack(goWheel);return year()}
 if(hash.startsWith('w-')){const f=allWishes().find(x=>x.w.id===hash.slice(2));if(f){setBack(goTo(wishFrom));return wishCard(f.w,f.i)}}
 setBack(null);
 if(hash==='wheel'||(state.started&&!/^(s\d|wheel|intro)$/.test(hash)))return wheel();
 return intro();
}
const SLIDES=[
 {t:'колесо жизненной фортуны',p:['Внутри каждой из нас дремлет древняя сила. Посмотри на свою жизнь целиком и собери карту желаний.']},
 {t:'как это устроено',p:['Десять сфер твоей жизни. Среди них жизненная энергия: она про твои силы и тепло, а не про достижения и «надо».','Для каждой сферы отметь, как есть сейчас и как тебе хотелось бы. Здесь нет правильных ответов и нормы, на которую нужно равняться.']},
 {t:'аура и колесо',p:['Оценки собираются в твою ауру: чем больше сил в сфере, тем дальше она тянется. Это ты, и у твоей ауры свой узор.','Переключайся между аурой и колесом-диаграммой, выбирай палитру и сдвигай оттенок.']},
 {t:'карта желаний',p:['В каждой сфере добавляй картинки того, чего тебе хочется, и пиши, что для тебя важно.','Виш-лист сложится в коллаж, в свободном порядке или по сферам. Его можно сохранить и распечатать. А когда желание исполнится, отметь, что оно сбылось. Данные остаются только на твоём устройстве.']}
];
function slideVisual(n){
 const box=h('div',{class:'vis'});
 const aura1=(sz,vals,seed)=>{const a=createAura(sz,reduced);box.append(a.el);a.update(vals,paletteLab(state.palette,state.hue),seed,state.theme!=='light');cleanups.push(()=>a.dispose())};
 if(n===0)aura1(Math.min(300,innerWidth-40),[7,8,6,6,9,5,5,7,6,8],7);
 else if(n===1){const c=paletteHex(0,0);let s='<svg viewBox="0 0 200 200" role="img" aria-label="Десять сфер по кругу" style="width:200px;height:200px"><g class="spin">';
  c.forEach((col,i)=>{const a=-Math.PI/2+i*Math.PI/5;s+=`<circle cx="${100+70*Math.cos(a)}" cy="${100+70*Math.sin(a)}" r="${i===0?17:12}" fill="${col}"><animate attributeName="r" values="${i===0?17:12};${i===0?20:14.5};${i===0?17:12}" dur="${3+i*.3}s" repeatCount="indefinite"/></circle>`});
  box.innerHTML=s+'</g></svg>'}
 else if(n===2)aura1(220,[7,8,5,6,9,4,5,6,4,8],11);
 else box.innerHTML='<div class="polas"><i style="--x:-48px;--r:-9deg;--c1:#FF8A5C;--c2:#CDB8E6;--g:#ff8a5c40"></i><i style="--x:0px;--r:3deg;--c1:#9CC7EE;--c2:#CDB8E6;--g:#9cc7ee40"></i><i style="--x:48px;--r:12deg;--c1:#E07A9A;--c2:#FFB38A;--g:#e07a9a40"></i></div>';
 return box}
function intro(){
 const slider=h('div',{class:'slider',tabindex:'0',role:'group','aria-label':'Знакомство, листай влево и вправо'});
 SLIDES.forEach((st,i)=>slider.append(h('section',{class:'slide','aria-label':'Слайд '+(i+1)+' из '+SLIDES.length},slideVisual(i),h('h1',null,st.t),h('div',{class:'txt'},st.p.map(t=>h('p',null,t))))));
 const dots=h('div',{class:'dots','aria-hidden':'true'},SLIDES.map(()=>h('span',null)));
 const next=h('button',null,'Дальше'),sec=h('button',{class:'text'},'Пропустить');
 let idx=0;
 const go=i=>{i=Math.max(0,Math.min(SLIDES.length-1,i));slider.scrollTo({left:i*slider.clientWidth,behavior:reduced?'auto':'smooth'})};
 const paint=()=>{[...dots.children].forEach((d,i)=>d.className=i===idx?'on':'');next.textContent=idx===SLIDES.length-1?'Начать':'Дальше';sec.textContent=idx===0?'Пропустить':'Назад'};
 const finish=()=>{markStarted();goWheel()};
 slider.addEventListener('scroll',()=>{const i=Math.round(slider.scrollLeft/slider.clientWidth);if(i!==idx){idx=i;paint()}},{passive:true});
 slider.addEventListener('keydown',e=>{if(e.key==='ArrowRight')go(idx+1);if(e.key==='ArrowLeft')go(idx-1)});
 next.addEventListener('click',()=>idx===SLIDES.length-1?finish():go(idx+1));
 sec.addEventListener('click',()=>idx===0?finish():go(idx-1));
 app.append(h('div',{class:'screen intro'},slider,h('div',{class:'foot'},dots,next,sec)));paint();
}
function wheel(){
 const size=Math.min(440,innerWidth-8);wishFrom='#wheel';
 const viz=h('div',{class:'viz'}),list=h('div',{class:'list'}),pal=h('div',{class:'pal'});
 const drawViz=()=>{
  if(aura){aura.dispose();aura=null}viz.replaceChildren();shuf.hidden=state.view!=='aura';
  if(state.view==='aura'){aura=createAura(size,reduced);viz.append(aura.el);aura.update(state.now,labs(),state.seed,state.theme!=='light')}
  else if(state.view==='gap')viz.append(gapView());
  else viz.innerHTML=wheelSVG(state.now,state.want,size,cols(),state.theme!=='light')};
 const paintList=()=>{const c=cols();list.replaceChildren(...SPHERES.map((sp,i)=>h('button',{onclick:()=>{location.hash='#s'+i}},
  h('span',{class:'l'},h('span',{class:'d',style:'background:'+c[i]+';color:'+c[i]}),sp.n),
  h('span',{class:'s'},fmt(state.now[i])+' → '+fmt(state.want[i])+(active(i).length?' · '+active(i).length+' фото':'')))))};
 const seg=h('div',{class:'seg',role:'group','aria-label':'Вид'});
 const mk=(v,t)=>h('button',{'aria-pressed':String(state.view===v),onclick:()=>{state.view=v;save();seg.replaceChildren(...views());drawViz()}},t);
 const views=()=>[mk('aura','аура'),mk('wheel','колесо'),mk('gap','сейчас и хочу')];seg.append(...views());
 /* палитры и оттенок */
 const nm=h('div',{class:'nm'}),chips=h('div',{class:'row',role:'group','aria-label':'Палитра'});
 const paintPal=()=>{chips.replaceChildren(...PALETTES.map((p,i)=>{const c=paletteHex(i,state.hue);
  return h('button',{class:'chip','aria-label':p.n,'aria-pressed':String(state.palette===i),style:`background:linear-gradient(135deg,${c[0]},${c[3]} 40%,${c[5]} 70%,${c[8]})`,onclick:()=>{state.palette=i;save();refresh()}})}));nm.textContent=PALETTES[state.palette].n+(state.hue?' · сдвиг '+(state.hue>0?'+':'')+state.hue+'°':'')};
 const hue=h('input',{type:'range',min:-60,max:60,step:5,value:state.hue,id:'hue','aria-label':'Сдвиг оттенка'});
 hue.addEventListener('input',()=>{state.hue=+hue.value;save();paintPal();paintList();if(aura)aura.update(state.now,labs(),state.seed,state.theme!=='light');else drawViz()});
 hue.style.setProperty('--c','var(--mute)');hue.style.setProperty('--p','50%');
 pal.append(h('div',{class:'field'},h('label',{for:'hue'},'Оттенок ауры',h('b',null,'')),hue),chips,nm);
 const refresh=()=>{paintPal();paintList();if(aura)aura.update(state.now,labs(),state.seed,state.theme!=='light');else drawViz()};
 const shuf=h('button',{class:'text',onclick:()=>{state.seed=Math.floor(Math.random()*1e6);save();drawViz()}},'Другой узор');
 let reset=false;const rb=h('button',{class:'text',onclick:()=>{if(!reset){reset=true;rb.textContent='Точно удалить всё? Нажми ещё раз';return}const th2=state.theme;const rem=state.remind;state=fresh();state.theme=th2;state.remind=rem;state.started=false;try{localStorage.setItem(KEY,JSON.stringify(state));tg&&tg.CloudStorage&&tg.CloudStorage.removeItem('started')}catch(e){}if(location.hash==='#intro')route();else location.hash='#intro'}},'Начать заново');
 const tb=h('button',{class:'text',onclick:()=>{state.theme=state.theme==='light'?'dark':'light';save();applyTheme();tb.textContent=state.theme==='light'?'тёмная тема':'светлая тема';drawViz();paintList()}},state.theme==='light'?'тёмная тема':'светлая тема');
 app.append(h('div',{class:'screen'},
  h('div',{class:'head'},h('h2',null,'моё колесо'),tb),seg,viz,
  h('div',{style:'display:flex;justify-content:center'},shuf),pal,stepsBlock(),list,
  h('button',{onclick:goTo('#wishes')},'Мой виш-лист'),
  h('div',{class:'two'},h('button',{class:'alt',onclick:goTo('#done')},'Сбылось'),h('button',{class:'alt',onclick:goTo('#year')},'Итоги года')),
  remindBlock(),
  h('div',{style:'display:flex;justify-content:center;gap:8px'},h('button',{class:'text',onclick:()=>{location.hash='#intro'}},'Как это работает'),rb)));
 paintPal();paintList();drawViz();
}
function sphere(i){
 const sp=SPHERES[i],color=cols()[i];
 const slider=(key,label)=>{
  const out=h('b',null,fmt(state[key][i])),inp=h('input',{type:'range',min:0,max:10,step:0.5,value:state[key][i],id:'r-'+key,style:'--c:'+color});
  const paint=()=>inp.style.setProperty('--p',(inp.value/10*100)+'%');paint();
  inp.addEventListener('input',()=>{state[key][i]=+inp.value;state.history[dayKey()]=state.now.slice();out.textContent=fmt(inp.value);paint();save()});
  inp.addEventListener('change',buzz);
  return h('div',{class:'field'},h('label',{for:'r-'+key},label,out),inp)};
 const grid=h('div',{class:'wishes'});
 const fill=()=>{grid.replaceChildren();
  active(i).forEach((w,k)=>{const im=h('img',{alt:''});im.src=w.src;
   grid.append(h('div',{class:'wish'},h('button',{class:'open','aria-label':'Открыть желание '+(k+1),onclick:goTo('#w-'+w.id)},im),
    h('button',{class:'del','aria-label':'Удалить желание '+(k+1),onclick:()=>{removeWish(w,i);fill()}},'×')))});
  const inp=h('input',{type:'file',accept:'image/*',multiple:'multiple'});
  inp.addEventListener('change',async()=>{for(const f of inp.files){try{const c=await compress(f);state.wishes[i].push(newWish(c.src,c.ar))}catch(e){toast('Не получилось открыть картинку')}}save();fill()});
  grid.append(h('label',{class:'add','aria-label':'Добавить картинки'},'+',inp))};
 fill();
 const ta=h('textarea',{placeholder:'Что здесь для меня важно? Чего хочу?','aria-label':'Заметка'});ta.value=state.notes[i];
 ta.addEventListener('input',()=>{state.notes[i]=ta.value;save()});
 app.append(h('div',{class:'screen'},
  h('div',{class:'top'},h('button',{class:'back',onclick:goWheel},'← колесо')),
  h('h2',null,sp.n.toLowerCase()),h('p',{class:'mute small'},sp.h),
  slider('now','Сейчас'),slider('want','Как хочу'),ta,
  h('div',{class:'field'},h('label',null,'Мои желания'),grid,h('p',{class:'mute small'},'Нажми на картинку, чтобы записать первый шаг или отметить, что сбылось.')),
  h('div',{class:'spacer'}),h('button',{onclick:goWheel},'Готово')));
}
function removeWish(w,i){state.wishes[i]=state.wishes[i].filter(x=>x!==w);save()}
const backBtn=(to,t)=>h('div',{class:'top'},h('button',{class:'back',onclick:goTo(to)},t));

/* Два колеса рядом: общая деталь для «сейчас и хочу» и «итогов года» */
function pair(a,ta,b,tb){
 const s=Math.min(210,(Math.min(480,innerWidth)-40)/2),one=(v,t)=>{const d=h('figure',null);d.innerHTML=wheelSVG(v,null,s,cols(),state.theme!=='light');d.firstChild.setAttribute('aria-label','Колесо: '+t);d.append(h('figcaption',null,t));return d};
 return h('div',{class:'pair'},one(a,ta),one(b,tb))}
/* Строка сферы: полоска от одного значения к другому */
function diffRow(i,from,to){const c=cols()[i],lo=Math.min(from,to),hi=Math.max(from,to),d=to-from;
 return h('button',{class:'diff',onclick:goTo('#s'+i)},h('span',{class:'l'},SPHERES[i].n),h('span',{class:'s'},(d>0?'+':d<0?'−':'')+fmt(Math.abs(d))),
  h('span',{class:'bar','aria-hidden':'true',style:`--c:${c};--a:${lo*10}%;--b:${hi*10}%`}))}
function gapView(){
 const top=SPHERES.map((_,i)=>i).filter(i=>state.want[i]>state.now[i]).sort((a,b)=>(state.want[b]-state.now[b])-(state.want[a]-state.now[a])).slice(0,3);
 return h('div',{class:'gap'},pair(state.now,'сейчас',state.want,'хочу'),
  top.length?h('p',{class:'mute small'},'Здесь сильнее всего хочется перемен'):h('p',{class:'mute small'},'Сейчас всё так, как тебе хочется.'),
  h('div',{class:'diffs'},top.map(i=>diffRow(i,state.now[i],state.want[i]))))}

/* Шаги на эту неделю на главном экране */
const stepDue=w=>w.stepBy<Date.now()?'неделя прошла':'до '+dateText(w.stepBy);
function stepsBlock(){
 const l=allWishes().filter(x=>!x.w.done&&x.w.step.trim()).sort((a,b)=>a.w.stepBy-b.w.stepBy);
 if(!l.length)return h('div',{hidden:''});
 return h('div',{class:'field'},h('label',null,'Первые шаги'),h('div',{class:'list steps'},l.map(({w})=>{const im=h('img',{alt:''});im.src=w.src;
  return h('button',{onclick:goTo('#w-'+w.id)},h('span',{class:'l'},im,h('span',null,w.step)),h('span',{class:'s'},stepDue(w)))})))}

/* Напоминания: сервис из папки bot/, адрес в js/config.js */
let remindSynced=false;
async function remindApi(action){
 const r=await fetch(window.LFW_CONFIG.reminderUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,initData:tg.initData})});
 if(!r.ok)throw new Error('remind '+r.status);return(await r.json()).on}
function remindBlock(){
 if(!(window.LFW_CONFIG||{}).reminderUrl||!tg||!tg.initData||!tg.isVersionAtLeast||!tg.isVersionAtLeast('6.9'))return h('div',{hidden:''});
 const b=h('button',{class:'toggle',role:'switch'},h('span',null,'Напоминать раз в месяц'),h('i',{'aria-hidden':'true'}));
 const set=on=>{state.remind=on;save();b.setAttribute('aria-checked',String(on))};set(state.remind);
 const send=async a=>{b.disabled=true;try{set(await remindApi(a));if(a==='on')toast('Готово, напишу через месяц');buzz()}catch(e){toast('Не получилось, попробуй чуть позже')}b.disabled=false};
 b.addEventListener('click',()=>{if(state.remind)return send('off');tg.requestWriteAccess(ok=>ok?send('on'):toast('Без разрешения бот не сможет написать'))});
 if(!remindSynced)remindApi('status').then(on=>{remindSynced=true;set(on)}).catch(()=>{});
 return b}

/* Виш-лист: коллаж, хаотично или по сферам */
const asItem=w=>({ar:w.ar||1,weight:w.star?2.6:1});
async function ensureRatios(){for(const{w}of allWishes())if(!w.ar){try{const im=await loadImg(w.src);w.ar=im.width/im.height}catch(e){w.ar=1}}}
function wishlist(){
 const board=h('div',{class:'boards'}),seg=h('div',{class:'seg',role:'group','aria-label':'Раскладка'});
 const mix=h('button',{class:'text',onclick:()=>{state.mseed=Math.floor(Math.random()*1e6);save();paint()}},'Переложить');
 const tile=(w,b)=>{const im=h('img',{alt:''});im.src=w.src;
  return h('button',{class:'tile','aria-label':'Открыть желание'+(w.step.trim()?', шаг: '+w.step:''),style:`left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;transform:rotate(${b.rot}deg)`,onclick:goTo('#w-'+w.id)},im)};
 const block=(list,cls,tiles,height)=>h('div',{class:'board '+cls,style:`height:${height}px`},list.map((w,k)=>tile(w,tiles[k])));
 const collage=(list,W)=>{const it=list.map(asItem),H=mosaicHeight(it,W);return block(list,'',mosaic(it,W,H,8,state.mseed),H)};
 const paint=()=>{
  const W=Math.min(480,document.documentElement.clientWidth)-40,list=allWishes().filter(x=>!x.w.done).map(x=>x.w);
  mix.hidden=!list.length;save_.hidden=!list.length;
  if(state.layout==='spheres'){const c=cols();
   board.replaceChildren(...SPHERES.map((sp,i)=>{const ws=active(i);return h('section',null,
    h('button',{class:'sph',onclick:goTo('#s'+i)},h('span',{class:'d',style:'background:'+c[i]+';color:'+c[i]}),h('span',null,sp.n),h('span',{class:'s'},ws.length?'+ добавить':'пока пусто, добавить')),
    ws.length?collage(ws,W):'')}));return}
  if(!list.length){board.replaceChildren(h('div',{class:'empty'},h('p',null,'Здесь соберутся твои желания. Открой любую сферу и добавь картинку.'),h('button',{class:'alt',onclick:goWheel},'К сферам')));return}
  if(state.layout==='chaos'){const s=scatter(list.map(asItem),W,state.mseed);board.replaceChildren(block(list,'chaos',s.tiles,s.height))}
  else board.replaceChildren(collage(list,W))};
 const mk=(v,t)=>h('button',{'aria-pressed':String(state.layout===v),onclick:()=>{state.layout=v;save();segs();paint()}},t);
 const segs=()=>seg.replaceChildren(mk('collage','коллаж'),mk('chaos','хаотично'),mk('spheres','по сферам'));
 const save_=h('button',{onclick:()=>buildMap(state.theme==='light'?'light':'dark')},'Сохранить на листе A4');
 app.append(h('div',{class:'screen'},backBtn('#wheel','← колесо'),h('div',{class:'head'},h('h2',null,'виш-лист'),mix),seg,board,h('div',{class:'spacer'}),save_,h('button',{class:'alt',onclick:goTo('#done')},'Что уже сбылось')));
 segs();paint();
 addEventListener('resize',paint);cleanups.push(()=>removeEventListener('resize',paint));
 if(allWishes().some(x=>!x.w.ar))ensureRatios().then(()=>{save();if(board.isConnected)paint()});
}

/* Одно желание: первый шаг, главное, сбылось */
function wishCard(w,i){
 const box=h('div',{class:'screen'}),im=h('img',{alt:'Желание, сфера «'+SPHERES[i].n+'»'});im.src=w.src;
 const names={'#wheel':'← колесо','#wishes':'← виш-лист','#done':'← сбылось'};
 const paint=()=>{
  const pic=h('div',{class:'photo'+(w.done?' came':'')},im,w.done?h('span',{class:'stamp'},'сбылось'):'');
  const kids=[backBtn(wishFrom,names[wishFrom]||'← '+SPHERES[i].n.toLowerCase()),pic,h('p',{class:'mute small',style:'text-align:center'},SPHERES[i].n+(w.done?' · сбылось '+dateText(w.done,true):''))];
  if(!w.done){
   const ta=h('textarea',{id:'step',maxlength:'140',placeholder:'Например: посмотреть билеты на выходных'}),due=h('p',{class:'mute small'}),ok=h('button',{class:'alt'},'Шаг сделан'),more=h('button',{class:'text'},'Ещё неделя');
   ta.value=w.step;
   const info=()=>{const has=!!w.step.trim(),late=has&&w.stepBy<Date.now();ok.hidden=!has;more.hidden=!late;
    due.textContent=!has?'Один маленький шаг, который можно сделать за неделю.':late?'Неделя прошла, и это нормально. Дай себе ещё неделю или выбери шаг поменьше.':'Сделать до '+dateText(w.stepBy)};
   const renew=()=>{w.stepBy=Date.now()+7*DAY};
   ta.addEventListener('input',()=>{const was=w.step.trim();w.step=ta.value;if(!was||w.stepBy<Date.now())renew();save();info()});
   more.addEventListener('click',()=>{renew();save();info()});
   ok.addEventListener('click',()=>{w.past.push({t:w.step.trim(),at:Date.now()});w.step='';w.stepBy=0;save();buzz();toast('Шаг сделан. Какой будет следующий?');paint()});
   info();
   kids.push(h('div',{class:'field'},h('label',{for:'step'},w.past.length?'Следующий шаг':'Первый шаг на этой неделе'),ta,due,ok,more));
   const star=h('button',{class:'toggle',role:'switch','aria-checked':String(w.star),onclick:()=>{const on=!w.star;allWishes().forEach(x=>{x.w.star=false});w.star=on;save();star.setAttribute('aria-checked',String(on))}},h('span',null,'Главное желание',h('small',null,'Самый большой блок в коллаже')),h('i',{'aria-hidden':'true'}));
   kids.push(star)}
  if(w.past.length)kids.push(h('div',{class:'field'},h('label',null,'Сделанные шаги'),h('ul',{class:'past'},w.past.slice().reverse().map(p=>h('li',null,h('span',null,p.t),h('span',{class:'mute'},dateText(p.at)))))));
  kids.push(h('div',{class:'spacer'}));
  if(w.done)kids.push(h('button',{onclick:goTo('#done')},'Всё, что сбылось'),h('button',{class:'text',style:'align-self:center',onclick:()=>{w.done=0;save();paint()}},'Вернуть в желания'));
  else{let sure=false;const del=h('button',{class:'text',style:'align-self:center',onclick:()=>{if(!sure){sure=true;del.textContent='Точно удалить? Нажми ещё раз';return}removeWish(w,i);location.hash=wishFrom}},'Удалить желание');
   kids.push(h('button',{onclick:()=>{w.done=Date.now();w.star=false;save();try{tg&&tg.HapticFeedback&&tg.HapticFeedback.notificationOccurred('success')}catch(e){}paint();toTop()}},'Сбылось!'),del)}
  box.replaceChildren(...kids)};
 paint();app.append(box);
}

/* Галерея сбывшегося */
function gallery(){
 const l=allWishes().filter(x=>x.w.done).sort((a,b)=>b.w.done-a.w.done);
 app.append(h('div',{class:'screen'},backBtn('#wheel','← колесо'),h('h2',null,'сбылось'),
  l.length?h('div',{class:'gallery'},l.map(({w,i})=>{const im=h('img',{alt:''});im.src=w.src;
   return h('button',{onclick:goTo('#w-'+w.id)},h('span',{class:'photo came'},im,h('span',{class:'stamp'},'сбылось')),h('span',null,SPHERES[i].n),h('span',{class:'mute'},dateText(w.done,true)))}))
  :h('div',{class:'empty'},h('p',null,'Когда желание исполнится, открой его и нажми «Сбылось!». Оно переедет сюда.'),h('button',{class:'alt',onclick:goTo('#wishes')},'К виш-листу'))));
}

/* Итоги года: колесо сейчас и колесо год назад. Оценки запоминаются по дням, когда их меняли,
   поэтому «год назад» это последняя запись к тому дню, а если её нет, самая первая. */
function year(){
 const today=dayKey(),ago=new Date();ago.setFullYear(ago.getFullYear()-1);
 const keys=Object.keys(state.history).filter(k=>k!==today).sort(),base=keys.filter(k=>k<=dayKey(ago)).pop()||keys[0];
 const box=h('div',{class:'screen'},backBtn('#wheel','← колесо'),h('h2',null,'итоги года'));app.append(box);
 if(!base){box.append(h('div',{class:'empty'},h('p',null,'Приложение запоминает твоё колесо каждый раз, когда ты меняешь оценки. Вернись позже, обнови сферы, и здесь будет видно, что изменилось.'),h('button',{class:'alt',onclick:goWheel},'К колесу')));return}
 const was=state.history[base],ids=SPHERES.map((_,i)=>i),d=i=>state.now[i]-was[i],from=Math.max(+keyDate(base),+ago);
 const up=ids.filter(i=>d(i)>0).sort((a,b)=>d(b)-d(a)),down=ids.filter(i=>d(i)<0).sort((a,b)=>d(a)-d(b));
 const came=allWishes().filter(x=>x.w.done>=from).length,steps=allWishes().reduce((n,x)=>n+x.w.past.filter(p=>p.at>=from).length,0);
 box.append(pair(was,dateText(keyDate(base),true),state.now,'сейчас'));
 if(up.length)box.append(h('div',{class:'field'},h('label',null,'Что выросло'),h('div',{class:'diffs'},up.map(i=>diffRow(i,was[i],state.now[i])))));
 if(down.length)box.append(h('div',{class:'field'},h('label',null,'Чему нужно больше тепла'),h('div',{class:'diffs'},down.map(i=>diffRow(i,was[i],state.now[i])))));
 if(!up.length&&!down.length)box.append(h('p',{class:'mute small'},'Оценки пока те же. Загляни в сферы: может быть, что-то уже изменилось.'));
 box.append(h('div',{class:'list'},h('button',{onclick:goTo('#done')},h('span',null,'Сбылось желаний'),h('span',null,came)),h('button',{onclick:goTo('#wishes')},h('span',null,'Сделано шагов'),h('span',null,steps))));
}
function compress(file){return new Promise((res,rej)=>{const u=URL.createObjectURL(file),im=new Image();
 im.onload=()=>{const m=520,k=Math.min(1,m/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);
  c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);res({src:c.toDataURL('image/jpeg',0.8),ar:c.width/c.height})};
 im.onerror=()=>{URL.revokeObjectURL(u);rej()};im.src=u})}

/* Печатная карта: A4, 1240×1754 */
const loadImg=src=>new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=rej;im.src=src});
function cover(ctx,im,x,y,w,hh,r){ctx.save();ctx.beginPath();ctx.roundRect?ctx.roundRect(x,y,w,hh,r):ctx.rect(x,y,w,hh);ctx.clip();
 const k=Math.max(w/im.width,hh/im.height),dw=im.width*k,dh=im.height*k;ctx.drawImage(im,x+(w-dw)/2,y+(hh-dh)/2,dw,dh);ctx.restore()}
async function drawCenter(ctx,cx,cy,AS,dark){
 if(state.view==='aura'){const a=document.createElement('canvas');a.width=a.height=560;drawAuraStatic(a,state.now,labs(),state.seed,dark);ctx.drawImage(a,cx-AS/2,cy-AS/2,AS,AS)}
 else{const svg=wheelSVG(state.now,state.want,520,cols(),dark),im=await loadImg('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg));ctx.drawImage(im,cx-AS/2,cy-AS/2,AS,AS)}
}
/* Упорядоченные листы A4: аура сверху, под ней общий коллаж или блоки по сферам */
async function drawOrdered({ctx,W,H,cx,dark},bySphere){
 await ensureRatios();try{await document.fonts.load('600 60px Sexsmith')}catch(e){}
 const M=60,top=470,ink=dark?'#F6F0FA':'#2C0D02',c=cols(),tile=async(w,b)=>{try{cover(ctx,await loadImg(w.src),b.x,b.y,b.w,b.h,14)}catch(e){}};
 const title=(t,x,y,px,align)=>{ctx.fillStyle=ink;ctx.textAlign=align;ctx.textBaseline='middle';ctx.font=`600 ${px}px Sexsmith, Georgia, serif`;ctx.fillText(t,x,y)};
 const put=async(list,x,y,w,hh,gap)=>{const bs=mosaic(list.map(asItem),w,hh,gap,state.mseed);for(let k=0;k<list.length;k++)await tile(list[k],{x:x+bs[k].x,y:y+bs[k].y,w:bs[k].w,h:bs[k].h})};
 await drawCenter(ctx,cx,215,390,dark);title('карта желаний',cx,428,58,'center');
 if(!bySphere)return put(allWishes().filter(x=>!x.w.done).map(x=>x.w),M,top+20,W-2*M,H-top-20-M,14);
 const full=SPHERES.map((_,i)=>i).filter(i=>active(i).length);
 const nc=full.length>3?2:1,rows=Math.ceil(full.length/nc),gap=30,cw=(W-2*M-gap*(nc-1))/nc,ch=(H-top-20-M-gap*(rows-1))/(rows||1);
 for(let k=0;k<full.length;k++){const i=full[k],last=nc===2&&k===full.length-1&&k%2===0,x=M+(k%nc)*(cw+gap),y=top+20+Math.floor(k/nc)*(ch+gap);
  ctx.fillStyle=c[i];ctx.beginPath();ctx.arc(x+10,y+16,10,0,6.283);ctx.fill();title(SPHERES[i].n.toLowerCase(),x+32,y+16,32,'left');
  await put(active(i),x,y+44,last?W-2*M:cw,ch-44,10)}
}
async function buildMap(theme){
 const dark=theme==='dark',W=1240,H=1754,cx=W/2,cy=H/2,cv=document.createElement('canvas');cv.width=W;cv.height=H;
 const ctx=cv.getContext('2d');
 if(dark){const g=ctx.createRadialGradient(W*.2,0,0,W*.2,0,W*1.1);g.addColorStop(0,'#241a5a');g.addColorStop(.55,'#0F0C26');g.addColorStop(1,'#0A0918');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  const r=rng(state.seed+5);for(let i=0;i<420;i++){const x=r()*W,y=r()*H,s=r()<.06?2.4:r()*1.6+.5;ctx.fillStyle=`rgba(255,255,255,${(.3+r()*.7).toFixed(2)})`;ctx.beginPath();ctx.arc(x,y,s,0,6.283);ctx.fill()}}
 else{ctx.fillStyle='#FFFBF7';ctx.fillRect(0,0,W,H)}
 const ctxInfo={ctx,W,H,cx,dark};
 if(state.layout!=='chaos'){await drawOrdered(ctxInfo,state.layout==='spheres');return showMap(cv,theme)}
 const AS=640;
 await drawCenter(ctx,cx,cy,AS,dark);
 const rx=500,ry=740,pos=(i,deg,rho)=>{const t=(i*36+18+deg)*Math.PI/180;return[cx+rx*rho*Math.sin(t),cy-ry*rho*Math.cos(t)]};
 for(let i=0;i<10;i++){const ws=active(i).sort((a,b)=>b.star-a.star).map(w=>w.src);
  const put=async(src,deg,rho,w,hh)=>{try{const im=await loadImg(src),p=pos(i,deg,rho);
    if(dark){ctx.save();ctx.shadowColor='rgba(150,120,255,.45)';ctx.shadowBlur=28;ctx.fillStyle='#0B0A1A';ctx.beginPath();ctx.roundRect?ctx.roundRect(p[0]-w/2,p[1]-hh/2,w,hh,10):ctx.rect(p[0]-w/2,p[1]-hh/2,w,hh);ctx.fill();ctx.restore()}
    cover(ctx,im,p[0]-w/2,p[1]-hh/2,w,hh,10)}catch(e){}};
  if(ws[0])await put(ws[0],ws.length>1?-6:0,ws.length>1?0.86:0.9,150*1.15,190*1.15);
  if(ws[1])await put(ws[1],11,1.0,105*1.15,132*1.15)}
 showMap(cv,theme);
}
function showMap(cv,theme){
 const url=cv.toDataURL('image/png'),img=h('img',{alt:'Карта желаний'});img.src=url;
 const close=()=>{overlay.hidden=true;overlay.replaceChildren()};
 const other=theme==='dark'?'light':'dark';
 const row=h('div',{class:'row'},h('a',{class:'btn',href:url,download:'karta-zhelaniy.png'},'Скачать'),h('button',{class:'alt',onclick:close},'Закрыть'));
 const sw=h('button',{class:'alt',style:'max-width:360px',onclick:()=>{close();buildMap(other)}},other==='light'?'Светлая версия для печати':'Тёмная версия');
 overlay.replaceChildren(img,h('p',null,'Если не скачивается, нажми на картинку и удерживай, чтобы сохранить.'),row,sw);
 overlay.hidden=false;
}
window.addEventListener('hashchange',route);route();
/* запасной флаг в облаке Telegram: если локальное хранилище очистилось, знакомство повторно не показываем */
try{if(tg&&tg.CloudStorage&&!state.started)tg.CloudStorage.getItem('started',(err,v)=>{if(!err&&v==='1'&&!state.started){state.started=true;save();if(location.hash!=='#intro')route()}})}catch(e){}
})();
