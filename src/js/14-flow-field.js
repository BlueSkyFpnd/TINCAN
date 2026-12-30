/* ---------- 流场寻路：8 方向 Dijkstra（水格加代价，禁止穿墙角） ---------- */
function buildFlowField(){
  const n = GW*GH;
  if(!flowDist || flowDist.length !== n){
    flowDist = new Float32Array(n); flowDirX = new Float32Array(n); flowDirY = new Float32Array(n);
  }
  flowDist.fill(1e9); flowDirX.fill(0); flowDirY.fill(0);
  let px = clamp((P.x/T)|0, 0, GW-1), py = clamp((P.y/T)|0, 0, GH-1);
  if(solidTile(px,py)){
    let best=-1, bd=1e9;
    for(let y=1;y<GH-1;y++) for(let x=1;x<GW-1;x++){
      if(solidTile(x,y)) continue;
      const dd=(x-px)*(x-px)+(y-py)*(y-py);
      if(dd<bd){ bd=dd; best=y*GW+x; }
    }
    if(best<0) return;
    px=best%GW; py=(best/GW)|0;
  }
  const start=py*GW+px;
  flowDist[start]=0;
  const heap=[];
  const push=(d,i)=>{
    heap.push([d,i]); let k=heap.length-1;
    while(k>0){ const p0=(k-1)>>1; if(heap[p0][0]<=heap[k][0]) break; const t=heap[p0]; heap[p0]=heap[k]; heap[k]=t; k=p0; }
  };
  const pop=()=>{
    const top=heap[0]; const last=heap.pop();
    if(heap.length){ heap[0]=last; let k=0; for(;;){ let l=2*k+1,r=l+1,m=k; if(l<heap.length && heap[l][0]<heap[m][0]) m=l; if(r<heap.length && heap[r][0]<heap[m][0]) m=r; if(m===k) break; const t=heap[m]; heap[m]=heap[k]; heap[k]=t; k=m; } }
    return top;
  };
  push(0,start);
  while(heap.length){
    const it=pop(); const d=it[0], i=it[1];
    if(d>flowDist[i]) continue;
    const x=i%GW, y=(i/GW)|0;
    for(const dir of FLOW_DIRS){
      const dx=dir[0], dy=dir[1];
      const nx=x+dx, ny=y+dy;
      if(nx<1||ny<1||nx>=GW-1||ny>=GH-1) continue;
      if(solidTile(nx,ny)) continue;
      if(dx!==0 && dy!==0 && (solidTile(x+dx,y)||solidTile(x,y+dy))) continue;
      const cost=dir[2] + (tileIdx(nx,ny)===WATER ? 10 : 0);
      const nd=d+cost, ni=ny*GW+nx;
      if(nd<flowDist[ni]){ flowDist[ni]=nd; push(nd,ni); }
    }
  }
  // 每个格子指向“离玩家更近”的相邻格子
  for(let y=1;y<GH-1;y++) for(let x=1;x<GW-1;x++){
    const i=y*GW+x;
    if(flowDist[i]>=1e9) continue;
    let best=flowDist[i], bx=0, by=0;
    for(const dir of FLOW_DIRS){
      const dx=dir[0], dy=dir[1];
      const nx=x+dx, ny=y+dy;
      if(nx<1||ny<1||nx>=GW-1||ny>=GH-1) continue;
      if(solidTile(nx,ny)) continue;
      if(dx!==0 && dy!==0 && (solidTile(x+dx,y)||solidTile(x,y+dy))) continue;
      const nd=flowDist[ny*GW+nx];
      if(nd<best){ best=nd; bx=dx; by=dy; }
    }
    if(bx||by){ const m=Math.hypot(bx,by); flowDirX[i]=bx/m; flowDirY[i]=by/m; }
  }
}

