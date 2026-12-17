/* Колесо жизненной фортуны: мини-приложение Telegram. Данные хранятся на устройстве пользователя. */
(function(){
const tg=window.Telegram&&window.Telegram.WebApp;
const KEY='lfw:v1';
const app=document.getElementById('app'),overlay=document.getElementById('overlay');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let state=load(),aura=null,cleanups=[];
try{history.scrollRestoration='manual'}catch(e){}
const toTop=()=>{window.scrollTo(0,0);document.documentElement.scrollTop=0;document.body.scrollTop=0};

function fresh(){return{now:Array(10).fill(5),want:Array(10).fill(8),wishes:Array.from({length:10},()=>[]),notes:Array(10).fill(''),seed:7,view:'aura',started:false,theme:'dark',palette:0,hue:0}}
function load(){try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.now&&s.now.length===10)return Object.assign(fresh(),s)}catch(e){}return fresh()}
let saveT,saveWarned=false;
function save(){clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){if(!saveWarned){saveWarned=true;toast('Не хватило места на устройстве: удали часть картинок')}}},250)}
function toast(t){const d=document.createElement('div');d.textContent=t;d.setAttribute('role','status');d.style.cssText='position:fixed;left:16px;right:16px;bottom:24px;background:#F6F0FA;color:#0B0A1A;padding:14px 16px;border-radius:14px;font-size:14px;z-index:20;text-align:center';document.body.appendChild(d);setTimeout(()=>d.remove(),3500)}
function h(tag,attrs,...kids){const e=document.createElement(tag);for(const k in attrs||{}){if(k==='class')e.className=attrs[k];else if(k.startsWith('on'))e.addEventListener(k.slice(2),attrs[k]);else e.setAttribute(k,attrs[k])}kids.flat().forEach(c=>e.append(c&&c.nodeType?c:document.createTextNode(c==null?'':c)));return e}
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
function setBack(on){if(!tg||!tg.BackButton)return;try{tg.BackButton.offClick(goWheel);if(on){tg.BackButton.onClick(goWheel);tg.BackButton.show()}else tg.BackButton.hide()}catch(e){}}
function goWheel(){location.hash='#wheel'}
function markStarted(){state.started=true;save();try{tg&&tg.CloudStorage&&tg.CloudStorage.setItem('started','1')}catch(e){}}

