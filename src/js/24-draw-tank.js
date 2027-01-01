/* ---------- 绘制：坦克 ---------- */
function drawTank(o){
  if(o.look) return drawTankLook(o);
  const s = o.size||1, hw = 13*s;
  const bodyCol = o.flash>0 ? '#ffffff' : o.col;
  const midCol  = o.flash>0 ? '#f2f2f2' : o.col2;
  const darkCol = o.flash>0 ? '#d8d8d8' : o.dark;
  const ox = q(o.x), oy = q(o.y);

  ctx.save(); ctx.translate(ox,oy); ctx.rotate(o.ang);
  ctx.fillStyle='rgba(4,3,8,0.75)';
  ctx.fillRect(-hw-1.4, -hw-1.4, hw*2+2.8, hw*2+2.8);
  ctx.restore();

  ctx.save(); ctx.translate(ox,oy); ctx.rotate(o.ang);

  // 履带
  const tw = 5*s;
  ctx.fillStyle = darkCol;
  ctx.fillRect(-hw, -hw, tw, hw*2);
  ctx.fillRect(hw-tw, -hw, tw, hw*2);
  ctx.fillStyle = midCol;
  const step = 5*s, ph = ((o.tread||0) % step);
  for(let i=-1;i<5;i++){
    const yy = -hw + 1*s + i*step + ph;
    ctx.fillRect(-hw+1*s, yy, tw-2*s, 2*s);
    ctx.fillRect(hw-tw+1*s, yy, tw-2*s, 2*s);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(-hw, -hw, 1*s, hw*2);
  ctx.fillRect(hw-1*s, -hw, 1*s, hw*2);

  // 车体
  ctx.fillStyle = darkCol;
  ctx.fillRect(-hw+tw, -hw+1*s, hw*2-tw*2, hw*2-2*s);
  ctx.fillStyle = bodyCol;
  ctx.fillRect(-hw+tw+1*s, -hw+2*s, hw*2-tw*2-2*s, hw*2-4*s);
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  ctx.fillRect(-hw+tw+1*s, -hw+2*s, hw*2-tw*2-2*s, 2*s);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(-hw+tw+1*s, hw-4*s, hw*2-tw*2-2*s, 2*s);

  // 尾部散热格栅
  ctx.fillStyle = darkCol;
  for(let i=0;i<3;i++) ctx.fillRect(-hw+tw+2*s, hw-11*s+i*3*s, 8*s, 1*s);

  // 车体铆钉
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(-hw+tw+3*s, -hw+5*s, 2, 2);
  ctx.fillRect(hw-tw-5*s, -hw+5*s, 2, 2);
  ctx.fillRect(-hw+tw+3*s, hw-8*s, 2, 2);
  ctx.fillRect(hw-tw-5*s, hw-8*s, 2, 2);

  ctx.restore();

  // 炮塔
  ctx.save(); ctx.translate(ox,oy); ctx.rotate(o.tang);
  const bh = 4*s;
  // 炮管
  ctx.fillStyle = darkCol; ctx.fillRect(0, -bh, 21*s, bh*2);
  ctx.fillStyle = midCol;  ctx.fillRect(1*s, -bh+1*s, 19*s, bh*2-2*s);
  // 炮口制退器
  ctx.fillStyle = darkCol; ctx.fillRect(16*s, -bh-2*s, 5*s, bh*2+4*s);
  ctx.fillStyle = bodyCol; ctx.fillRect(17*s, -bh, 3*s, bh*2);
  // 炮塔本体
  ctx.fillStyle = darkCol; ctx.fillRect(-7.5*s, -7.5*s, 15*s, 15*s);
  ctx.fillStyle = bodyCol; ctx.fillRect(-6.5*s, -6.5*s, 13*s, 13*s);
  ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(-6.5*s, -6.5*s, 13*s, 2*s);
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(-6.5*s, 3.5*s, 13*s, 3*s);
  // 舱盖
  ctx.fillStyle = darkCol; ctx.fillRect(-2.5*s, -2.5*s, 5*s, 5*s);
  ctx.fillStyle = midCol;  ctx.fillRect(-1.5*s, -1.5*s, 3*s, 3*s);
  ctx.restore();

  if(o.affix){
    const ac = o.affix==='shield' ? 'rgba(120,200,255,0.75)'
             : o.affix==='swift'  ? 'rgba(255,224,110,0.75)'
             : o.affix==='split'  ? 'rgba(127,224,168,0.75)'
             : 'rgba(255,110,110,0.8)';
    ctx.strokeStyle = ac; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ox, oy, 19*s, 0, TAU); ctx.stroke();
  }
  if(o.maxhp && o.hp < o.maxhp){
    const bw = 16*s, bx = ox-bw/2, by = oy-22*s;
    ctx.fillStyle='rgba(0,0,0,0.65)'; ctx.fillRect(bx,by,bw,3*s);
    ctx.fillStyle=o.col2;
    ctx.fillRect(bx, by, bw*(o.hp/o.maxhp), 3*s);
  }
}


