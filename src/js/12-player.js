/* ---------- 玩家 ---------- */
function hurtPlayer(dmg){
  if(REPLAY_TUT) return;
  if(P.inv>0) return;
  P.hp -= Math.max(1, dmg || 1) * (v48Mod('glass_cannon') ? 2 : 1); P.inv=1.8 + P.shield; P.flash=0.25;   // v48 玻璃大炮：受到伤害 ×2
  musicKick(0.32);
  addLight(P.x,P.y, 70, 0.26, 0);
  flashA=0.55;
  shake(8); hitstop=0.09;
  spark(P.x,P.y,18,'#ff9a6a',1.4);
  smoke(P.x,P.y,9,'#4a4058');
  if(P.bumper > 0){
    ring(P.x,P.y,'#8fd0ff',8,110,0.35);
    for(const e of enemies){
      const d = Math.hypot(e.x-P.x, e.y-P.y);
      if(d < 110){
        e.vx += (e.x-P.x)/(d||1)*260;
        e.vy += (e.y-P.y)/(d||1)*260;
        e.dirx = (e.x-P.x)/(d||1); e.diry = (e.y-P.y)/(d||1);
      }
    }
  }
  if(P.thorns > 0){
    ring(P.x,P.y,'#c2d0ff',6,90,0.3);
    for(const e of enemies.slice()){
      if(Math.hypot(e.x-P.x, e.y-P.y) < 90) hitEnemy(e, P.thorns, e.x, e.y);
    }
  }
  SFX.hurt();
  if(P.hp<=0) downed();
}

function downed(){
  if(S.lives > 0){
    S.lives--;
    revive();
  } else {
    gameOver();
  }
}

/* 复活：原地满血 + 3 秒无敌 + 清掉身边的敌方弹幕 */
function revive(){
  S._usedRevive = true;              // v46：「不复活」类成就判定
  P.hp = P.maxhp;
  P.inv = 3.2;
  P.flash = 0;
  P.cd = 0;
  let cleared = 0;
  for(const b of bullets){
    if(!b.friendly && Math.hypot(b.x-P.x, b.y-P.y) < 130){ b.dead = true; cleared++; }
  }
  for(const e of enemies){
    if(Math.hypot(e.x-P.x, e.y-P.y) < 90){
      e.vx += (e.x-P.x)*1.6; e.vy += (e.y-P.y)*1.6;
    }
  }
  ring(P.x,P.y,'#8fe3ff',8,150,0.62);
  ring(P.x,P.y,'#ffffff',4,90,0.34);
  spark(P.x,P.y,26,'#bfeeff',1.6);
  smoke(P.x,P.y,10,'#3a4a66');
  addLight(P.x,P.y, 150, 0.55, 1);
  flashA = 0.8; chroma = 1;
  shake(9); hitstop = 0.22;
  S.banner = 'REVIVE'; S.bannerT = 1.2;
  SFX.revive();
}
let chroma=0;

function gameOver(){
  S.mode='over';
  clearRunSave();                    // v46：每日局内部直接 return，不触碰普通续玩档
  explode(P.x,P.y,2.4,'#ffb060');
  shake(11); hitstop=0.25;
  S._usedRevive = true;              // v46：本局已死亡一次（普通模式「继续」后不再满足“不复活”）
  if(S.kind==='normal' && !S.isDaily){ // v48：仅标准局写 tincan.best / asc.best（每日/周常/无尽/连战不写）
    const hNow = clamp(S.heat|0, 0, V47_HEATMAX);
    if(hNow > 0){
      // v47：Heat 局最高分按档写 tincan.asc.best[h]，tincan.best 不被污染
      const hk = String(hNow);
      if((S.score|0) > (ASC.best[hk]|0)){ ASC.best[hk] = S.score|0; S._newBest = true; v47AscSave(); }
    } else if(S.score > S.best){ S.best=S.score; S._newBest = true; store('tincan.best', String(S.best)); }
  }
  v46OnRunOver(!!S.isDaily);         // v46：每日挑战结算 + 战绩 + 成就
}

