/* ---------- 伪 3D 挤出 ----------
   纯绘制层改造，碰撞/弹道/逻辑全部不变：
   1) 墙体在「朝下（贴近相机）」的轮廓边补一圈厚度带，看起来有实体高度；
   2) 实体层（坦克、子弹、粒子、辉光）整体上移 ENT_LIFT，地面层不动；
   3) 投影单独画在未抬升的坐标系里，于是车体真的「浮」起来。          */
const WALL_H = 9, ENT_LIFT = 6;

function drawWallSides(){
  if(!tileSprites) return;
  const z = clamp(OPT.zoom||1,1,2.2);
  const gx0 = Math.max(0, Math.floor(vx0/T)-1), gx1 = Math.min(GW-1, Math.ceil((vx0+W/z)/T)+1);
  const gy0 = Math.max(0, Math.floor(vy0/T)-1), gy1 = Math.min(GH-1, Math.ceil((vy0+H/z)/T)+1);
  for(let gy=gy0;gy<=gy1;gy++) for(let gx=gx0;gx<=gx1;gx++){
    const t = grid[gy*GW+gx];
    if(t!==BRICK && t!==STEEL) continue;
    const x = gx*T, y = gy*T;
    const steel = (t===STEEL);
    const face  = steel ? '#2b3342' : '#3d2418';        // 侧面主色
    const faceD = steel ? '#151a23' : '#1b0d07';        // 侧面底部
    const edge  = steel ? 'rgba(168,186,220,0.55)' : 'rgba(226,176,132,0.45)';
    const hh = WALL_H * (steel ? 1.0 : 0.9);

    // 下侧面：整块墙朝相机的那一面
    if(!solidTile(gx, gy+1)){
      ctx.fillStyle = face;
      ctx.fillRect(x, y+T, T, hh);
      ctx.fillStyle = edge;
      ctx.fillRect(x, y+T, T, 1.5);
      ctx.fillStyle = faceD;
      ctx.fillRect(x, y+T+hh-2.5, T, 2.5);
    }
    // 右侧面：背光，更暗，给孤立方块撑出体积
    if(!solidTile(gx+1, gy)){
      const w = WALL_H * 0.55 * (steel ? 1.0 : 0.9);
      ctx.fillStyle = faceD;
      ctx.fillRect(x+T, y, w, T + hh);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(x+T+w-1.5, y, 1.5, T + hh);
    }
    // 上棱：顶面受光
    if(!solidTile(gx, gy-1)){
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = edge;
      ctx.fillRect(x, y, T, 1.2);
      ctx.globalAlpha = 1;
    }
  }
}

function drawShadows(){
  const castK = hullH3 * 0.85 / LIGHT_Z;
  const castX = -LIGHT_X * castK, castY = -LIGHT_Y * castK;
  const soft = softShadowSprite && (OPT.perf | 0) > 0;
  const prevSmooth = ctx.imageSmoothingEnabled;
  if(soft) ctx.imageSmoothingEnabled = true;
  const blob = (x, y, ang, s) => {
    if(!soft){
      // 低画质：仅平涂接触阴影
      ctx.fillStyle = 'rgba(2,2,6,0.38)';
      ctx.beginPath(); ctx.ellipse(x + 1.5*s, y + 1.2*s, 13*s, 9*s*COS_TA, 0, 0, TAU); ctx.fill();
      return;
    }
    // 柔和接触阴影（预烘焙径向渐变）
    ctx.save();
    ctx.translate(x + 1.5*s, y + 1.2*s);
    ctx.rotate(ang);
    ctx.globalAlpha = 0.62;
    ctx.drawImage(softShadowSprite, -17*s, -12*s, 34*s, 24*s);
    ctx.restore();
    // 柔和定向投影：沿光照反方向偏移并随车体朝向拉长
    ctx.save();
    ctx.translate(x + castX*s, y + castY*s);
    ctx.rotate(ang);
    ctx.globalAlpha = 0.50;
    ctx.drawImage(softShadowSprite, -24*s, -16*s, 48*s, 32*s);
    ctx.restore();
  };
  for(const e of enemies){
    if(e.spawn>0 || v47BossHidden(e)) continue;
    blob(e.x, e.y, e.ang, e.size||1);
  }
  if(S.mode!=='over' || P.hp>0) blob(P.x, P.y, P.ang, 1);
  ctx.globalAlpha = 1;
  if(soft) ctx.imageSmoothingEnabled = prevSmooth;
}