function partPal(key){ return PAL[(OPT.col[key]|0) % PAL.length] || PAL[0]; }

const HULLF = [1, 1.06, 0.90, 1.16, 0.82, 0.96, 1.10, 0.84, 1.04, 0.88, 1.00];   // v47：索引 8 = 车体·炉心；v47.1：9 = 掠影、10 = 棱镜
const TRACKW = [5, 6.5, 4, 7, 3.5, 5, 3, 8];
const AMMOCOL = ['#d8dce8','#e8c74a','#9fd45a','#e05252','#ff9a4a','#ffd27a','#ff7a5a'];

/* 车体（含履带、弹药罐、装甲贴饰），坐标系已完成平移旋转 */
function drawHullShape(L, C, CK, fl, tread){
  const bodyCol = fl?'#ffffff':C.col;
  const midCol  = fl?'#f2f2f2':C.col2;
  const darkCol = fl?'#d8d8d8':C.dark;
  const kDark   = fl?'#c8c8c8':CK.dark;
  const kMid    = fl?'#f0f0f0':CK.col2;
  const hw = 13 * (HULLF[L.hull] || 1);
  const tw = TRACKW[L.track] || 5;
  const teeth = (L.track===2 ? 4 : 5);

  ctx.fillStyle = kDark;
  ctx.fillRect(-hw,-hw,tw,hw*2);
  ctx.fillRect(hw-tw,-hw,tw,hw*2);
  ctx.fillStyle = kMid;
  const step = (hw*2-2)/teeth, ph = ((tread||0) % step);
  for(let i=-1;i<teeth;i++){
    const yy = -hw+1+i*step+ph;
    ctx.fillRect(-hw+1,yy,tw-2,2);
    ctx.fillRect(hw-tw+1,yy,tw-2,2);
  }
  ctx.fillStyle='rgba(0,0,0,0.45)';
  ctx.fillRect(-hw,-hw,1,hw*2); ctx.fillRect(hw-1,-hw,1,hw*2);

  ctx.fillStyle = darkCol; ctx.fillRect(-hw+tw,-hw+1,hw*2-tw*2,hw*2-2);
  ctx.fillStyle = bodyCol; ctx.fillRect(-hw+tw+1,-hw+2,hw*2-tw*2-2,hw*2-4);
  ctx.fillStyle='rgba(255,255,255,0.20)'; ctx.fillRect(-hw+tw+1,-hw+2,hw*2-tw*2-2,2);
  ctx.fillStyle='rgba(0,0,0,0.22)';       ctx.fillRect(-hw+tw+1,hw-4,hw*2-tw*2-2,2);

  if(L.hull===1){
    ctx.fillStyle = darkCol;
    ctx.fillRect(-hw+tw-2,-hw+3,4,hw*2-6); ctx.fillRect(hw-tw-2,-hw+3,4,hw*2-6);
    ctx.fillStyle = midCol;
    ctx.fillRect(-hw+tw-1,-hw+7,2,4); ctx.fillRect(-hw+tw-1,hw-11,2,4);
    ctx.fillRect(hw-tw-1,-hw+7,2,4);  ctx.fillRect(hw-tw-1,hw-11,2,4);
  } else if(L.hull===2){
    ctx.fillStyle = darkCol; ctx.fillRect(-hw+tw+1,-hw+1,hw*2-tw*2-2,3);
    ctx.fillStyle = bodyCol;
    ctx.fillRect(-hw+tw+4,-hw-1,6,3); ctx.fillRect(hw-tw-10,-hw-1,6,3);
  } else if(L.hull===3){
    ctx.fillStyle = midCol;
    ctx.fillRect(-hw+tw-3,-hw+2,5,hw*2-4); ctx.fillRect(hw-tw-2,-hw+2,5,hw*2-4);
    ctx.fillStyle = darkCol;
    ctx.fillRect(-hw+tw-3,-hw+2,5,2); ctx.fillRect(-hw+tw-3,hw-4,5,2);
    ctx.fillRect(hw-tw-2,-hw+2,5,2);  ctx.fillRect(hw-tw-2,hw-4,5,2);
    ctx.fillRect(-7,-hw-3,14,4);
    ctx.fillStyle = midCol; ctx.fillRect(-5,-hw-2,10,2);
  } else if(L.hull===4){
    ctx.fillStyle = darkCol;
    ctx.fillRect(-hw+tw,hw-1,3,7);  ctx.fillRect(hw-tw-3,hw-1,3,7);
    ctx.fillRect(-2,-hw-4,4,5);
    ctx.fillStyle = midCol; ctx.fillRect(-1,-hw-3,2,3);
  } else if(L.hull===5){
    // 步兵车体：前斜装甲 + 侧裙板
    ctx.fillStyle = darkCol;
    ctx.fillRect(-hw+tw+1,-hw+4,hw*2-tw*2-2,3);
    ctx.fillStyle = midCol;
    ctx.fillRect(hw-tw-8,-hw+6,6,2);
    ctx.fillRect(-hw+tw-1, -hw+10, 4, hw*2-20);
  } else if(L.hull===6){
    // 犀牛车体：厚重侧装甲与尾部排气
    ctx.fillStyle = darkCol;
    ctx.fillRect(-hw+tw-3,-hw+2,5,hw*2-4); ctx.fillRect(hw-tw-2,-hw+2,5,hw*2-4);
    ctx.fillStyle = midCol;
    ctx.fillRect(-hw+tw-2,-hw+4,3,8); ctx.fillRect(-hw+tw-2,hw-12,3,8);
    ctx.fillRect(hw-tw-1,-hw+4,3,8); ctx.fillRect(hw-tw-1,hw-12,3,8);
  } else if(L.hull===7){
    // 幽灵车体：细长、天线与灯带
    ctx.fillStyle = darkCol;
    ctx.fillRect(2,-1,hw-2,2);
    ctx.fillStyle = 'rgba(160,230,255,0.8)';
    ctx.fillRect(-hw+tw+3, -hw+3, 3, hw*2-6);
    ctx.fillStyle = midCol;
    ctx.fillRect(-hw+tw+1, -1, 7, 2);
  } else if(L.hull===8){
    // v47 炉心：核心舱口 + 余温橙灯
    ctx.fillStyle = midCol; ctx.fillRect(-6, -hw+7, 12, 9);
    ctx.fillStyle = '#ff9a4a'; ctx.fillRect(-3, -hw+9, 6, 5);
    ctx.fillStyle = darkCol; ctx.fillRect(-6, -hw+7, 12, 1);
  } else if(L.hull===9){
    // v47.1 掠影：细长导流槽 + 冷蓝尾流条
    ctx.fillStyle = darkCol; ctx.fillRect(-hw+tw+2, -2, hw*2-tw*2-4, 2);
    ctx.fillStyle = 'rgba(150,220,255,0.85)'; ctx.fillRect(-hw+tw+3, -7, 3, 14);
    ctx.fillStyle = midCol; ctx.fillRect(-hw+tw+2, -hw+5, 5, 2);
  } else if(L.hull===10){
    // v47.1 棱镜：三道折射棱线
    ctx.fillStyle = midCol;
    for(let i=0;i<3;i++) ctx.fillRect(-7+i*6, -hw+7, 2, hw*2-14);
    ctx.fillStyle = darkCol; ctx.fillRect(-9, -hw+6, 18, 1); ctx.fillRect(-9, hw-7, 18, 1);
  } else {
    ctx.fillStyle = darkCol;
    for(let i=0;i<3;i++) ctx.fillRect(-hw+tw+2, hw-11+i*3, 8, 1);
  }

  ctx.fillStyle = AMMOCOL[L.ammo] || AMMOCOL[0];
  ctx.fillRect(-hw+tw+2, hw-18, 7, 5);
  ctx.fillStyle='rgba(0,0,0,0.35)';
  ctx.fillRect(-hw+tw+2, hw-18, 7, 1);

  if(L.armor===1){
    ctx.fillStyle = midCol;
    ctx.fillRect(-hw+tw+3,-hw+4,3,4); ctx.fillRect(hw-tw-6,-hw+4,3,4);
  } else if(L.armor===2){
    ctx.strokeStyle='#7fe0ff'; ctx.lineWidth=1.2;
    ctx.beginPath(); ctx.arc(-hw+tw+5,-hw+6,3,0,TAU); ctx.stroke();
  } else if(L.armor===3){
    ctx.fillStyle='#7fe0a8';
    ctx.fillRect(-hw+tw+4,-hw+4,2,6); ctx.fillRect(-hw+tw+2,-hw+6,6,2);
  } else if(L.armor===4){
    ctx.fillStyle='#c2d0ff';
    ctx.beginPath();
    ctx.moveTo(-hw+tw+5,-hw+3); ctx.lineTo(-hw+tw+8,-hw+6); ctx.lineTo(-hw+tw+11,-hw+3);
    ctx.closePath(); ctx.fill();
  }
  if(L.decal) drawDecalShape(L.decal, hw, tw, midCol, darkCol);

  ctx.fillStyle='rgba(255,255,255,0.35)';
  ctx.fillRect(-hw+tw+3,-hw+5,2,2); ctx.fillRect(hw-tw-5,-hw+5,2,2);
}