let hbT = 0, dustT = 0;
function demoUpdate(dt){
  demoT += dt;
  if(S.mode==='cards'){
    if(demoT > 0.7){ demoT = 0; const r = cardRect(0); clickCard({x:r.x+r.w/2, y:r.y+r.h/2}); }
    return;
  }
  if(S.mode==='between'){
    if(demoT > 0.8){
      demoT = 0;
      const L = betweenLayout();
      // v47 波间事件：演示局优先点第一个可用的事件选项（无事件时仍点 btns[0]，与旧行为一致）
      let b = L.btns[0];
      if(L.evtBtns && L.evtBtns.length){ const eb = L.evtBtns.find(function(x){ return !x.disabled; }); if(eb) b = eb; }
      clickBetween({x:b.x+b.w/2, y:b.y+b.h/2});
    }
    return;
  }
  if(S.mode==='over'){
    if(demoT > 3){ demoT = 0; startGame(1); }
    return;
  }
  if(S.mode!=='play') return;
  let near=null, nd=1e9;
  for(const e of enemies){
    if(e.spawn>0) continue;
    const d=Math.hypot(e.x-P.x,e.y-P.y);
    if(d<nd){ nd=d; near=e; }
  }
  let danger=null, dd=1e9;
  for(const b of bullets){
    if(b.friendly) continue;
    const rx=P.x-b.x, ry=P.y-b.y, d=Math.hypot(rx,ry);
    if(d>120) continue;
    if(b.vx*rx+b.vy*ry<=0) continue;
    if(d<dd){ dd=d; danger=b; }
  }
  if(danger){
    const a=Math.atan2(P.y-danger.y, P.x-danger.x);
    demoDir.x=Math.cos(a+Math.PI/2); demoDir.y=Math.sin(a+Math.PI/2);
    if(Math.sin(demoT*4)>0){ demoDir.x=-demoDir.x; demoDir.y=-demoDir.y; }
  } else if(near){
    const ax=near.x-P.x, ay=near.y-P.y, d=Math.hypot(ax,ay)||1, ux=ax/d, uy=ay/d;
    if(d>190){ demoDir.x=ux; demoDir.y=uy; }
    else if(d<110){ demoDir.x=-ux; demoDir.y=-uy; }
    else { demoDir.x=-uy; demoDir.y=ux; }
  } else { demoDir.x=0; demoDir.y=0; }
  if(near){
    const lead = Math.hypot(near.x-P.x, near.y-P.y)/(P.bspd||600);
    demoTarget = {x: near.x+near.vx*lead, y: near.y+near.vy*lead};
  } else demoTarget = null;
}