/** 敌人 3D 总装（颜色取自 ET 表） */
function drawEnemy3(e){
  const spawnA = e.spawn > 0 ? 0.45 : 1;
  ctx.globalAlpha = spawnA;
  const look = ENEMY_LOOKS[e.type] || ENEMY_LOOKS.grunt;
  drawTank3(e.x, e.y, e.ang, e.tang,
    { hull: e.col, turret: e.col2, track: e.dark },
    { flash: e.flash > 0, size: e.size, hp: e.hp, maxhp: e.maxhp,
      barCol: e.col2, affix: e.affix, tread: e.tread || 0, kick: e.fireKick || 0,
      look: look, boss: e.type === 'boss', phase2: !!e.phase2 });
  // P1-9：2D 回退补敌车底缘暗描边（与 GL 叠加层同口径）
  if(e.spawn <= 0){
    const rr = 17.2 * (e.size || 1);
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(5,7,9,0.90)'; ctx.lineWidth = Math.max(2.2, 1.1 * ZS * 0.8) / ZS;
    ctx.beginPath(); ctx.ellipse(e.x, e.y, rr, rr * COS_TA, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  // shield 词缀：可再生的蓝色护盾泡 + 分段弧
  if(e.affix === 'shield' && e.shieldMax > 0){
    const k = clamp((e.shieldA || 0) / e.shieldMax, 0, 1);
    const zs = glTankTopZ(e.size || 1, e.type === 'boss') + 3;
    const sx = e.x + hx(zs), sy = e.y + hy(zs);
    const rr = 26*(e.size||1)*(0.82 + 0.18*k);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(100,190,255,' + (0.035 + 0.06*k).toFixed(3) + ')';
    ctx.beginPath(); ctx.ellipse(sx, sy, rr, rr*0.62*COS_TA, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(120,205,255,' + (0.18 + 0.50*k).toFixed(3) + ')';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(sx, sy, rr, rr*0.62*COS_TA, 0, 0, TAU); ctx.stroke();
    if(k > 0.02){
      ctx.strokeStyle = 'rgba(190,240,255,' + (0.45+0.40*k).toFixed(3) + ')';
      ctx.lineWidth = 3.2;
      const segs = Math.ceil(k*4);
      for(let j=0;j<segs;j++){
        const a0 = j*TAU/4 + S.t*0.8;
        ctx.beginPath(); ctx.ellipse(sx, sy, rr, rr*0.62*COS_TA, 0, a0, a0+1.1); ctx.stroke();
      }
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

/** 敌人攻击前摇的 3D 预警：狙击手的瞄准线、BOSS 的蓄力扩散环 */
function drawEnemyTelegraphs(){
  for(const e of enemies){
    if(v47BossHidden(e)) continue;   // v47.1：潜鳄下潜期间不画本体预警（只留 bossZones 的出水白环）
    if(e.type === 'boss' && v47BossIsVar(e)){ v47BDrawBossTelegraph(e, v47BMap2D, 1, 1/ZS, 1); continue; }   // v47 变体：自带蓄力环/扇面/环弹/重炮线/地面区口径
    if(e.charge <= 0) continue;
    const dfT = diffNow();
    const full = (e.type === 'boss') ? dfT.bossCharge * (e.phase2 ? 0.82 : 1) : dfT.sniperCharge;
    const k = clamp(1 - e.charge/full, 0, 1);
    if(e.type === 'sniper'){
      const z = bulletZ3 + 1;
      const ox = hx(z), oy = hy(z);
      const a = e.tang;
      const sx = e.x + Math.cos(a)*(22*(e.size||1)) + ox;
      const sy = e.y + Math.sin(a)*(22*(e.size||1)) + oy;
      const ex = sx + Math.cos(a)*560, ey = sy + Math.sin(a)*560;
      // P1-9：2D 回退狙击线同 GL 叠加层口径（暗底 + 白热亮芯虚线，世界坐标单位）
      const lwS = Math.max(3.6, 2.0 * ZS * 0.9) / ZS;
      ctx.save();
      ctx.strokeStyle = 'rgba(5,7,9,0.86)'; ctx.lineWidth = lwS + 4.2 / ZS; ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.strokeStyle = ART.tok.alertHot || '#FFFFFF';
      ctx.lineWidth = lwS; ctx.lineCap = 'butt'; ctx.setLineDash([16 * 0.55, 4 * 0.55]);
      ctx.globalAlpha = OPT.reduceFlash ? 0.95 : (0.88 + 0.12 * Math.abs(Math.sin(S.t * 26)));
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    } else if(e.type === 'boss'){
      const z = 2;
      const bx = e.x + hx(z), by = e.y + hy(z);
      const hot = !!e.phase2;
      const rr = (e.size||1) * ((hot ? 34 : 30) + 26*k);
      const radial = hot && e.bossAtk === 1;
      const c1 = hot ? '255,115,90' : '255,150,190';
      const c2 = cbAlertGlowRGB(hot);
      ctx.save();
      // P1-9：BOSS 蓄力环三层同 GL 叠加层口径（暗描边 + enemyAlert + alertHot 亮芯）
      const lwb = (hot ? 3.0 : 2.5) / ZS;
      ctx.beginPath(); ctx.ellipse(bx, by, rr, rr*COS_TA, 0, 0, TAU);
      ctx.strokeStyle = 'rgba(5,7,9,0.90)'; ctx.lineWidth = lwb + 3.6 / ZS; ctx.stroke();
      ctx.strokeStyle = ART.tok.enemyAlert; ctx.lineWidth = lwb; ctx.stroke();
      ctx.strokeStyle = ART.tok.alertHot || '#FFFFFF'; ctx.lineWidth = Math.max(2.2 / ZS, lwb * 0.62); ctx.stroke();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(' + c2 + ',' + (0.22+0.35*k).toFixed(3) + ')';
      ctx.lineWidth = 1.4;
      if(radial){
        // 环形弹幕预警：均布放射短线
        const rn = OPT.diff === 0 ? 10 : (OPT.diff === 2 ? 18 : 14);
        const r0 = 26*(e.size||1), r1 = r0 + 34 + 44*k;
        for(let j=0;j<rn;j++){
          const a2 = e.tang + j*TAU/rn;
          ctx.beginPath();
          ctx.moveTo(e.x + Math.cos(a2)*r0, e.y + Math.sin(a2)*r0);
          ctx.lineTo(e.x + Math.cos(a2)*r1, e.y + Math.sin(a2)*r1);
          ctx.stroke();
        }
      } else {
        const tt = ET.boss.spread;
        for(let j=0;j<tt;j++){
          const a2 = e.tang + (j-(tt-1)/2)*0.15;
          ctx.beginPath();
          ctx.moveTo(e.x + Math.cos(a2)*24*(e.size||1), e.y + Math.sin(a2)*24*(e.size||1));
          ctx.lineTo(e.x + Math.cos(a2)*(24*(e.size||1)+70+60*k), e.y + Math.sin(a2)*(24*(e.size||1)+70+60*k));
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }
  v47BDrawZones(v47BMap2D, 1, 1/ZS);   // v47 地面区（喷口/落石）：先预警后结算
}

/* v44.0.x 生产字段卫生化：R3A 同帧渲染内部状态（模块内 let，不挂 window、非玩法状态）。
   drawPlayer3() 在 P.inv>0 时写入本帧采样 → 同帧后续 drawParticles() 读取并回写淡出计数；字段名/取整/语义与原实现一致。 */
let R3A_STATE = null;
/** 玩家 3D 总装（颜色取自改装车间） */
function drawPlayer3(){
  const hull = PAL[(OPT.col.hull|0) % PAL.length].col;
  const tur  = PAL[(OPT.col.turret|0) % PAL.length].col;
  const trk  = PAL[(OPT.col.track|0) % PAL.length].col;
  // v44 P0-02 R3A（2D 回退渲染反馈）：整车恒不透明 —— 不再随 P.inv 把整车降到 alpha 0.62–0.95（那会把顶缘亮部混进地面，受击相位对比度掉到 2.45–3.13）。
  // 只读 P.inv/P.dashT/P.flash 做显示；不改无敌/受伤/冲刺计时，不触碰 GL 叠加层与 GL 渲染路径。
  // 无敌反馈改为「加色」提示：青色脉冲环加强 + 车体轮廓青白护盾细环随 26Hz 相位明暗（只加亮、不降车体本体亮度）。
  ctx.globalAlpha = 1;
  // 复活/冲刺护盾：贴地椭圆环（原有青色脉冲环，加色合成、略加强）
  if(P.inv>0.4 && P.dashT<=0){
    const pulse = 0.5+0.5*Math.sin(S.t*9);
    const rr = 24+3*pulse;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.22+0.26*pulse;
    ctx.strokeStyle='#8fe3ff'; ctx.lineWidth=3.4;
    ctx.beginPath(); ctx.ellipse(P.x, P.y, rr, rr*COS_TA, 0, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 0.10+0.16*pulse;
    ctx.strokeStyle='#e8fbff'; ctx.lineWidth=1.6;
    ctx.beginPath(); ctx.ellipse(P.x, P.y, rr, rr*COS_TA, 0, 0, TAU); ctx.stroke();
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  // R3A：无敌/受击窗口内不再用整车白闪（会把 hiY 顶到≈0.98 导致受击帧过冲/闪烁刺眼）；受击反馈由青白加色护盾纹 + 脉冲环承担
  const whiteFlash = P.flash > 0 && !(P.inv > 0);
  drawTank3(P.x, P.y, P.ang, P.tang,
    { hull: hull, turret: tur, track: trk },
    { flash: whiteFlash, size: 1, hp: P.hp, maxhp: P.maxhp, barCol: '#ffe0a8', look: OPT.load,
      tread: P.tread || 0, kick: P.fireKick || 0 });
  ctx.globalAlpha = 1;
  // 护盾纹闪（R3A）：无敌相位在车体内部叠柔边加色青白护盾纹（radial sheen，落在车体 bbox 内）+ 外缘青白细环；
  // 只做加色提亮、不降 alpha；闪烁 26Hz 相位但 sheen 主体维持低幅常亮，保证受击/无敌相位亮度稳定可读。
  if(P.inv > 0){
    const k1 = OPT.reduceFlash ? 0.5 : (0.5 + 0.5*Math.sin(S.t*26));
    // R3A 自适应（只读渲染侧状态，不改玩法）：受击时附近爆炸烟/火环/闪光或点光越强，车体加色护盾纹略增强以抵消遮蔽；受击白闪 P.flash 本身已抬亮时降低 sheen 防过冲。
    let hot = 0, plEVal = 0, hSm = 0, hFl = 0, hRg = 0, hLt = 0;
    try{
      for(const p of parts){
        if(p.t !== 'smoke' && p.t !== 'flash' && p.t !== 'ring') continue;
        const dd = Math.hypot(p.x - P.x, p.y - P.y);
        if(dd > 56) continue;
        const wgt = 1 - dd / 56;
        // 受击时爆炸残留烟很多（数十粒）但主要只遮不亮；真正抬亮接地的是冲击环/闪光/点光 → 烟权重压低，火环/闪光/点光主导自适应
        if(p.t === 'smoke') hSm += wgt * 0.020; else if(p.t === 'flash') hFl += wgt * 0.62; else hRg += wgt * 0.50;
      }
      if(lights.length){
        for(const L of lights){
          const dd = Math.hypot(L.x - P.x, L.y - P.y);
          if(dd > 76) continue;
          const aL = clamp(L.life / (L.max || 1), 0, 1);
          hLt += (1 - dd / 76) * aL * (L.r / 46) * 0.48;
        }
      }
      // 玩家脚下点光能量（爆炸/枪口/受击光）——接地亮度越高，护盾纹加色越强以保持受击相位可读（只读）
      const plE = pointLightAt(P.x, P.y);
      plEVal = (plE && plE.e) || 0;
    }catch(e){}
    const hotBright = hFl + hRg + hLt + Math.min(1.6, plEVal) * 0.85;   // 真正抬亮接地的分量（冲击环/闪光/点光）
    hot = hSm + hotBright;
    // 烟只遮不亮 → 低权重；冲击环/点光高权重把受击（尤其爆炸叠脚边缘帧）的 hiY 抬回可读窗口；白闪时减半防过冲
    // v2b：残烟-only 相位（hotBright<0.05，hit2 类）烟补偿系数 0.34→0.26 —— 与局部烟淡出配合后重标，避免 hit2 上侧过冲（Δ.16–.17）；hit1/爆炸相位系数不变
    const smK = (hotBright < 0.05) ? 0.26 : 0.34;
    let shBase = 0.20 + smK * Math.min(hSm, 0.45) + 0.74 * Math.min(hotBright, 1.05);
    // 中强度爆炸（0.3<hotBright<1.0）：稍加强 sheen 把 orig 对比抬过 7；≥1.0 的强爆炸自然高光已够 → 封顶回退防过冲
    if(hotBright >= 1.0) shBase = Math.min(shBase, 0.84);   // v2a：强爆炸自然高光已强，封顶由 .90 收到 .84，抑制 hit1 上侧过冲（不降常规/低爆炸 sheen）
    else if(hotBright > 0.3) shBase = Math.min(1.12, shBase + 0.11);
    // 强爆炸叠在玩家脚下（hotBright 很高）时环境本身已把 ROI 顶亮 → sheen 回退，避免受击帧过冲超出“与平静差≤0.15”
    if(hotBright > 1.30) shBase *= 0.55;
    // 受击白闪（P.flash>0）本身会把整车顶亮到 hiY≈0.98 → 此时不再叠加 sheen，避免受击帧过冲超出“与平静差≤0.15”窗口
    if(whiteFlash) shBase = 0;
    shBase = Math.min(0.98, shBase);
    try{ R3A_STATE = { hot:+hot.toFixed(3), hotBright:+hotBright.toFixed(3), shBase:+shBase.toFixed(3), flash:+(P.flash || 0).toFixed(2), inv:+(P.inv || 0).toFixed(2), plE:+plEVal.toFixed(3), hSm:+hSm.toFixed(3), hFl:+hFl.toFixed(3), hRg:+hRg.toFixed(3), hLt:+hLt.toFixed(3) }; }catch(e){}
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const ox = P.x, oy = P.y - 4;
    const gsh = ctx.createRadialGradient(ox, oy, 2, ox, oy, 18);
    gsh.addColorStop(0.00, 'rgba(140,225,255,' + (shBase * 0.34).toFixed(3) + ')');
    gsh.addColorStop(0.55, 'rgba(160,232,255,' + (shBase * (0.96 + 0.04*k1)).toFixed(3) + ')');
    gsh.addColorStop(0.86, 'rgba(195,242,255,' + (shBase * (0.76 + 0.04*k1)).toFixed(3) + ')');
    gsh.addColorStop(1.00, 'rgba(160,232,255,0)');
    ctx.fillStyle = gsh;
    ctx.beginPath(); ctx.ellipse(ox, oy, 14.0, 17.6*COS_TA, 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.10 + 0.26*k1;
    ctx.strokeStyle = '#7fe6ff'; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.ellipse(ox, oy, 20.5, 24*COS_TA, 0, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 0.05 + 0.20*k1;
    ctx.strokeStyle = '#e9fbff'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(ox, oy, 17.8, 21.3*COS_TA, 0, 0, TAU); ctx.stroke();
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  // P1-9：2D 回退补玩家常驻亮描边（与 GL 叠加层同口径：rx 15.2、亮边约 2 逻辑 px + 1px 暗边；受击/无敌不降 alpha）
  {
    const lwP = Math.max(3.6, 2.35 * ZS) / ZS;
    ctx.save();
    ctx.strokeStyle = 'rgba(5,7,9,0.90)'; ctx.lineWidth = lwP + 2.8 / ZS;
    ctx.beginPath(); ctx.ellipse(P.x, P.y, 15.2, 15.2 * COS_TA, 0, 0, TAU); ctx.stroke();
    ctx.strokeStyle = ART.tok.rim || '#FFF4DC'; ctx.lineWidth = lwP;
    ctx.beginPath(); ctx.ellipse(P.x, P.y, 15.2, 15.2 * COS_TA, 0, 0, TAU); ctx.stroke();
    // P1b-6：白热芯与 GL 叠加层同口径（受击/无敌同样常驻）
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = Math.max(2.6, lwP * ZS) / ZS;
    ctx.beginPath(); ctx.ellipse(P.x, P.y, 15.2, 15.2 * COS_TA, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }
}

/** 弹丸：离地 bulletZ3 绘制，带拖尾 */
function drawBullets3(){
  if(!bullets.length) return;
  const oX = hx(bulletZ3), oY = hy(bulletZ3);
  ctx.globalCompositeOperation = 'lighter';
  for(const b of bullets){
    const sp = Math.hypot(b.vx,b.vy) || 1;
    const tl = b.friendly ? 16 : 12;
    const tx = b.x - b.vx/sp*tl, ty = b.y - b.vy/sp*tl;
    ctx.strokeStyle = b.friendly ? 'rgba(255,214,130,0.44)' : cbEnemyShot('trail', 0.44);
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(tx + oX, ty + oY); ctx.lineTo(b.x + oX, b.y + oY); ctx.stroke();
    ctx.fillStyle = b.friendly ? '#fff6d0' : cbEnemyShot('body');
    ctx.fillRect(b.x + oX - 3, b.y + oY - 3, 6, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(b.x + oX - 1, b.y + oY - 1, 2, 2);
  }
  ctx.globalCompositeOperation = 'source-over';
}

/** 冲刺残影：贴地椭圆剪影 */
function drawGhosts3(){
  for(const g of ghosts){
    const a = clamp(g.life/g.max, 0, 1);
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.rotate(g.ang);
    ctx.scale(1, COS_T);
    ctx.fillStyle = 'rgba(143,208,255,'+(a*0.22).toFixed(3)+')';
    ctx.fillRect(-13, -13, 26, 26);
    ctx.fillStyle = 'rgba(190,236,255,'+(a*0.34).toFixed(3)+')';
    ctx.fillRect(-13, -13, 5, 26); ctx.fillRect(8, -13, 5, 26);
    ctx.restore();
  }
}

function drawTiles(layer){
  if(!tileSprites) return;
  const ts = tileSprites;
  const vb = viewBounds();
  const gx0 = Math.max(0, Math.floor(vb.x0/T)-1), gx1 = Math.min(GW-1, Math.ceil(vb.x1/T)+1);
  const gy0 = Math.max(0, Math.floor(vb.y0/T)-1), gy1 = Math.min(GH-1, Math.ceil(vb.y1/T)+1);
  for(let gy=gy0;gy<=gy1;gy++) for(let gx=gx0;gx<=gx1;gx++){
    const t=grid[gy*GW+gx];
    if(t===0) continue;
    if(!tileVisible(gx, gy, 24)) continue;
    const x=gx*T, y=gy*T;
    if(layer==='under'){
      if(t===BRICK)      ctx.drawImage(ts.brick[(gx*3+gy*5)&3], x, y, T, T);
      else if(t===STEEL) ctx.drawImage(ts.steel, x, y, T, T);
      else if(t===WATER) drawWater(x,y,gx,gy);
    } else if(t===GRASS){
      ctx.drawImage(ts.grass[(gx+gy)&1], x, y, T, T);
    }
  }
}
