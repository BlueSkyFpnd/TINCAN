/* ---------- 移动与碰撞 ---------- */
function moveAxis(e, dx, dy, r){
  if(dx===0 && dy===0) return;
  e.x += dx; e.y += dy;
  const gx0=Math.floor((e.x-r)/T), gx1=Math.floor((e.x+r)/T);
  const gy0=Math.floor((e.y-r)/T), gy1=Math.floor((e.y+r)/T);
  for(let gy=gy0;gy<=gy1;gy++) for(let gx=gx0;gx<=gx1;gx++){
    if(!solidTile(gx,gy)) continue;
    const tx=gx*T, ty=gy*T;
    const ox = Math.min(e.x+r, tx+T) - Math.max(e.x-r, tx);
    const oy = Math.min(e.y+r, ty+T) - Math.max(e.y-r, ty);
    if(ox <= 0.02 || oy <= 0.02) continue;
    if(dx !== 0){
      if(dx>0) e.x = tx - r - 0.02; else e.x = tx + T + r + 0.02;
      e.vx = 0;
    } else {
      if(dy>0) e.y = ty - r - 0.02; else e.y = ty + T + r + 0.02;
      e.vy = 0;
    }
  }
}

function moveEntity(e, dx, dy, size){
  const r = 10.8*(size||1);
  const dist = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.min(8, Math.ceil(dist/5)));
  const mx = dx/steps, my = dy/steps;
  for(let i=0;i<steps;i++){
    moveAxis(e, mx, 0, r);
    moveAxis(e, 0, my, r);
  }
  e.x = clamp(e.x, T+r, W-T-r);
  e.y = clamp(e.y, T+r, H-T-r);
}

function los(x1,y1,x2,y2){
  const dx=x2-x1, dy=y2-y1, d=Math.hypot(dx,dy);
  const steps=Math.floor(d/16);
  for(let i=1;i<steps;i++){
    const x=x1+dx*i/steps, y=y1+dy*i/steps;
    const t=tileAt(x,y);
    if(t===BRICK||t===STEEL) return false;
  }
  return true;
}

/* ---------- 冲刺 ----------
   0.18s 位移 + 无敌帧 + 残影。无方向输入时朝车头方向。
   CD 1.15s，HUD 左下有一根细条显示可用状态。 */
const DASH_T = 0.18, DASH_CD = 1.15;
function tryDash(){
  if(typeof v48Mod === 'function' && v48Mod('no_dash')) return;
  if(S.mode!=='play' || paused) return;
  if(P.dashCd > 0 || P.dashT > 0) return;
  let dx=0, dy=0;
  if(keys[keyFor('left')]||keys['ArrowLeft'])  dx-=1;
  if(keys[keyFor('right')]||keys['ArrowRight']) dx+=1;
  if(keys[keyFor('up')]||keys['ArrowUp'])    dy-=1;
  if(keys[keyFor('down')]||keys['ArrowDown'])  dy+=1;
  if(PAD.mx || PAD.my){ dx = PAD.mx; dy = PAD.my; }   // v47.2：手柄左摇杆/D-pad（屏幕系，随后同一 yaw 变换）
  if(stick.left){ dx = stick.left.dx; dy = stick.left.dy; }
  if(demo){ dx = demoDir.x; dy = demoDir.y; }
  else {
    const rx = dx*COS_YAW + dy*SIN_YAW;
    const ry = -dx*SIN_YAW + dy*COS_YAW;
    dx = rx; dy = ry;
  }
  const m = Math.hypot(dx,dy);
  if(m < 0.25){ dx = Math.cos(P.ang); dy = Math.sin(P.ang); }
  else { dx /= m; dy /= m; }
  P.dashT = DASH_T; P.dashCd = DASH_CD * (P.dashCdMul || 1);   // v47.1 掠影：冲刺冷却 ×0.75
  P.dashX = dx; P.dashY = dy;
  P.inv = Math.max(P.inv, DASH_T + 0.10);
  P.vx = dx*P.spd*3.0; P.vy = dy*P.spd*3.0;
  ring(P.x,P.y,'#8fd0ff',4,44,0.24);
  spark(P.x,P.y,7,'#bfeeff',1.1);
  addLight(P.x,P.y, 42, 0.16, 1);
  shake(2.0);
  SFX.dash();
}
