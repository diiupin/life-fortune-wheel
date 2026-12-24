/* Раскладки виш-листа. Одни и те же функции считают места и для экрана, и для листа A4.
   items: [{ar: ширина/высота картинки, weight: важность}], результат: [{x,y,w,h,rot}] в том же порядке. */

/* Мозаика: прямоугольник целиком делится на блоки, площадь блока пропорциональна важности.
   Перебираем варианты и берём тот, где картинки меньше всего обрезаются. */
function mosaic(items,w,h,gap,seed){
 if(!items.length)return[];
 let best=null,bestCost=Infinity;
 for(let t=0;t<90;t++){
  const r=rng(seed*131+t),out=[],weight=items.map(it=>(it.weight||1)*(it.weight>1?1:.75+r()*.6));
  const ids=items.map((_,i)=>i);for(let i=ids.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]]}
  const cut=(list,x,y,cw,ch)=>{
   if(list.length===1){out[list[0]]={x,y,w:cw,h:ch,rot:0};return}
   const sum=list.reduce((a,i)=>a+weight[i],0),goal=sum*(.35+r()*.3);let k=0,acc=0;
   do{acc+=weight[list[k]];k++}while(k<list.length-1&&acc+weight[list[k]]/2<goal);
   const share=acc/sum,a=list.slice(0,k),b=list.slice(k);
   if(cw*(.8+r()*.4)>ch){const aw=(cw-gap)*share;cut(a,x,y,aw,ch);cut(b,x+aw+gap,y,cw-gap-aw,ch)}
   else{const ah=(ch-gap)*share;cut(a,x,y,cw,ah);cut(b,x,y+ah+gap,cw,ch-gap-ah)}};
  cut(ids,0,0,w,h);
  const cost=out.reduce((s,b,i)=>s+Math.pow(Math.log(b.w/b.h/(items[i].ar||1)),2),0);
  if(cost<bestCost){bestCost=cost;best=out}}
 return best}

/* Высота мозаики на экране, чтобы блоки были примерно в половину ширины */
function mosaicHeight(items,w){
 if(items.length===1)return w/Math.max(.8,Math.min(1.6,items[0].ar||1));
 const unit=Math.pow(w/2,2)*1.15,sum=items.reduce((a,it)=>a+(it.weight||1),0);
 return Math.max(w*.6,sum*unit/w)}

/* Хаотично: карточки в две колонки со сдвигом, наклоном и лёгким наложением */
function scatter(items,w,seed){
 const r=rng(seed*57+3),cols=items.length===1?1:2,y=[10,34],tiles=items.map(it=>{
  const ar=Math.max(.7,Math.min(1.35,it.ar||1)),tw=w*(it.weight>1?.56:.44+r()*.07),th=tw/ar,c=cols===1?0:(y[0]<=y[1]?0:1);
  const cx=cols===1?w/2:w*(c?.74:.26)+(r()-.5)*w*.05;
  const t={x:Math.max(2,Math.min(w-tw-2,cx-tw/2)),y:y[c]+(r()-.5)*10,w:tw,h:th,rot:(r()-.5)*15};
  y[c]+=th*(.9+r()*.08);return t});
 return{tiles,height:Math.max(...tiles.map(t=>t.y+t.h),0)+20}}
