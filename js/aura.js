/* Сферы, палитры, аура (WebGL2 с анимацией, запасной статичный вариант) и колесо-диаграмма. */
const SPHERES=[
 {n:"Жизненная энергия",h:"Твоя внутренняя сила и тепло: сколько в тебе живого огня, интереса и сил. Без гонки за результатом."},
 {n:"Здоровье и тело",h:"Как ты чувствуешь своё тело: сон, движение, еда и забота о себе."},
 {n:"Любовь",h:"Близость, нежность и отношения, в которых тебе по-настоящему хорошо."},
 {n:"Семья",h:"Дом и родные: тепло, границы и поддержка."},
 {n:"Дружба",h:"Люди, рядом с которыми ты можешь быть собой."},
 {n:"Дело и призвание",h:"Занятие, которое тебе откликается, а не то, что «надо»."},
 {n:"Деньги",h:"Ощущение опоры и изобилия: сколько у тебя свободы выбирать."},
 {n:"Творчество",h:"Всё, что ты создаёшь и выражаешь просто потому, что хочется."},
 {n:"Отдых и радость",h:"Время для удовольствия, лени и красоты без чувства вины."},
 {n:"Внутренний мир",h:"Ощущение себя: покой, смысл и доверие к себе."}
];
/* Цвета идут по кругу плавной цепочкой, поэтому смешение не даёт грязи. */
const PALETTES=[
 {n:"Закат",c:["#FB4D00","#FF8A5C","#E07A9A","#FAC9D1","#CDB8E6","#9FB4E8","#9CC7EE","#BFE0F7","#FDE3D6","#FFB38A"]},
 {n:"Северное сияние",c:["#3DFFB0","#2EE6C8","#3AC8F0","#4D9BFF","#7A7DFF","#A66BFF","#D26BFF","#9BA8FF","#7DF0D0","#B8FFE0"]},
 {n:"Лунный шёлк",c:["#E9E4FF","#CDB8E6","#A99BF0","#8BA7F5","#9CC7EE","#C8E6FA","#F2E8FF","#D9B8F0","#B9A2F2","#F7F0FF"]},
 {n:"Рассвет",c:["#FFC24D","#FF9A3D","#FF6B4A","#F0507A","#FF8FB1","#FFC0D0","#FFD9A8","#FFE9B8","#FFB07A","#FF7F6B"]},
 {n:"Ягодная ночь",c:["#FF4FA3","#E03DD0","#B04DFF","#7A5CFF","#5B7CFF","#4FA8FF","#8A7CFF","#C66BFF","#FF6BC2","#FF9AD8"]}
];
const s2l=c=>{c/=255;return c<=0.04045?c/12.92:Math.pow((c+0.055)/1.055,2.4)};
const l2s=c=>{c=c<=0.0031308?12.92*c:1.055*Math.pow(c,1/2.4)-0.055;return Math.max(0,Math.min(1,c))*255};
function toLab(hex){const r=s2l(parseInt(hex.slice(1,3),16)),g=s2l(parseInt(hex.slice(3,5),16)),b=s2l(parseInt(hex.slice(5,7),16));
 const l=Math.cbrt(0.4122214708*r+0.5363325363*g+0.0514459929*b),m=Math.cbrt(0.2119034982*r+0.6806995451*g+0.1073969566*b),s=Math.cbrt(0.0883024619*r+0.2817188376*g+0.6299787005*b);
 return [0.2104542553*l+0.7936177850*m-0.0040720468*s,1.9779984951*l-2.4285922050*m+0.4505937099*s,0.0259040371*l+0.7827717662*m-0.8086757660*s]}
function fromLab(L,a,b){const l=Math.pow(L+0.3963377774*a+0.2158037573*b,3),m=Math.pow(L-0.1055613458*a-0.0638541728*b,3),s=Math.pow(L-0.0894841775*a-1.2914855480*b,3);
 return [l2s(4.0767416621*l-3.3077115913*m+0.2309699292*s),l2s(-1.2684380046*l+2.6097574011*m-0.3413193965*s),l2s(-0.0041960863*l-0.7034186147*m+1.7076147010*s)]}