/* 徽记，画在车体局部坐标 */
function drawDecalShape(i, hw, tw, midCol, darkCol){
  const x0 = -hw+tw+1, w = hw*2-tw*2-2;
  if(i===1){
    ctx.fillStyle = midCol;
    ctx.fillRect(x0+1, -3, w-2, 2);
    ctx.fillRect(x0+1, 1, w-2, 2);
  } else if(i===2){
    ctx.fillStyle = midCol; ctx.fillRect(1,-3,6,6);
    ctx.fillStyle = darkCol;
    ctx.fillRect(2,-2,2,2); ctx.fillRect(4,-2,2,2);
    ctx.fillRect(2.5,1.5,3,1.5);
  } else if(i===3){
    ctx.fillStyle = midCol;
    ctx.beginPath();
    ctx.moveTo(7,0); ctx.lineTo(0,-5); ctx.lineTo(2,0); ctx.lineTo(0,5);
    ctx.closePath(); ctx.fill();
  } else if(i===4){
    ctx.fillStyle = midCol;
    ctx.beginPath();
    for(let k=0;k<10;k++){
      const ang = -Math.PI/2 + k*Math.PI/5;
      const rr = (k%2===0)?6:2.6;
      const px = 2 + Math.cos(ang)*rr, py = Math.sin(ang)*rr;
      if(k===0) ctx.moveTo(px,py); else ctx.lineTo(px,py);
    }
    ctx.closePath(); ctx.fill();
  } else if(i===5){
    ctx.strokeStyle = darkCol; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-5,-6); ctx.lineTo(7,6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(7,-6); ctx.lineTo(-5,6); ctx.stroke();
  } else if(i===6){
    ctx.fillStyle = midCol;
    for(let k=0;k<4;k++){
      ctx.fillRect(x0+2, -hw+5+k*5, 2, 2);
      ctx.fillRect(x0+w-4, -hw+5+k*5, 2, 2);
    }
  } else if(i===7){
    ctx.fillStyle = midCol;
    ctx.beginPath();
    ctx.moveTo(-6,5); ctx.lineTo(-2,-6); ctx.lineTo(0,0); ctx.lineTo(3,-7); ctx.lineTo(7,5);
    ctx.closePath(); ctx.fill();
  } else if(i===8){
    ctx.fillStyle = midCol;
    ctx.beginPath();
    ctx.moveTo(1,-7); ctx.lineTo(-4,1); ctx.lineTo(0,1); ctx.lineTo(-1,7); ctx.lineTo(5,-2); ctx.lineTo(1,-2);
    ctx.closePath(); ctx.fill();
  } else if(i===9){
    ctx.fillStyle = midCol;
    for(let yy=-6; yy<6; yy+=3) for(let xx=-6; xx<6; xx+=3){
      if((((xx+yy)/3)|0)%2===0) ctx.fillRect(xx+2,yy,3,3);
    }
  } else if(i===10){
    ctx.fillStyle = midCol;
    ctx.fillRect(-7,-1.5,14,3); ctx.fillRect(-1.5,-7,3,14);
  }
}

