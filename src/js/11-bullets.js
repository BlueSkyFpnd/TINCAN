/* ---------- 子弹 ---------- */
/* 炮口硝烟：玩家/敌人开火时在炮口喷出的小烟团 */
function muzzleSmoke(x, y, ang, size){
  const q = OPT.perf | 0;
  if(q === 0 && grnd() < 0.5) return;
  const n = q === 2 ? 2 : 1;
  for(let i=0;i<n;i++){
    const sp = rnd(24, 58) * (size || 1);
    const life = rnd(0.42, 0.72);
    parts.push({t:'smoke', x:x+Math.cos(ang)*26*(size||1)+rnd(-2,2), y:y+Math.sin(ang)*26*(size||1)+rnd(-2,2),
      vx:Math.cos(ang)*sp+rnd(-10,10), vy:Math.sin(ang)*sp+rnd(-10,10)-8,
      life:life, max:life, col:'#b7b2c8', size:rnd(4.0,6.8)*(size||1)});
  }
}

function shoot(){
  if(bullets.length > 340) return;
  const n=P.shots, recoil = 52/n;
  for(let i=0;i<n;i++){
    const off = n===1 ? 0 : (i-(n-1)/2)*P.spread;
    const a = P.tang + off + rnd(-0.018,0.018);
    const crit = (P.crit>0 && grnd() < P.crit);
    bullets.push({
      x:P.x+Math.cos(a)*20, y:P.y+Math.sin(a)*20,
      vx:Math.cos(a)*P.bspd, vy:Math.sin(a)*P.bspd,
      life:P.blife, bounce:P.bounces, pierce:P.pierce, friendly:true, dead:false,
      dmg: P.dmg * (crit?2:1), crit:crit
    });
  }
  parts.push({t:'flash', x:P.x+Math.cos(P.tang)*26, y:P.y+Math.sin(P.tang)*26,
    vx:Math.cos(P.tang), vy:Math.sin(P.tang), life:0.075, max:0.075, col:'#fff2c8', size:1});
  muzzleSmoke(P.x, P.y, P.tang, 1);
  // 抛壳：黄铜弹壳从炮塔侧面弹出（实际视为无碰撞的小粒子）
  if(grnd() < ((OPT.perf | 0) === 0 ? 0.35 : 0.9)){
    const sideC = (grnd() < 0.5 ? 1 : -1);
    const ca = P.tang + sideC * Math.PI/2 + rnd(-0.35, 0.35);
    const cLife = rnd(0.58, 0.78);
    parts.push({t:'casing', x:P.x + Math.cos(ca)*13, y:P.y + Math.sin(ca)*13,
      vx:Math.cos(ca)*rnd(95, 155) + P.vx*0.25, vy:Math.sin(ca)*rnd(95, 155) + P.vy*0.25,
      life:cLife, max:cLife, col:'#ffe08a', size:rnd(4.0, 5.4), rot:rnd(0,TAU), rv:rnd(-22,22)});
  }
  if(P.muzzle>0){
    const R = 30 + P.muzzle*14;
    const mx = P.x+Math.cos(P.tang)*22, my = P.y+Math.sin(P.tang)*22;
    for(const e of enemies.slice()){
      if(Math.hypot(e.x-mx, e.y-my) < R) hitEnemy(e, P.muzzle, e.x, e.y);
    }
    ring(mx,my,'#ffd08a',4,R*0.9,0.22);
  }
  if(P.sideGun > 0){
    const a2 = P.tang + Math.PI + rnd(-0.12,0.12);
    bullets.push({
      x:P.x+Math.cos(a2)*18, y:P.y+Math.sin(a2)*18,
      vx:Math.cos(a2)*P.bspd*0.9, vy:Math.sin(a2)*P.bspd*0.9,
      life:1.5, bounce:P.bounces, pierce:0, friendly:true, dead:false, dmg:P.dmg
    });
  }
  P.vx -= Math.cos(P.tang)*recoil;
  P.vy -= Math.sin(P.tang)*recoil;
  shake(1.8);
  spark(P.x+Math.cos(P.tang)*22, P.y+Math.sin(P.tang)*22, 4, '#ffe9a8', 0.9);
  addLight(P.x+Math.cos(P.tang)*26, P.y+Math.sin(P.tang)*26, 34, 0.09, 0);
  P.fireKick = 0.12;
  SFX.shoot();
}

function stepBullets(dt){
  for(let i=bullets.length-1;i>=0;i--){
    const b=bullets[i];
    b.life-=dt;
    if(b.life<=0 || b.dead){ bullets.splice(i,1); continue; }
    const sp=Math.hypot(b.vx,b.vy) || 1;
    let travel = sp*dt;
    let guard=0;
    while(travel>0 && !b.dead && guard++<40){
      const s=Math.min(8, travel); travel-=s;
      const px=b.x, py=b.y;
      b.x += b.vx/sp*s; b.y += b.vy/sp*s;
      const gx=Math.floor(b.x/T), gy=Math.floor(b.y/T);
      if(gx<0||gy<0||gx>=GW||gy>=GH){ b.dead=true; break; }
      const tt=grid[gy*GW+gx];
      if(tt===BRICK){
        setTile(gx,gy,0);
        debris(gx*T+T/2, gy*T+T/2, 9, '#8a5a3b');
        smoke(gx*T+T/2, gy*T+T/2, 4, '#6b4430');
        spark(b.x,b.y,5,'#ffcf8a',0.8);
        shake(1.6); SFX.brick();
        b.dead=true; break;
      }
      if(tt===STEEL){
        const pgx=Math.floor(px/T), pgy=Math.floor(py/T);
        if(gx!==pgx && gy!==pgy){ b.vx=-b.vx; b.vy=-b.vy; b.x=px; b.y=py; }
        else if(gx!==pgx){ b.vx=-b.vx; b.x=px; }
        else { b.vy=-b.vy; b.y=py; }
        b.bounce--;
        if(P.ricochet && b.friendly){
          const sp2 = Math.hypot(b.vx,b.vy);
          if(sp2 < P.bspd*2.2){ b.vx*=1.18; b.vy*=1.18; }
        }
        spark(b.x,b.y,5,'#cfd8ea',0.9);
        shake(1.0); SFX.ping();
        if(b.bounce<0){ b.dead=true; }
        break;
      }
    }
    if(b.dead) continue;
    if(b.friendly){
      for(const e of enemies.slice()){
        if(e.spawn>0 || e.sub>0 || enemies.indexOf(e) < 0) continue;   // v47.1：下潜的潜鳄不可选中，友方子弹直接穿过（不消耗）
        const rr = 14*(e.size||1);
        if(Math.hypot(b.x-e.x, b.y-e.y) < rr){
          hitEnemy(e, b.dmg, b.x, b.y);
          if(b.pierce>0){ b.pierce--; } else { b.dead=true; }
          break;
        }
      }
    } else {
      if(P.inv<=0 && Math.hypot(b.x-P.x, b.y-P.y) < 14){
        b.dead=true; hurtPlayer(b.dmg || 1);
      }
    }
  }
}