function paletteLab(pi,hue){return PALETTES[pi].c.map(h=>{const l=toLab(h);if(!hue)return l;const a=hue*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a);return[l[0],l[1]*ca-l[2]*sa,l[1]*sa+l[2]*ca]})}
const labHex=l=>'#'+fromLab(l[0],l[1],l[2]).map(x=>Math.round(x).toString(16).padStart(2,'0')).join('');
const paletteHex=(pi,hue)=>paletteLab(pi,hue).map(labHex);
const ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
function cr(arr,t){const i=Math.floor(t),f=t-i,p0=arr[(i+9)%10],p1=arr[i%10],p2=arr[(i+1)%10],p3=arr[(i+2)%10];
 return 0.5*(2*p1+(-p0+p2)*f+(2*p0-5*p1+4*p2-p3)*f*f+(-p0+3*p1-3*p2+p3)*f*f*f)}
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function auraParams(vals,labs,seed){
 const r=rng(seed*977+Math.round(vals.reduce((a,b)=>a+b,0)*2));const ph=[r()*6.28,r()*6.28,r()*6.28,r()*6.28];
 let ws=0,av=[0,0,0];vals.forEach((w,i)=>{ws+=w;for(let j=0;j<3;j++)av[j]+=labs[i][j]*w});av=av.map(x=>x/(ws||1));return{ph,av}}

/* Статичная аура с прозрачным фоном (для карты и запасного режима) */
function drawAuraStatic(canvas,vals,labs,seed,dark){
 const N=canvas.width,ctx=canvas.getContext('2d'),{ph,av}=auraParams(vals,labs,seed),gr=rng(seed+11);
 const img=ctx.createImageData(N,N),d=img.data;
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const dx=((x+0.5)/N*2-1)*0.98,dy=((y+0.5)/N*2-1)*0.98,rr=Math.hypot(dx,dy),th=Math.atan2(dy,dx);
  let u=((th+Math.PI/2)/(2*Math.PI)*10+10)%10,t=u-0.5;if(t<0)t+=10;
  const v=Math.max(0,cr(vals,t));
  const R=0.26+0.7*(v/10)+0.03*(Math.sin(3*th+ph[0])+0.6*Math.sin(5*th+ph[1])+0.4*Math.sin(8*th+ph[2]));
  const s=rr/R,a=1-ss(0.62,1.15,s),o=(y*N+x)*4;
  if(a<=0.002){d[o+3]=0;continue}
  const ci=Math.floor(t)%10,f=ss(0,1,t-Math.floor(t)),A=labs[ci],B=labs[(ci+1)%10],k=ss(0,0.55,s);
  let L=av[0]+(A[0]+(B[0]-A[0])*f-av[0])*k,aa=av[1]+(A[1]+(B[1]-A[1])*f-av[1])*k,bb=av[2]+(A[2]+(B[2]-A[2])*f-av[2])*k;
  const glow=Math.pow(Math.max(0,1-s),2)*((dark?0.3:0.55)+0.1*Math.sin(2*th+ph[3]));
  L=L+glow*(0.985-L);aa*=1-glow*0.55;bb*=1-glow*0.55;
  const edge=1+0.18*ss(0.55,1,s)+(dark?0.16:0);aa*=edge;bb*=edge;
  const c=fromLab(L,aa,bb),n=(gr()-0.5)*5;
  d[o]=c[0]+n;d[o+1]=c[1]+n;d[o+2]=c[2]+n;d[o+3]=a*255}
 ctx.putImageData(img,0,0);
}