/* 引擎喷口，画在车体局部坐标 */
function drawEngineShape(L, C, fl, t){
  const hw = 13*(HULLF[L.hull]||1);
  const dark = fl?'#d8d8d8':C.dark;
  const mid  = fl?'#f2f2f2':C.col2;
  switch(L.engine){
    case 1:
      ctx.fillStyle=dark; ctx.fillRect(-6,hw-5,4,7); ctx.fillRect(2,hw-5,4,7);
      ctx.fillStyle=mid;  ctx.fillRect(-5,hw-4,2,5); ctx.fillRect(3,hw-4,2,5);
      break;
    case 2:
      ctx.fillStyle=dark; ctx.fillRect(-8,hw-4,16,5);
      ctx.fillStyle=mid;  for(let i=0;i<4;i++) ctx.fillRect(-7+i*4, hw-3, 2, 3);
      break;
    case 3: {
      ctx.fillStyle=dark; ctx.fillRect(-7,hw-4,5,6); ctx.fillRect(2,hw-4,5,6);
      const f = 0.5+0.5*Math.sin(t*20);
      ctx.globalCompositeOperation='lighter';
      ctx.fillStyle='rgba(120,200,255,'+(0.45*f)+')';
      ctx.fillRect(-6.5,hw+2,4,6*f); ctx.fillRect(2.5,hw+2,4,6*f);
      ctx.globalCompositeOperation='source-over';
      break;
    }
    case 4:
      ctx.fillStyle=dark;
      for(const xx of [-8,-3,2,7]) ctx.fillRect(xx,hw-3,3,4);
      break;
    case 5: {
      ctx.fillStyle=dark; ctx.fillRect(-8,hw-4,16,6);
      const p = 0.6+0.4*Math.sin(t*3);
      ctx.globalCompositeOperation='lighter';
      ctx.fillStyle='rgba(120,255,190,'+(0.35*p)+')';
      ctx.fillRect(-6,hw-2,4,4); ctx.fillRect(2,hw-2,4,4);
      ctx.globalCompositeOperation='source-over';
      break;
    }
    case 6: {
      ctx.fillStyle=dark;
      for(const xx of [-9,-2,5]) ctx.fillRect(xx,hw-3,4,5);
      ctx.fillStyle=mid;
      for(const xx of [-8,-1,6]) ctx.fillRect(xx,hw-2,2,3);
      break;
    }
    default:
      ctx.fillStyle=dark; ctx.fillRect(-3, hw-3, 6, 4);
  }
}

