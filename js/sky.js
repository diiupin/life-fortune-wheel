/* Звёздное небо на фоне: мерцающие звёзды и падающие звёзды. В светлой теме и при «уменьшении движения» не анимируется. */
(function(){
 const cv=document.createElement('canvas');cv.id='sky';cv.setAttribute('aria-hidden','true');
 cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none';
 document.body.prepend(cv);
 const ctx=cv.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let W=0,H=0,stars=[],shoots=[],on=true,raf=0,nextShoot=3500,last=0;
 function size(){const d=Math.min(window.devicePixelRatio||1,1.5);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;ctx.setTransform(d,0,0,d,0,0);
  const n=Math.round(W*H/5200);stars=Array.from({length:n},()=>({x:Math.random()*W,y:Math.random()*H,r:Math.random()<.08?1.6:Math.random()*1+.3,ph:Math.random()*6.28,sp:.4+Math.random()*1.6,hue:Math.random()<.2?'200,220,255':Math.random()<.3?'255,226,200':'255,255,255'}));
  frame(performance.now(),true)}
 function frame(now,once){
  const dt=Math.min(64,now-last);last=now;ctx.clearRect(0,0,W,H);if(!on)return;
  const t=now/1000;
  for(const s of stars){const a=reduced?.7:.35+.65*(.5+.5*Math.sin(t*s.sp+s.ph));ctx.fillStyle=`rgba(${s.hue},${a.toFixed(3)})`;ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,6.283);ctx.fill()}
  if(!reduced){
   nextShoot-=dt;if(nextShoot<=0){nextShoot=4500+Math.random()*6000;const sx=W*(.25+Math.random()*.85),sy=Math.random()*H*.4,ang=Math.PI*(.72+Math.random()*.08);shoots.push({x:sx,y:sy,vx:Math.cos(ang)*900,vy:-Math.sin(ang)*-900*-1,life:0,max:900+Math.random()*400})}
   shoots=shoots.filter(s=>s.life<s.max);
   for(const s of shoots){s.life+=dt;s.x+=s.vx*dt/1000;s.y+=Math.abs(s.vy)*dt/1000*.55;const k=s.life/s.max,al=Math.sin(Math.PI*k);
    const L=120,g=ctx.createLinearGradient(s.x,s.y,s.x-s.vx/900*L,s.y-Math.abs(s.vy)/900*L*.55);
    g.addColorStop(0,`rgba(255,255,255,${al})`);g.addColorStop(1,'rgba(255,255,255,0)');ctx.strokeStyle=g;ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(s.x,s.y);ctx.lineTo(s.x-s.vx/900*L,s.y-Math.abs(s.vy)/900*L*.55);ctx.stroke()}}
  if(!once&&!reduced&&!document.hidden)raf=requestAnimationFrame(frame);
 }
 function loop(now){frame(now);}
 function start(){cancelAnimationFrame(raf);last=performance.now();if(reduced||!on){frame(last,true)}else raf=requestAnimationFrame(frame)}
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&on&&!reduced){cancelAnimationFrame(raf);last=performance.now();raf=requestAnimationFrame(frame)}});
 addEventListener('resize',()=>{size()});
 window.Sky={set(v){on=v;cv.style.display=v?'block':'none';start()}};
 size();start();
})();