function updatePlayer(dt){
  let dx=0, dy=0;
  if(keys[keyFor('left')]||keys['ArrowLeft'])  dx-=1;
  if(keys[keyFor('right')]||keys['ArrowRight']) dx+=1;
  if(keys[keyFor('up')]||keys['ArrowUp'])    dy-=1;
  if(keys[keyFor('down')]||keys['ArrowDown'])  dy+=1;
  if(PAD.mx || PAD.my){ dx=PAD.mx; dy=PAD.my; }   // v47.2：手柄移动（与 WASD 同一旋转路径）
  if(stick.left){ dx=stick.left.dx; dy=stick.left.dy; }
  if(demo){ dx=demoDir.x; dy=demoDir.y; }
  else {
    const rx = dx*COS_YAW + dy*SIN_YAW;
    const ry = -dx*SIN_YAW + dy*COS_YAW;
    dx = rx; dy = ry;
  }
  const m=Math.hypot(dx,dy);
  if(m>1){ dx/=m; dy/=m; }

  if(P.dashCd > 0) P.dashCd -= dt;
  const wet = tileAt(P.x,P.y)===WATER ? P.waterSpd : 1;
  if(P.dashT > 0){
    P.dashT -= dt;
    const kk = clamp(P.dashT/DASH_T, 0, 1);
    const boost = 1.4 + 2.2*kk;              // 起手快、尾段收
    P.vx = P.dashX * P.spd * boost;
    P.vy = P.dashY * P.spd * boost;
    moveEntity(P, P.vx*dt, P.vy*dt, 1);
    if(grnd() < 0.85){
      ghosts.push({x:P.x, y:P.y, ang:P.ang, life:0.22, max:0.22});
      if(ghosts.length > 14) ghosts.shift();
    }
  } else {
    const k = 1-Math.exp(-dt*11);
    P.vx = lerp(P.vx, dx*P.spd*wet, k);
    P.vy = lerp(P.vy, dy*P.spd*wet, k);
    moveEntity(P, P.vx*dt, P.vy*dt, 1);
  }

  const spd = Math.hypot(P.vx,P.vy);
  if(spd>20) P.ang = angLerp(P.ang, Math.atan2(P.vy,P.vx), 1-Math.exp(-dt*15));
  engineLevel(spd/(P.spd+1));

  let want = P.tang;
  if(demo && demoTarget){ want = Math.atan2(demoTarget.y-P.y, demoTarget.x-P.x); }
  else if(PAD.aim){ want = PAD.ang; }   // v47.2：右摇杆瞄准（世界角，已按 yaw 变换）；松开即回落鼠标
  else if(stick.right && (Math.abs(stick.right.dx)+Math.abs(stick.right.dy))>0.18){
    // v49.2：触屏右摇杆方向是屏幕系 → 与手柄 PAD.ang 同式按 YAW 转到世界系（原实现漏了 yaw 变换）
    const sdx = stick.right.dx, sdy = stick.right.dy;
    want = Math.atan2(-sdx * SIN_YAW + sdy * COS_YAW, sdx * COS_YAW + sdy * SIN_YAW);
  } else if(!touchMode){
    want = Math.atan2(mw.y-P.y, mw.x-P.x);
  }
  if(OPT.assist){
    let bestA=null, bestD=1e9;
    for(const e of enemies){
      if(e.spawn>0) continue;
      const dx=e.x-P.x, dy=e.y-P.y, d=Math.hypot(dx,dy);
      if(d>480) continue;
      const a=Math.atan2(dy,dx);
      const diff=Math.abs(((a-want+Math.PI*3)%TAU)-Math.PI);
      if(diff<0.40 && d<bestD){ bestD=d; bestA=a; }
    }
    if(bestA!==null) want = angLerp(want, bestA, 0.62);
  }
  P.tang = angLerp(P.tang, want, 1-Math.exp(-dt*24));

  if(P.inv>0) P.inv-=dt;
  if(P.flash>0) P.flash-=dt;
  P.cd -= dt;
  if(P.fireKick>0) P.fireKick-=dt;

  const firing = demo || mouse.down || keys[keyFor('fire')] || PAD.fire ||
    (stick.right && (Math.abs(stick.right.dx)+Math.abs(stick.right.dy))>0.35);
  if(firing && P.cd<=0){ P.cd = P.rate; shoot(); }

  if(P.hp===1){
    hbT -= dt;
    if(hbT<=0){ hbT = 1.05; beep(54,0.20,'sine',0.09,40); }
  } else hbT = 0;

  if(P.drone){
    P.droneT -= dt;
    if(P.droneT <= 0){
      P.droneT = 32;
      if(P.hp < P.maxhp){ P.hp++; ring(P.x,P.y,'#7fe0a8',4,34,0.4); SFX.pick(); }
    }
  }
  P.tread = (P.tread||0) + spd*dt*1.6;
  if(tileAt(P.x,P.y)===WATER && spd>40 && grnd()<0.10){
    parts.push({t:'ring',x:P.x+rnd(-8,8),y:P.y+rnd(-8,8),life:0.5,max:0.5,col:'#8fd0ff',r0:3,r1:26});
  }
  dustT -= dt;
  if(dustT <= 0){
    dustT = 0.35;
    parts.push({t:'dust', x:rnd(0,W), y:rnd(0,H), vx:rnd(-8,8), vy:rnd(-14,-3),
      life:rnd(2.2,3.6), max:3.6, col:'#8b7fb5', size:rnd(1,2.2)});
  }
  if(spd>80 && grnd()<0.4){
    parts.push({t:'smoke',x:P.x-Math.cos(P.ang)*12+rnd(-4,4),y:P.y-Math.sin(P.ang)*12+rnd(-3,3),
      vx:rnd(-16,16),vy:rnd(-16,16),life:0.35,max:0.35,col:'#3a3450',size:rnd(3,6)});
  }
}