/* 炮塔，坐标系已完成平移旋转 */
function drawTurretShape(L, C, fl){
  const bodyCol = fl?'#ffffff':C.col;
  const midCol  = fl?'#f2f2f2':C.col2;
  const darkCol = fl?'#d8d8d8':C.dark;
  const bh = 4;

  if(L.turret===1){
    for(const off of [-3.2, 3.2]){
      ctx.fillStyle=darkCol; ctx.fillRect(0,off-bh/2,19,bh);
      ctx.fillStyle=midCol;  ctx.fillRect(1,off-bh/2+1,17,bh-2);
      ctx.fillStyle=darkCol; ctx.fillRect(15,off-bh/2-1,4,bh+2);
    }
  } else if(L.turret===2){
    ctx.fillStyle=darkCol; ctx.fillRect(0,-bh,28,bh*2);
    ctx.fillStyle=midCol;  ctx.fillRect(1,-bh+1,26,bh*2-2);
    ctx.fillStyle=darkCol; ctx.fillRect(21,-bh-2,5,bh*2+4);
    ctx.fillStyle=bodyCol; ctx.fillRect(22,-bh,3,bh*2);
    ctx.fillStyle=darkCol; ctx.fillRect(6,-bh-1,2,bh*2+2);
  } else if(L.turret===3){
    for(const off of [-4,0,4]){
      ctx.fillStyle=darkCol; ctx.fillRect(0,off-bh/2-0.5,13,bh+1);
      ctx.fillStyle=midCol;  ctx.fillRect(1,off-bh/2+0.5,11,bh-1);
    }
    ctx.fillStyle=darkCol; ctx.fillRect(11,-6,4,12);
    ctx.fillStyle=midCol;  ctx.fillRect(12,-5,2,10);
  } else if(L.turret===4){
    ctx.fillStyle=darkCol; ctx.fillRect(0,-2.5,30,5);
    ctx.fillStyle=midCol;  ctx.fillRect(1,-1.5,28,3);
    ctx.fillStyle='#8fd0ff';
    for(const xx of [8,14,20]) ctx.fillRect(xx,-4,2,8);
    ctx.fillStyle=darkCol; ctx.fillRect(27,-4,5,8);
  } else if(L.turret===5){
    for(const off of [-4.5, 4.5]){
      ctx.fillStyle=darkCol; ctx.fillRect(0,off-2.2,21,4.4);
      ctx.fillStyle=midCol;  ctx.fillRect(1,off-1.2,19,2.4);
      ctx.fillStyle=darkCol; ctx.fillRect(17,off-3,4,6);
    }
    ctx.fillStyle=darkCol; ctx.fillRect(-2,-5,6,10);
  } else if(L.turret===6){
    // 四联炮塔：四根短管
    for(const off of [-4.5,-1.5,1.5,4.5]){
      ctx.fillStyle=darkCol; ctx.fillRect(0,off-2,15,4);
      ctx.fillStyle=midCol;  ctx.fillRect(1,off-1,13,2);
    }
    ctx.fillStyle=darkCol; ctx.fillRect(12,-6,4,12);
    ctx.fillStyle=midCol;  ctx.fillRect(13,-5,2,10);
  } else if(L.turret===7){
    // 重炮塔：单根粗管
    ctx.fillStyle=darkCol; ctx.fillRect(0,-4.5,26,9);
    ctx.fillStyle=midCol;  ctx.fillRect(1,-3.5,24,7);
    ctx.fillStyle=darkCol; ctx.fillRect(21,-7,5,14);
    ctx.fillStyle=bodyCol; ctx.fillRect(22,-5,3,10);
  } else {
    ctx.fillStyle=darkCol; ctx.fillRect(0,-bh,21,bh*2);
    ctx.fillStyle=midCol;  ctx.fillRect(1,-bh+1,19,bh*2-2);
    ctx.fillStyle=darkCol; ctx.fillRect(16,-bh-2,5,bh*2+4);
    ctx.fillStyle=bodyCol; ctx.fillRect(17,-bh,3,bh*2);
  }

  ctx.fillStyle=darkCol; ctx.fillRect(-7.5,-7.5,15,15);
  ctx.fillStyle=bodyCol; ctx.fillRect(-6.5,-6.5,13,13);
  ctx.fillStyle='rgba(255,255,255,0.28)'; ctx.fillRect(-6.5,-6.5,13,2);
  ctx.fillStyle='rgba(0,0,0,0.22)';       ctx.fillRect(-6.5,3.5,13,3);
  ctx.fillStyle=darkCol; ctx.fillRect(-2.5,-2.5,5,5);
  ctx.fillStyle=midCol;  ctx.fillRect(-1.5,-1.5,3,3);
}