function updateEnemies(dt){
  const list = enemies.slice();
  for(const e of list){
    if(enemies.indexOf(e) < 0) continue;   // 本帧已被击杀
    if(e.spawn>0){ e.spawn-=dt; continue; }
    if(e.flash>0) e.flash-=dt;
    if(e.fireKick>0) e.fireKick-=dt;
    if(e.burnT > 0){
      e.burnT -= dt; e.burnTick -= dt;
      if(e.burnTick <= 0){
        e.burnTick = 0.35;
        if(!(e.type === 'boss' && e.sub > 0)){   // v47.1 泥沼：下潜不可选中 → 燃烧/持续伤害不结算
          e.hp -= 0.7;
          spark(e.x, e.y, 2, '#ff9a4a', 0.7);
          if(e.hp <= 0){ killEnemy(e); continue; }
        }
      }
    }
    if(e.ramCd > 0) e.ramCd -= dt;

    // 护盾词缀：5 秒未受伤后重新充满护盾
    if(e.shieldMax > 0 && e.shieldA < e.shieldMax){
      e.shieldRegenT -= dt;
      if(e.shieldRegenT <= 0){
        e.shieldA = e.shieldMax;
        ring(e.x, e.y, '#8fd0ff', 5, 42, 0.3);
      }
    }

    // BOSS 二阶段：血量降到阈值后短暂过载停顿并切换弹幕模式
    if(e.type==='boss'){
      if(!e.phase2 && e.hp > 0 && e.hp <= e.maxhp * bossPhase2Threshold()){
        e.phase2 = true; e.phase2T = 0; e.phasePause = 1.15; e.charge = 0; e.cd = 1.0;
        e.bossAtk = 1; e.sideCd = 0.7; e.thinkT = 0;
        if(v47BossIsVar(e)) v47BossPhase2Init(e);   // v47 变体：重甲剥落/签名提速/打断重炮预警
        ring(e.x, e.y, '#ff9ed0', 12, 170, 0.65);
        ring(e.x, e.y, '#fff0f4', 6, 95, 0.38);
        explode(e.x, e.y, 1.0, '#ff8aae');
        addLight(e.x, e.y, 130, 0.42, 0);
        shake(8); flashA = Math.max(flashA, 0.28);
        S.banner = 'BOSS · 核心过载'; S.bannerT = 1.4;
        musicKick(0.85);
        SFX.wave();
      }
      if(e.phase2) e.phase2T = (e.phase2T||0) + dt;
      if(e.phasePause > 0) e.phasePause -= dt;
    }

    // v47.1 主题变体逐帧状态机：头狼（通道蓄势原地/扑击位移/硬直/绕圈计时）、潜鳄（下潜→出水位移+出水环）
    // v47Hold=true 表示本帧位移已由变体接管（调用方跳过常规移动并强制 dirx=diry=0）；未启用变体恒 false
    let v47Hold = false;
    if(e.type === 'boss' && v47BossIsVar(e) && e.spawn <= 0) v47Hold = v47BossTick(e, dt);

    e.thinkT -= dt;
    if(e.thinkT<=0){
      e.thinkT = rnd(0.16,0.34);
      let dx=0, dy=0;
      const seeNow = los(e.x, e.y, P.x, P.y);
      if(seeNow){
        dx=P.x-e.x; dy=P.y-e.y;
        const d=Math.hypot(dx,dy)||1; dx/=d; dy/=d;
        if(e.type==='sniper'){
          if(d<210){ dx=-dx; dy=-dy; }
          else if(d<330){ const s=grnd()<0.5?1:-1; const tx=-dy*s, ty=dx*s; dx=dx*0.35+tx; dy=dy*0.35+ty; }
        } else if(e.type==='boss' && e.keepRange && e.phasePause <= 0){
          // v47 废墟：sniper 同款 keepRange（<240 后撤 / 240–360 侧移 / ≥360 接近）
          if(d<240){ dx=-dx; dy=-dy; }
          else if(d<360){ const s=grnd()<0.5?1:-1; const tx=-dy*s, ty=dx*s; dx=dx*0.35+tx; dy=dy*0.35+ty; }
        } else if(e.type==='boss' && e.variant==='wilds' && e.phasePause <= 0){
          // v47.1 荒野：绕圈游斗（<160 远离 / 160–300 切向绕行 orbitSign / >300 接近）
          const od = v47WildsOrbit(e, dx, dy, d); dx = od[0]; dy = od[1];
        }
      } else {
        // 看不到玩家：沿流场绕墙靠近，避免直线撞墙后原地打转
        const gx=(e.x/T)|0, gy=(e.y/T)|0;
        const fi=(gx>=0&&gy>=0&&gx<GW&&gy<GH) ? gy*GW+gx : -1;
        if(fi>=0 && flowDirX && (flowDirX[fi]!==0 || flowDirY[fi]!==0)){
          dx=flowDirX[fi]; dy=flowDirY[fi];
        } else {
          dx=P.x-e.x; dy=P.y-e.y;
          const dd=Math.hypot(dx,dy)||1; dx/=dd; dy/=dd;
        }
      }
      let ox=0, oy=0;
      for(const o of enemies){
        if(o===e || o.spawn>0) continue;
        const ddx=e.x-o.x, ddy=e.y-o.y, dd=Math.hypot(ddx,ddy);
        if(dd<48 && dd>0.01){ ox+=ddx/dd; oy+=ddy/dd; }
      }
      dx += ox*1.5; dy += oy*1.5;
      const mm=Math.hypot(dx,dy)||1;
      e.dirx=dx/mm; e.diry=dy/mm;
    }

    if(e.type==='boss' && (e.phasePause > 0 || v47Hold)){ e.dirx = 0; e.diry = 0; }
    if(e.slowT>0) e.slowT -= dt;
    if(v47Hold){ e.vx = 0; e.vy = 0; }
    else {
      const wet = (tileAt(e.x,e.y)===WATER ? 0.6 : 1) * (e.slowT>0?0.55:1);
      const k = 1-Math.exp(-dt*8);
      e.vx = lerp(e.vx, e.dirx*e.spd*wet, k);
      e.vy = lerp(e.vy, e.diry*e.spd*wet, k);
      moveEntity(e, e.vx*dt, e.vy*dt, e.size);
    }

    const spd=Math.hypot(e.vx,e.vy);
    if(spd>20) e.ang = angLerp(e.ang, Math.atan2(e.vy,e.vx), 1-Math.exp(-dt*10));
    e.tread = (e.tread||0) + spd*dt*1.6;
    if(v47Hold){ e.stuck = 0; }
    else if(spd<18){ e.stuck += dt; if(e.stuck>1.1){ e.dirx=rnd(-1,1); e.diry=rnd(-1,1); e.stuck=0; e.thinkT=0.9; } }
    else e.stuck=0;
    // swift 词缀：高速移动时留下金色残影环
    if(e.affix==='swift' && spd>70){
      e.trailT = (e.trailT||0) - dt;
      if(e.trailT <= 0){
        e.trailT = 0.07;
        parts.push({t:'ring', x:e.x+rnd(-4,4), y:e.y+rnd(-3,3), life:0.22, max:0.22, col:'rgba(255,224,110,0.75)', r0:2, r1:7+2*(e.size||1)});
      }
    }

    if(P.ram > 0 && e.ramCd <= 0 && Math.hypot(e.x-P.x, e.y-P.y) < 18*(e.size||1)){
      e.ramCd = 0.5;
      hitEnemy(e, 1.2*P.ram, e.x, e.y);
      if(e.hp <= 0) continue;
    }
    const aim = Math.atan2(P.y-e.y, P.x-e.x);
    e.tang = angLerp(e.tang, aim, 1-Math.exp(-dt*6.5));

    // 快速兵：贴身自爆
    if(e.type==='fast' && Math.hypot(e.x-P.x, e.y-P.y) < 20){
      explode(e.x,e.y,1.1,'#e9c94c');
      if(Math.hypot(P.x-e.x,P.y-e.y) < 44 && P.inv<=0) hurtPlayer();
      killEnemy(e);
      continue;
    }

    e.cd -= dt;
    const canSee = los(e.x,e.y,P.x,P.y);
    // v47.1 变体签名占用（头狼扑击/硬直、潜鳄下潜/出水硬直）：不出招、不开火（含侧舱）
    const v47Busy = (e.type === 'boss' && v47BossIsVar(e)) ? v47BossBusy(e) : false;
    // BOSS 二阶段：两侧炮舱独立点射
    if(e.type==='boss' && e.phase2 && e.phasePause <= 0 && !v47Busy){
      e.sideCd -= dt;
      if(e.sideCd <= 0 && canSee){
        const dfS = diffNow();
        e.sideCd = (OPT.diff === 2 ? 1.05 : (OPT.diff === 0 ? 1.8 : 1.35)) * (e.rateMul || 1) + rnd(0.1, 0.35);
        const bpow = 340 * (dfS.bullet || 1) * (1 + Math.min(0.30, Math.max(0, S.wave-15)*0.006));
        const pxb = -Math.sin(aim), pyb = Math.cos(aim);
        const podList = [];
        for(const sgn of [-1,1]){
          const oxb = e.x + pxb*sgn*e.size*23 + Math.cos(aim)*e.size*8;
          const oyb = e.y + pyb*sgn*e.size*23 + Math.sin(aim)*e.size*8;
          const aa = aim + rnd(-0.035, 0.035);
          podList.push({
            x:oxb, y:oyb, vx:Math.cos(aa)*bpow, vy:Math.sin(aa)*bpow,
            life:2.8, bounce:0, pierce:0, friendly:false, dmg:Math.max(1, enemyShotDmg() - 1), dead:false
          });
        }
        if(v47BossIsVar(e)) bossEmit(podList); else for(const pb0 of podList) bullets.push(pb0);
        nz(0.03,0.04,980,1);
      }
    }
    // v47 变体：签名机制计时（喷口/重炮/落石）；未启用变体（variant<0）不进入，随机流与分支逐字节同基线
    let sigNow = false;
    if(e.type === 'boss' && v47BossIsVar(e) && e.phasePause <= 0) sigNow = v47BossUpdate(e, dt, canSee, aim);
    if(e.type==='boss' && (e.phasePause > 0 || v47Busy)){
      // 过载停顿 / v47.1 变体签名占用（扑击、硬直、下潜、出水硬直）：不蓄力也不开火
    } else if(e.charge > 0){
      e.charge -= dt;
      if(e.charge <= 0){
        const t=ET[e.type];
        let cdMul = rnd(0.9,1.25);
        if(e.type==='boss' && e.phase2) cdMul *= 0.86;
        e.cd = t.rate * cdMul * (e.rateMul||1);
        const bv = (e.type==='boss' ? 320 : 360) * (diffNow().bullet || 1) * (1 + Math.min(0.30, Math.max(0, S.wave-15)*0.006));
        const shotDmg = enemyShotDmg();
        if(e.type==='boss' && v47BossIsVar(e)){
          v47BossVolley(e, aim, bv, shotDmg);
        } else if(e.type==='boss' && e.phase2 && e.bossAtk === 1){
          // 二阶段模式：环形弹幕 + 一枚快速瞄准弹
          const ringN = OPT.diff === 0 ? 10 : (OPT.diff === 2 ? 18 : 14);
          const ringSpeed = bv * 0.82;
          for(let j=0;j<ringN;j++){
            const a = aim + j*TAU/ringN + rnd(-0.025, 0.025);
            bullets.push({
              x:e.x+Math.cos(a)*22*e.size, y:e.y+Math.sin(a)*22*e.size,
              vx:Math.cos(a)*ringSpeed, vy:Math.sin(a)*ringSpeed,
              life:3.6, bounce:0, pierce:0, friendly:false, dmg:shotDmg, dead:false
            });
          }
          bullets.push({
            x:e.x+Math.cos(aim)*22*e.size, y:e.y+Math.sin(aim)*22*e.size,
            vx:Math.cos(aim)*ringSpeed*1.12, vy:Math.sin(aim)*ringSpeed*1.12,
            life:3.4, bounce:0, pierce:0, friendly:false, dmg:shotDmg, dead:false
          });
        } else {
          for(let j=0;j<t.spread;j++){
            const a = aim + (t.spread===1?0:(j-(t.spread-1)/2)*0.15) + rnd(-0.03,0.03);
            bullets.push({
              x:e.x+Math.cos(a)*20*e.size, y:e.y+Math.sin(a)*20*e.size,
              vx:Math.cos(a)*bv, vy:Math.sin(a)*bv,
              life:3.2, bounce:0, pierce:0, friendly:false, dmg:shotDmg, dead:false
            });
          }
        }
        if(e.type==='boss' && e.phase2){
          if(e.variant === 'sand') e.atkIdx = (e.atkIdx + 1) % 3;   // v47.1 旋涡：P2 三拍循环 [环, 扇, 旋]
          else e.bossAtk = e.bossAtk === 0 ? 1 : 0;
        }
        e.flash=0.06; e.fireKick=0.10;
        muzzleSmoke(e.x, e.y, e.tang, e.size||1);
        nz(0.05,0.06,760,2);
      }
    } else if(e.cd<=0 && canSee && !sigNow && !v47Busy){
      const t=ET[e.type];
      if(e.type==='sniper' || e.type==='boss'){
        const dfC = diffNow();
        let chg = e.type==='boss' ? dfC.bossCharge : dfC.sniperCharge;
        if(e.type==='boss' && v47BossIsVar(e)) chg = v47BossChargeDur(e);
        else if(e.type==='boss' && e.phase2) chg *= 0.82;
        e.charge = chg;   // 蓄力，给玩家预警
        e.chargeMax = e.charge;
      } else {
        e.cd = t.rate * rnd(0.85,1.3) * (e.rateMul||1);
        const n=t.spread;
        const bsN = 304 * (diffNow().bullet || 1) * (1 + Math.min(0.30, Math.max(0, S.wave-15)*0.006));
        const shotDmgN = enemyShotDmg();
        for(let j=0;j<n;j++){
          const a = aim + (n===1?0:(j-(n-1)/2)*0.15) + rnd(-0.05,0.05);
          bullets.push({
            x:e.x+Math.cos(a)*20*e.size, y:e.y+Math.sin(a)*20*e.size,
            vx:Math.cos(a)*bsN, vy:Math.sin(a)*bsN,
            life:3.0, bounce:0, pierce:0, friendly:false, dmg:shotDmgN, dead:false
          });
        }
        e.flash=0.06; e.fireKick=0.10;
        muzzleSmoke(e.x, e.y, e.tang, e.size||1);
        nz(0.04,0.05,900,2);
      }
    }
  }
}