/* Экраны */
function route(){
 if(aura){aura.dispose();aura=null}
 cleanups.forEach(f=>f());cleanups=[];
 const hash=location.hash.replace('#','');
 app.replaceChildren();toTop();requestAnimationFrame(toTop);setTimeout(toTop,60);
 if(hash==='intro'){setBack(false);return intro()}
 if(/^s\d$/.test(hash)){setBack(true);return sphere(+hash[1])}
 setBack(false);
 if(hash==='wheel'||(state.started&&!/^(s\d|wheel|intro)$/.test(hash)))return wheel();
 return intro();
}
const SLIDES=[
 {t:'колесо жизненной фортуны',p:['Внутри каждой из нас дремлет древняя сила. Посмотри на свою жизнь целиком и собери карту желаний.']},
 {t:'как это устроено',p:['Десять сфер твоей жизни. Среди них жизненная энергия: она про твои силы и тепло, а не про достижения и «надо».','Для каждой сферы отметь, как есть сейчас и как тебе хотелось бы. Здесь нет правильных ответов и нормы, на которую нужно равняться.']},
 {t:'аура и колесо',p:['Оценки собираются в твою ауру: чем больше сил в сфере, тем дальше она тянется. Это ты, и у твоей ауры свой узор.','Переключайся между аурой и колесом-диаграммой, выбирай палитру и сдвигай оттенок.']},
 {t:'карта желаний',p:['В каждой сфере добавляй картинки того, чего тебе хочется, и пиши, что для тебя важно.','Всё собирается на одном листе: аура в центре, желания вокруг. Его можно сохранить и распечатать. Данные остаются только на твоём устройстве.']}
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
 const size=Math.min(440,innerWidth-8);
 const viz=h('div',{class:'viz'}),list=h('div',{class:'list'}),pal=h('div',{class:'pal'});
 const drawViz=()=>{
  if(aura){aura.dispose();aura=null}viz.replaceChildren();
  if(state.view==='aura'){aura=createAura(size,reduced);viz.append(aura.el);aura.update(state.now,labs(),state.seed,state.theme!=='light')}
  else{viz.innerHTML=wheelSVG(state.now,state.want,size,cols(),state.theme!=='light')}};
 const paintList=()=>{const c=cols();list.replaceChildren(...SPHERES.map((sp,i)=>h('button',{onclick:()=>{location.hash='#s'+i}},
  h('span',{class:'l'},h('span',{class:'d',style:'background:'+c[i]+';color:'+c[i]}),sp.n),
  h('span',{class:'s'},fmt(state.now[i])+' → '+fmt(state.want[i])+(state.wishes[i].length?' · '+state.wishes[i].length+' фото':'')))))};
 const seg=h('div',{class:'seg',role:'group','aria-label':'Вид'});
 const mk=(v,t)=>h('button',{'aria-pressed':String(state.view===v),onclick:()=>{state.view=v;save();seg.replaceChildren(mk('aura','аура'),mk('wheel','колесо'));drawViz()}},t);
 seg.append(mk('aura','аура'),mk('wheel','колесо'));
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
 let reset=false;const rb=h('button',{class:'text',onclick:()=>{if(!reset){reset=true;rb.textContent='Точно удалить всё? Нажми ещё раз';return}const th2=state.theme;state=fresh();state.theme=th2;state.started=false;try{localStorage.setItem(KEY,JSON.stringify(state));tg&&tg.CloudStorage&&tg.CloudStorage.removeItem('started')}catch(e){}if(location.hash==='#intro')route();else location.hash='#intro'}},'Начать заново');
 const tb=h('button',{class:'text',onclick:()=>{state.theme=state.theme==='light'?'dark':'light';save();applyTheme();tb.textContent=state.theme==='light'?'тёмная тема':'светлая тема';drawViz();paintList()}},state.theme==='light'?'тёмная тема':'светлая тема');
 app.append(h('div',{class:'screen'},
  h('div',{class:'head'},h('h2',null,'моё колесо'),tb),seg,viz,
  h('div',{style:'display:flex;justify-content:center'},shuf),pal,list,
  h('button',{onclick:()=>buildMap(state.theme==='light'?'light':'dark')},'Собрать карту желаний'),
  h('div',{style:'display:flex;justify-content:center;gap:8px'},h('button',{class:'text',onclick:()=>{location.hash='#intro'}},'Как это работает'),rb)));
 paintPal();paintList();drawViz();
}
function sphere(i){
 const sp=SPHERES[i],color=cols()[i];
 const slider=(key,label)=>{
  const out=h('b',null,fmt(state[key][i])),inp=h('input',{type:'range',min:0,max:10,step:0.5,value:state[key][i],id:'r-'+key,style:'--c:'+color});
  const paint=()=>inp.style.setProperty('--p',(inp.value/10*100)+'%');paint();
  inp.addEventListener('input',()=>{state[key][i]=+inp.value;out.textContent=fmt(inp.value);paint();save()});
  inp.addEventListener('change',buzz);
  return h('div',{class:'field'},h('label',{for:'r-'+key},label,out),inp)};
 const grid=h('div',{class:'wishes'});
 const fill=()=>{grid.replaceChildren();
  state.wishes[i].forEach((src,k)=>{const im=h('img',{alt:'Желание '+(k+1)});im.src=src;
   grid.append(h('div',{class:'wish'},im,h('button',{'aria-label':'Удалить картинку',onclick:()=>{state.wishes[i].splice(k,1);save();fill()}},'×')))});
  const inp=h('input',{type:'file',accept:'image/*',multiple:'multiple'});
  inp.addEventListener('change',async()=>{for(const f of inp.files){try{state.wishes[i].push(await compress(f))}catch(e){toast('Не получилось открыть картинку')}}save();fill()});
  grid.append(h('label',{class:'add','aria-label':'Добавить картинки'},'+',inp))};
 fill();
 const ta=h('textarea',{placeholder:'Что здесь для меня важно? Чего хочу?','aria-label':'Заметка'});ta.value=state.notes[i];
 ta.addEventListener('input',()=>{state.notes[i]=ta.value;save()});
 app.append(h('div',{class:'screen'},
  h('div',{class:'top'},h('button',{class:'back',onclick:goWheel},'← колесо')),
  h('h2',null,sp.n.toLowerCase()),h('p',{class:'mute small'},sp.h),
  slider('now','Сейчас'),slider('want','Как хочу'),ta,
  h('div',{class:'field'},h('label',null,'Карта желаний'),grid),
  h('div',{class:'spacer'}),h('button',{onclick:goWheel},'Готово')));
}
function compress(file){return new Promise((res,rej)=>{const u=URL.createObjectURL(file),im=new Image();
 im.onload=()=>{const m=520,k=Math.min(1,m/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);
  c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',0.8))};
 im.onerror=()=>{URL.revokeObjectURL(u);rej()};im.src=u})}

/* Печатная карта: A4, 1240×1754 */
const loadImg=src=>new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=rej;im.src=src});
function cover(ctx,im,x,y,w,hh,r){ctx.save();ctx.beginPath();ctx.roundRect?ctx.roundRect(x,y,w,hh,r):ctx.rect(x,y,w,hh);ctx.clip();
 const k=Math.max(w/im.width,hh/im.height),dw=im.width*k,dh=im.height*k;ctx.drawImage(im,x+(w-dw)/2,y+(hh-dh)/2,dw,dh);ctx.restore()}
async function buildMap(theme){
 const dark=theme==='dark',W=1240,H=1754,cx=W/2,cy=H/2,cv=document.createElement('canvas');cv.width=W;cv.height=H;
 const ctx=cv.getContext('2d');
 if(dark){const g=ctx.createRadialGradient(W*.2,0,0,W*.2,0,W*1.1);g.addColorStop(0,'#241a5a');g.addColorStop(.55,'#0F0C26');g.addColorStop(1,'#0A0918');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  const r=rng(state.seed+5);for(let i=0;i<420;i++){const x=r()*W,y=r()*H,s=r()<.06?2.4:r()*1.6+.5;ctx.fillStyle=`rgba(255,255,255,${(.3+r()*.7).toFixed(2)})`;ctx.beginPath();ctx.arc(x,y,s,0,6.283);ctx.fill()}}
 else{ctx.fillStyle='#FFFBF7';ctx.fillRect(0,0,W,H)}
 const AS=640;
 if(state.view==='aura'){const a=document.createElement('canvas');a.width=a.height=560;drawAuraStatic(a,state.now,labs(),state.seed,dark);ctx.drawImage(a,cx-AS/2,cy-AS/2,AS,AS)}
 else{const svg=wheelSVG(state.now,state.want,520,cols(),dark),im=await loadImg('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg));ctx.drawImage(im,cx-AS/2,cy-AS/2,AS,AS)}
 const rx=500,ry=740,pos=(i,deg,rho)=>{const t=(i*36+18+deg)*Math.PI/180;return[cx+rx*rho*Math.sin(t),cy-ry*rho*Math.cos(t)]};
 for(let i=0;i<10;i++){const ws=state.wishes[i];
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