/* Живая аура на WebGL2: форма дышит, цвета медленно перетекают, внутри мерцает звёздная пыль */
const VS=`#version 300 es
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}`;
const FS=`#version 300 es
precision highp float;
uniform vec2 uRes;uniform float uT;uniform float uV[10];uniform vec3 uC[10];uniform vec3 uAv;uniform vec4 uPh;uniform float uDark;
out vec4 o;
const float PI=3.14159265;
float cr(float t){int i=int(floor(t));float f=t-floor(t);float p0=uV[(i+9)%10],p1=uV[i%10],p2=uV[(i+1)%10],p3=uV[(i+2)%10];return .5*(2.*p1+(-p0+p2)*f+(2.*p0-5.*p1+4.*p2-p3)*f*f+(-p0+3.*p1-3.*p2+p3)*f*f*f);}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 lab2rgb(vec3 c){float l_=c.x+.3963377774*c.y+.2158037573*c.z,m_=c.x-.1055613458*c.y-.0638541728*c.z,s_=c.x-.0894841775*c.y-1.2914855480*c.z;float l=l_*l_*l_,m=m_*m_*m_,s=s_*s_*s_;
 vec3 r=clamp(vec3(4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.7076147010*s),0.,1.);
 return mix(r*12.92,1.055*pow(r,vec3(1./2.4))-.055,step(.0031308,r));}
void main(){
 vec2 uv=(gl_FragCoord.xy/uRes)*2.-1.;uv*=.98;float dx=uv.x,dy=-uv.y;float rr=length(uv),th=atan(dy,dx);
 float u=mod((th+PI/2.)/(2.*PI)*10.+10.,10.);float t=u-.5;if(t<0.)t+=10.;
 float v=max(0.,cr(t));
 float R=(.26+.7*(v/10.)+.03*(sin(3.*th+uPh.x+uT*.5)+.6*sin(5.*th+uPh.y-uT*.4)+.4*sin(8.*th+uPh.z+uT*.7)))*(1.+.02*sin(uT*.8));
 float s=rr/R;float a=1.-smoothstep(.62,1.15,s);
 if(a<.002){o=vec4(0.);return;}
 float tc=mod(t-uT*.1+10.,10.);int ci=int(floor(tc));float f=smoothstep(0.,1.,tc-floor(tc));
 vec3 A=uC[ci],B=uC[(ci+1)%10];float k=smoothstep(0.,.55,s);
 vec3 col=mix(uAv,mix(A,B,f),k);
 float glow=pow(max(0.,1.-s),2.)*(mix(.55,.3,uDark)+.1*sin(2.*th+uPh.w+uT*.6)+.07*sin(uT*1.1));
 col.x+=glow*(.985-col.x);col.yz*=1.-glow*.55;col.yz*=1.+.18*smoothstep(.55,1.,s)+.16*uDark;
 vec3 rgb=lab2rgb(col);
 vec2 g=uv*34.;vec2 id=floor(g);float hh=h21(id);
 if(hh>.9){vec2 c=fract(g)-.5;float d=length(c-(vec2(h21(id+3.1),h21(id+7.7))-.5)*.5);float tw=.5+.5*sin(uT*(1.+hh*3.)+hh*60.);rgb+=vec3(1.)*smoothstep(.1,0.,d)*tw*.9;}
 rgb+=(h21(gl_FragCoord.xy+fract(uT))-.5)*.012;
 rgb=clamp(rgb,0.,1.);o=vec4(rgb*a,a);}`;

