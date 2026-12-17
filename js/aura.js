/* Палитра и рисование ауры / колеса. Без зависимостей. */
const SPHERES=[
 {n:"Жизненная энергия",c:"#FB4D00",h:"Твоя внутренняя сила и тепло: сколько в тебе живого огня, интереса и сил. Без гонки за результатом."},
 {n:"Здоровье и тело",c:"#FF8A5C",h:"Как ты чувствуешь своё тело: сон, движение, еда и забота о себе."},
 {n:"Любовь",c:"#E07A9A",h:"Близость, нежность и отношения, в которых тебе по-настоящему хорошо."},
 {n:"Семья",c:"#FAC9D1",h:"Дом и родные: тепло, границы и поддержка."},
 {n:"Дружба",c:"#CDB8E6",h:"Люди, рядом с которыми ты можешь быть собой."},
 {n:"Дело и призвание",c:"#9FB4E8",h:"Занятие, которое тебе откликается, а не то, что «надо»."},
 {n:"Деньги",c:"#9CC7EE",h:"Ощущение опоры и изобилия: сколько у тебя свободы выбирать."},
 {n:"Творчество",c:"#BFE0F7",h:"Всё, что ты создаёшь и выражаешь просто потому, что хочется."},
 {n:"Отдых и радость",c:"#FDE3D6",h:"Время для удовольствия, лени и красоты без чувства вины."},
 {n:"Внутренний мир",c:"#FFB38A",h:"Ощущение себя: покой, смысл и доверие к себе."}
];
const BG=[255,251,247];
const s2l=c=>{c/=255;return c<=0.04045?c/12.92:Math.pow((c+0.055)/1.055,2.4)};
const l2s=c=>{c=c<=0.0031308?12.92*c:1.055*Math.pow(c,1/2.4)-0.055;return Math.max(0,Math.min(1,c))*255};
function toLab(hex){const r=s2l(parseInt(hex.slice(1,3),16)),g=s2l(parseInt(hex.slice(3,5),16)),b=s2l(parseInt(hex.slice(5,7),16));
 const l=Math.cbrt(0.4122214708*r+0.5363325363*g+0.0514459929*b),m=Math.cbrt(0.2119034982*r+0.6806995451*g+0.1073969566*b),s=Math.cbrt(0.0883024619*r+0.2817188376*g+0.6299787005*b);
 return [0.2104542553*l+0.7936177850*m-0.0040720468*s,1.9779984951*l-2.4285922050*m+0.4505937099*s,0.0259040371*l+0.7827717662*m-0.8086757660*s]}
function fromLab(L,a,b){const l=Math.pow(L+0.3963377774*a+0.2158037573*b,3),m=Math.pow(L-0.1055613458*a-0.0638541728*b,3),s=Math.pow(L-0.0894841775*a-1.2914855480*b,3);
 return [l2s(4.0767416621*l-3.3077115913*m+0.2309699292*s),l2s(-1.2684380046*l+2.6097574011*m-0.3413193965*s),l2s(-0.0041960863*l-0.7034186147*m+1.7076147010*s)]}
const LAB=SPHERES.map(s=>toLab(s.c));
const ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
function cr(arr,t){const i=Math.floor(t),f=t-i,p0=arr[(i+9)%10],p1=arr[i%10],p2=arr[(i+1)%10],p3=arr[(i+2)%10];
 return 0.5*(2*p1+(-p0+p2)*f+(2*p0-5*p1+4*p2-p3)*f*f+(-p0+3*p1-3*p2+p3)*f*f*f)}
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

