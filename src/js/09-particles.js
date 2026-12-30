/* ---------- 粒子 ---------- */
function fxCount(n){
  const q = OPT.perf | 0;
  return Math.max(1, Math.round(n * (q === 0 ? 0.45 : (q === 1 ? 0.82 : 1))));
}
function spark(x,y,n,col,spd){
  for(let i=0;i<fxCount(n);i++){
    const a=rnd(0,TAU), v=rnd(80,300)*(spd||1);
    parts.push({t:'spark',x:x,y:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:rnd(0.14,0.34),max:0.34,col:col||'#ffd77a',size:rnd(2,4)});
  }
}
function smoke(x,y,n,col){
  for(let i=0;i<fxCount(n);i++){
    const a=rnd(0,TAU), v=rnd(12,80);
    parts.push({t:'smoke',x:x+rnd(-6,6),y:y+rnd(-6,6),vx:Math.cos(a)*v,vy:Math.sin(a)*v-24,
      life:rnd(0.4,0.9),max:0.9,col:col||'#5a5470',size:rnd(4,10)});
  }
}
function debris(x,y,n,col){
  for(let i=0;i<fxCount(n);i++){
    const a=rnd(0,TAU), v=rnd(60,240);
    parts.push({t:'deb',x:x,y:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:rnd(0.3,0.65),max:0.65,
      col:col,size:rnd(3,6),rot:rnd(0,TAU),rv:rnd(-9,9)});
  }
}
function ring(x,y,col,r0,r1,life){
  parts.push({t:'ring',x:x,y:y,life:life||0.4,max:life||0.4,col:col,r0:r0||2,r1:r1||52});
}
function updateParts(dt){
  for(let i=parts.length-1;i>=0;i--){
    const p=parts[i]; p.life-=dt;
    if(p.life<=0){ parts.splice(i,1); continue; }
    if(p.t==='ring') continue;
    p.x+=p.vx*dt; p.y+=p.vy*dt;
    if(p.t==='deb' || p.t==='casing'){ p.vy+=680*dt; p.vx*=0.98; p.rot+=p.rv*dt; }
    else { p.vx*=0.92; p.vy*=0.92; }
  }
}