/* 附件，坐标系已完成平移旋转 */
function drawGadgetShape(L, C, fl, t){
  const g = PARTS.gadget[L.gadget];
  if(!g || !g.fx) return;
  const hw = 13 * (HULLF[L.hull] || 1);
  const col2 = fl?'#f2f2f2':C.col2;
  const dark = fl?'#d8d8d8':C.dark;
  switch(g.fx){
    case 'turbo': {
      const f = 0.55 + 0.45*Math.sin(t*16);
      ctx.fillStyle = dark; ctx.fillRect(-4, hw-2, 8, 5);
      ctx.globalCompositeOperation='lighter';
      ctx.fillStyle='rgba(255,170,80,'+(0.5*f)+')'; ctx.fillRect(-3, hw+3, 6, 7*f);
      ctx.fillStyle='rgba(255,240,190,'+(0.75*f)+')'; ctx.fillRect(-1.5, hw+3, 3, 5*f);
      ctx.globalCompositeOperation='source-over';
      break;
    }
    case 'sidegun': {
      ctx.fillStyle = dark;
      ctx.fillRect(-hw+1,-4,6,8); ctx.fillRect(hw-7,-4,6,8);
      ctx.fillStyle = col2;
      ctx.fillRect(-hw+2,-3,4,6); ctx.fillRect(hw-6,-3,4,6);
      break;
    }
    case 'bumper': {
      ctx.strokeStyle = col2; ctx.lineWidth = 1.4;
      for(const [sx,sy] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
        ctx.beginPath(); ctx.arc(sx*(hw-2), sy*(hw-2), 3.2, 0, TAU); ctx.stroke();
      }
      break;
    }
    case 'wings': {
      const fl2 = Math.sin(t*6)*1.2;
      ctx.fillStyle = fl?'#ffffff':C.col2;
      ctx.beginPath();
      ctx.moveTo(-hw+2,-3); ctx.lineTo(-hw-8-fl2,-hw*0.55); ctx.lineTo(-hw-8-fl2,hw*0.55); ctx.lineTo(-hw+2,4);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(hw-2,-3); ctx.lineTo(hw+8+fl2,-hw*0.55); ctx.lineTo(hw+8+fl2,hw*0.55); ctx.lineTo(hw-2,4);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle='rgba(255,255,255,0.30)';
      ctx.fillRect(-hw-6,-1,4,1.6); ctx.fillRect(hw+2,-1,4,1.6);
      break;
    }
    case 'plates': {
      ctx.fillStyle = dark;
      ctx.fillRect(-hw+2,-hw-2,hw*2-4,3);
      ctx.fillRect(-hw+2,hw-1,hw*2-4,3);
      ctx.fillStyle = col2;
      ctx.fillRect(-hw+4,-hw-1,hw*2-8,1);
      ctx.fillRect(-hw+4,hw,hw*2-8,1);
      break;
    }
    case 'drone': {
      const a = t*1.5;
      const dx = Math.cos(a)*11, dy = Math.sin(a)*9;
      ctx.globalCompositeOperation='lighter';
      ctx.fillStyle='rgba(127,224,168,0.35)';
      ctx.fillRect(dx-3.5, dy-3.5, 7, 7);
      ctx.globalCompositeOperation='source-over';
      ctx.fillStyle='#7fe0a8'; ctx.fillRect(dx-2, dy-2, 4, 4);
      ctx.fillStyle='#ffffff'; ctx.fillRect(dx-1, dy-1, 2, 2);
      break;
    }
    case 'reactor': {
      const p = 0.55 + 0.45*Math.sin(t*5);
      ctx.globalCompositeOperation='lighter';
      ctx.fillStyle='rgba(120,220,255,'+(0.5*p)+')';
      ctx.beginPath(); ctx.arc(0,0,7*p+2,0,TAU); ctx.fill();
      ctx.globalCompositeOperation='source-over';
      ctx.fillStyle = fl?'#ffffff':'#8fe3ff';
      ctx.fillRect(-2,-2,4,4);
      break;
    }
    case 'shield': {
      const p = 0.5+0.5*Math.sin(t*4);
      ctx.strokeStyle = 'rgba(140,220,255,'+(0.45+0.35*p)+')';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(0,0,hw+3,hw*0.7+2,0,0,TAU); ctx.stroke();
      ctx.fillStyle = 'rgba(140,220,255,0.12)';
      ctx.beginPath(); ctx.ellipse(0,0,hw+3,hw*0.7+2,0,0,TAU); ctx.fill();
      break;
    }
    case 'radar': {
      const a = t*2.2;
      ctx.strokeStyle = col2; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(Math.cos(a)*hw, Math.sin(a)*hw*0.7); ctx.stroke();
      ctx.fillStyle = col2;
      ctx.beginPath(); ctx.arc(0,0,2.2,0,TAU); ctx.fill();
      break;
    }
  }
}