function createAura(size,reduced){
 const dpr=Math.min(window.devicePixelRatio||1,2),px=Math.round(size*dpr);
 const mk=()=>{const c=document.createElement('canvas');c.width=c.height=px;c.style.width=c.style.height=size+'px';c.setAttribute('role','img');c.setAttribute('aria-label','Твоя аура');return c};
 let cv=mk(),gl=null;
 try{gl=cv.getContext('webgl2',{premultipliedAlpha:true,alpha:true,antialias:false})}catch(e){}
 let prog=null,loc={};
 if(gl){try{
  const sh=(t,src)=>{const s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s};
  prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog));
  ['uRes','uT','uV','uC','uAv','uPh','uDark'].forEach(n=>loc[n]=gl.getUniformLocation(prog,n));
 }catch(e){console.warn('WebGL aura off',e);gl=null}}
 let data=null,raf=0,t0=performance.now(),dead=false;
 const draw=now=>{
  if(!data||dead)return;
  if(gl){gl.viewport(0,0,px,px);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(prog);
   gl.uniform2f(loc.uRes,px,px);gl.uniform1f(loc.uT,reduced?0:(now-t0)/1000);
   gl.uniform1fv(loc.uV,data.vals);gl.uniform3fv(loc.uC,data.flat);gl.uniform3fv(loc.uAv,data.av);gl.uniform4fv(loc.uPh,data.ph);gl.uniform1f(loc.uDark,data.dark?1:0);
   gl.drawArrays(gl.TRIANGLES,0,3)}
 };
 const loop=now=>{if(dead)return;if(!document.hidden)draw(now);raf=requestAnimationFrame(loop)};
 const api={
  el:cv,
  update(vals,labs,seed,dark){
   const p=auraParams(vals,labs,seed);data={dark,vals:Float32Array.from(vals),flat:Float32Array.from(labs.flat()),av:Float32Array.from(p.av),ph:Float32Array.from(p.ph),rawVals:vals,labs,seed};
   if(gl){if(reduced)draw(0);else if(!raf)raf=requestAnimationFrame(loop)}
   else{drawAuraStatic(cv,vals,labs,seed,dark)}
  },
  dispose(){dead=true;cancelAnimationFrame(raf);try{const x=gl&&gl.getExtension('WEBGL_lose_context');x&&x.loseContext()}catch(e){}}
 };
 if(!gl){/* запасной режим: 2D-холст */cv=mk();api.el=cv}
 return api;
}

/* Колесо: лепестки «сейчас» и пунктир «как хочу». Возвращает SVG-строку. */
function wheelSVG(now,want,size,colors,dark){
 const c=size/2,R=size*0.43,n=10,track=dark?'#2B2748':'#EADFD3',dash=dark?'#B7ABCB':'#8A6F65',bg=dark?'#0B0A1A':'#FFFBF7';
 const pt=(r,a)=>[c+r*Math.cos(a),c+r*Math.sin(a)];
 const sec=(r,a0,a1,ri)=>{const p0=pt(r,a0),p1=pt(r,a1),p2=pt(ri,a1),p3=pt(ri,a0);return `M${p3[0].toFixed(1)},${p3[1].toFixed(1)} L${p0[0].toFixed(1)},${p0[1].toFixed(1)} A${r},${r} 0 0 1 ${p1[0].toFixed(1)},${p1[1].toFixed(1)} L${p2[0].toFixed(1)},${p2[1].toFixed(1)} A${ri},${ri} 0 0 0 ${p3[0].toFixed(1)},${p3[1].toFixed(1)}Z`};
 let s=`<svg role="img" aria-label="Колесо жизненной фортуны" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">`;
 [0.33,0.66,1].forEach(k=>s+=`<circle cx="${c}" cy="${c}" r="${R*k}" fill="none" stroke="${track}"/>`);
 colors.forEach((col,i)=>{const a0=-Math.PI/2+i*2*Math.PI/n+0.012,a1=-Math.PI/2+(i+1)*2*Math.PI/n-0.012,ri=R*0.14;
  if(want)s+=`<path d="${sec(R*Math.max(want[i],0.3)/10,a0,a1,ri)}" fill="none" stroke="${dash}" stroke-width="1.2" stroke-dasharray="3 3"/>`;
  s+=`<path d="${sec(R*Math.max(now[i],0.3)/10,a0,a1,ri)}" fill="${col}" fill-opacity="1"/>`});
 s+=`<circle cx="${c}" cy="${c}" r="${R*0.14}" fill="${bg}" stroke="${dash}"/></svg>`;return s;
}