/* Аура: гладкое пятно, цвета смешиваются в OKLab, поэтому без грязи. */
function drawAura(canvas,vals,seed){
 const N=canvas.width,ctx=canvas.getContext('2d');
 const r=rng(seed*977+Math.round(vals.reduce((a,b)=>a+b,0)*2)),gr=rng(seed+11);
 const ph=[r()*6.28,r()*6.28,r()*6.28,r()*6.28];
 const img=ctx.createImageData(N,N),d=img.data;
 let ws=0,AV=[0,0,0];vals.forEach((w,i)=>{ws+=w;for(let j=0;j<3;j++)AV[j]+=LAB[i][j]*w});AV=AV.map(x=>x/(ws||1));
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const dx=(x+0.5)/N*2-1,dy=(y+0.5)/N*2-1,rr=Math.hypot(dx,dy),th=Math.atan2(dy,dx);
  let u=((th+Math.PI/2)/(2*Math.PI)*10+10)%10,t=u-0.5;if(t<0)t+=10;
  const v=Math.max(0,cr(vals,t));
  const R=0.2+0.72*(v/10)+0.03*(Math.sin(3*th+ph[0])+0.6*Math.sin(5*th+ph[1])+0.4*Math.sin(8*th+ph[2]));
  const s=rr/R,a=1-ss(0.62,1.15,s),o=(y*N+x)*4;
  if(a<=0.002){d[o]=BG[0];d[o+1]=BG[1];d[o+2]=BG[2];d[o+3]=255;continue}
  const ci=Math.floor(t)%10,f=ss(0,1,t-Math.floor(t)),A=LAB[ci],B=LAB[(ci+1)%10],k=ss(0,0.55,s);
  let L=AV[0]+(A[0]+(B[0]-A[0])*f-AV[0])*k,aa=AV[1]+(A[1]+(B[1]-A[1])*f-AV[1])*k,bb=AV[2]+(A[2]+(B[2]-A[2])*f-AV[2])*k;
  const glow=Math.pow(Math.max(0,1-s),2)*(0.55+0.1*Math.sin(2*th+ph[3]));
  L=L+glow*(0.985-L);aa*=1-glow*0.55;bb*=1-glow*0.55;
  const edge=1+0.18*ss(0.55,1,s);aa*=edge;bb*=edge;
  const c=fromLab(L,aa,bb),n=(gr()-0.5)*5*a;
  d[o]=BG[0]*(1-a)+c[0]*a+n;d[o+1]=BG[1]*(1-a)+c[1]*a+n;d[o+2]=BG[2]*(1-a)+c[2]*a+n;d[o+3]=255}
 ctx.putImageData(img,0,0);
}

/* Колесо: лепестки «сейчас» и пунктир «как хочу». Возвращает SVG-строку. */
function wheelSVG(now,want,size){
 const c=size/2,R=size*0.43,n=10;
 const pt=(r,a)=>[c+r*Math.cos(a),c+r*Math.sin(a)];
 const sec=(r,a0,a1,ri)=>{const p0=pt(r,a0),p1=pt(r,a1),p2=pt(ri,a1),p3=pt(ri,a0);return `M${p3[0].toFixed(1)},${p3[1].toFixed(1)} L${p0[0].toFixed(1)},${p0[1].toFixed(1)} A${r},${r} 0 0 1 ${p1[0].toFixed(1)},${p1[1].toFixed(1)} L${p2[0].toFixed(1)},${p2[1].toFixed(1)} A${ri},${ri} 0 0 0 ${p3[0].toFixed(1)},${p3[1].toFixed(1)}Z`};
 let s=`<svg role="img" aria-label="Колесо жизненной фортуны" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">`;
 [0.33,0.66,1].forEach(k=>s+=`<circle cx="${c}" cy="${c}" r="${R*k}" fill="none" stroke="#EADFD3"/>`);
 SPHERES.forEach((sp,i)=>{const a0=-Math.PI/2+i*2*Math.PI/n+0.012,a1=-Math.PI/2+(i+1)*2*Math.PI/n-0.012,ri=R*0.14;
  if(want)s+=`<path d="${sec(R*Math.max(want[i],0.3)/10,a0,a1,ri)}" fill="none" stroke="#8A6F65" stroke-width="1.2" stroke-dasharray="3 3"/>`;
  s+=`<path d="${sec(R*Math.max(now[i],0.3)/10,a0,a1,ri)}" fill="${sp.c}" fill-opacity=".92"/>`});
 s+=`<circle cx="${c}" cy="${c}" r="${R*0.14}" fill="#FFFBF7" stroke="#8A6F65"/></svg>`;return s;
}