/* 玩家坦克总装 */
function drawTankLook(o){
  const L = o.look || OPT.load;
  const ox = q(o.x), oy = q(o.y);
  const hw = 13 * (HULLF[L.hull] || 1);
  const fl = o.flash>0;

  // 水面上方的倒影
  if(tileAt(ox, oy+15) === WATER){
    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.transform(1,0,0,-1,0, 2*(oy+13));
    ctx.translate(ox,oy); ctx.rotate(o.ang);
    drawHullShape(L, partPal('hull'), partPal('track'), fl, o.tread||0);
    ctx.restore();
  }

  // 深色描边，保证在任意地板上都能看清
  ctx.save(); ctx.translate(ox,oy); ctx.rotate(o.ang);
  ctx.fillStyle='rgba(4,3,8,0.8)';
  ctx.fillRect(-hw-1.6, -hw-1.6, hw*2+3.2, hw*2+3.2);
  ctx.restore();
  ctx.save(); ctx.translate(ox,oy); ctx.rotate(o.tang);
  ctx.fillStyle='rgba(4,3,8,0.8)';
  ctx.fillRect(-9, -9, 18, 18);
  ctx.restore();

  ctx.save(); ctx.translate(ox,oy); ctx.rotate(o.ang);
  drawHullShape(L, partPal('hull'), partPal('track'), fl, o.tread||0);
  drawEngineShape(L, partPal('hull'), fl, S.t);
  drawGadgetShape(L, partPal('gadget'), fl, S.t);
  ctx.restore();

  ctx.save(); ctx.translate(ox,oy); ctx.rotate(o.tang);
  drawTurretShape(L, partPal('turret'), fl);
  ctx.restore();
}

/* 零件缩略图 */
function drawThumb(cx, cy, sc, slot, idx, ang, tang){
  const look = {};
  for(const k of SLOT_KEYS) look[k] = OPT.load[k];
  look[slot] = idx;
  ctx.save();
  ctx.translate(cx, cy);
  if(slot==='turret'){
    ctx.scale(sc,sc); ctx.rotate(tang||0);
    drawTurretShape(look, partPal('turret'), false);
  } else if(slot==='ammo'){
    ctx.scale(sc*1.2,sc*1.2);
    const c = AMMOCOL[idx] || AMMOCOL[0];
    ctx.fillStyle = c; ctx.fillRect(-3,-9,6,15);
    ctx.beginPath(); ctx.moveTo(-3,-9); ctx.lineTo(0,-15); ctx.lineTo(3,-9); ctx.closePath(); ctx.fill();
    ctx.fillStyle='rgba(255,255,255,0.45)'; ctx.fillRect(-2,-7,1,10);
    ctx.fillStyle='rgba(0,0,0,0.25)'; ctx.fillRect(-3,4,6,2);
  } else {
    ctx.scale(sc,sc); ctx.rotate(ang||0);
    drawHullShape(look, partPal('hull'), partPal('track'), false, 0);
    drawEngineShape(look, partPal('hull'), false, S.t);
    drawGadgetShape(look, partPal('gadget'), false, S.t);
  }
  ctx.restore();
}

function drawBullets(){
  if(!bullets.length) return;
  ctx.globalCompositeOperation='lighter';
  for(const b of bullets){
    const sp=Math.hypot(b.vx,b.vy)||1;
    const tl = b.friendly?16:12;
    const tx=b.x-b.vx/sp*tl, ty=b.y-b.vy/sp*tl;
    ctx.strokeStyle = b.friendly ? 'rgba(255,214,130,0.42)' : cbEnemyShot('trail', 0.42);
    ctx.lineWidth=4; ctx.beginPath(); ctx.moveTo(tx,ty); ctx.lineTo(b.x,b.y); ctx.stroke();
    ctx.fillStyle = b.friendly ? '#fff6d0' : cbEnemyShot('body');
    ctx.fillRect(b.x-3, b.y-3, 6, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(b.x-1, b.y-1, 2, 2);
  }
  ctx.globalCompositeOperation='source-over';
}

function drawParticles(){
  const spX=hx(14), spY=hy(14);
  const rgX=hx(3), rgY=hy(3);
  const flX=hx(12), flY=hy(12);
  const smX=hx(18), smY=hy(18);
  const dbX=hx(10), dbY=hy(10);
  const duX=hx(3), duY=hy(3);
  // v44 P0-02 R3A v2（仅 2D fallback，drawParticles 只在非 GL 分支被调用）：
  // 无敌/受击窗口内，对「覆盖/贴近玩家的残烟与爆炸冲击环」做轻度局部 alpha 衰减（只读渲染，仿 GL 近玩家淡出）；
  // 不改粒子寿命/位置/数量/生成、不改 updateParts/玩法 RNG、不改全局烟与其它区域爆炸观感；平静/非受击帧 fInv=false 完全不变；不降 sheen。
  const fInv = P.inv > 0;
  const dgNow = R3A_STATE;
  const fSmGate = fInv && dgNow && dgNow.hSm > 0.30 && dgNow.hotBright < 1.0;   // 仅重残烟且非强爆炸相位启用烟局部淡出；其余帧完全不变
  let fSmN = 0, fSmMin = 1, fRgN = 0, fRgMin = 1;
  ctx.globalCompositeOperation='lighter';
  for(const p of parts){
    const a = clamp(p.life/p.max,0,1);
    if(p.t==='spark'){
      ctx.strokeStyle = p.col; ctx.globalAlpha = a;
      ctx.lineWidth = p.size;
      ctx.beginPath();
      ctx.moveTo(p.x+spX, p.y+spY);
      ctx.lineTo(p.x+spX-p.vx*0.02, p.y+spY-p.vy*0.02);
      ctx.stroke();
    } else if(p.t==='ring'){
      const k = 1-a, rr = lerp(p.r0,p.r1,k*k*0.4 + k*0.6);
      // v2a：取消冲击环衰减（v2 实测会压暗环周地面导致 hit1 sim 过冲）；冲击环保持原样
      ctx.strokeStyle = p.col; ctx.globalAlpha = a*0.9;
      ctx.lineWidth = 5*(a)+1;
      ctx.beginPath(); ctx.ellipse(p.x+rgX, p.y+rgY, rr, rr*COS_TA, 0, 0, TAU); ctx.stroke();
    } else if(p.t==='flash'){
      ctx.save();
      ctx.translate(p.x+flX, p.y+flY); ctx.rotate(Math.atan2(p.vy,p.vx));
      ctx.scale(1, COS_T);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.col;
      ctx.fillRect(-6, -4*a, 18*a, 8*a);
      ctx.fillRect(6, -7*a, 10*a, 14*a);
      ctx.restore();
    }
  }
  ctx.globalAlpha=1;
  ctx.globalCompositeOperation='source-over';
  for(const p of parts){
    const a = clamp(p.life/p.max,0,1);
    if(p.t==='smoke'){
      const r = p.size*(2.0-a);
      let fa = 1;
      if(fSmGate){
        const dSm = Math.hypot(p.x - P.x, p.y - P.y);
        if(dSm < 50){ fa = 0.78 + 0.22 * clamp((dSm - 14) / 36, 0, 1); fSmN++; if(fa < fSmMin) fSmMin = fa; }
      }
      ctx.globalAlpha = a*0.50*fa;
      ctx.fillStyle=p.col;
      ctx.beginPath(); ctx.ellipse(p.x+smX, p.y+smY, r, r*COS_TA, 0, 0, TAU); ctx.fill();
    } else if(p.t==='dust'){
      ctx.globalAlpha = a*0.28;
      ctx.fillStyle = p.col;
      ctx.beginPath(); ctx.ellipse(p.x+duX, p.y+duY, p.size, p.size*COS_TA, 0, 0, TAU); ctx.fill();
    } else if(p.t==='deb'){
      ctx.globalAlpha = a;
      ctx.save(); ctx.translate(p.x+dbX, p.y+dbY); ctx.rotate(p.rot); ctx.scale(1, COS_T);
      ctx.fillStyle=p.col; ctx.fillRect(-p.size/2,-p.size/2,p.size,p.size);
      ctx.restore();
    } else if(p.t==='casing'){
      ctx.globalAlpha = Math.min(1, a*1.9);
      ctx.save(); ctx.translate(p.x+dbX, p.y+dbY); ctx.rotate(p.rot); ctx.scale(1, COS_T);
      ctx.fillStyle = p.col || '#f2c46a';
      ctx.fillRect(-p.size*0.95, -p.size*0.34, p.size*1.9, p.size*0.68);
      ctx.strokeStyle = 'rgba(48,30,10,0.6)'; ctx.lineWidth = 0.8;
      ctx.strokeRect(-p.size*0.95, -p.size*0.34, p.size*1.9, p.size*0.68);
      ctx.fillStyle = 'rgba(255,250,220,0.85)';
      ctx.fillRect(-p.size*0.55, -p.size*0.30, p.size*0.7, p.size*0.20);
      ctx.fillStyle = 'rgba(90,55,20,0.55)';
      ctx.fillRect(p.size*0.78, -p.size*0.34, p.size*0.18, p.size*0.68);
      ctx.restore();
    }
  }
  ctx.globalAlpha=1;
  try{ if(R3A_STATE){ R3A_STATE.fadeSmN = fSmN; R3A_STATE.fadeSmMin = +fSmMin.toFixed(3); R3A_STATE.fadeRgN = fRgN; R3A_STATE.fadeRgMin = +fRgMin.toFixed(3); } }catch(e){}
}
