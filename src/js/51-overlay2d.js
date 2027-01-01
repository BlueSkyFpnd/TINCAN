/* ---------- 2D 叠加层：把粒子/灯光/血条/预警投影到透明 UI Canvas 上 ---------- */
function drawGLOverlay2D(){
  if(!GL) return;
  const Z = ZS;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  // 子弹暗描边（§2.9）：先画深色描边环（source-over），再画加色拖尾
  ctx.globalCompositeOperation = 'source-over';
  for(const b of bullets){
    if(b.dead) continue;
    const q0 = glProjectDevice(b.x, b.y, bulletZ3);
    ctx.strokeStyle = 'rgba(5,7,9,0.9)'; ctx.lineWidth = Math.max(2.4, 1.6 * Z * 0.55);
    ctx.beginPath(); ctx.arc(q0.x, q0.y, 6.9 * Z, 0, TAU); ctx.stroke();
  }

  // 子弹拖尾
  ctx.globalCompositeOperation = 'lighter';
  for(const b of bullets){
    if(b.dead) continue;
    const q0 = glProjectDevice(b.x, b.y, bulletZ3), q1 = glProjectDevice(b.x - b.vx * 0.045, b.y - b.vy * 0.045, bulletZ3);
    ctx.strokeStyle = b.friendly ? 'rgba(255,220,140,0.48)' : 'rgba(255,100,130,0.46)';
    ctx.lineWidth = Math.max(1.2, 3.4 * Z * 0.55);
    ctx.beginPath(); ctx.moveTo(q0.x, q0.y); ctx.lineTo(q1.x, q1.y); ctx.stroke();
  }

  // 点光光晕
  if(glowSprites && lights.length){
    for(const L of lights){
      const a = clamp(L.life / L.max, 0, 1);
      const r = L.r * (0.55 + 0.45 * a);
      const p = glProjectDevice(L.x, L.y, 12);
      const img = glowSprites[L.tint] || glowSprites[0];
      if(!img) continue;
      // P1-A：爆炸/枪口点光光晕贴近玩家时淡出，避免加色光晕把玩家亮环与车体洗掉
      const dP = Math.hypot(L.x - P.x, L.y - P.y);
      // P2-1 评估：仅 GL+新 FX 渲染路径（gpuP）把旧 2D 点光晕同步收紧到 24–72px、下限 0.10、峰值 ×0.78 → 减大白晕、让新火/烟/碎屑主导；
      // qlt=0 / gl=0 的 2D 回退保持 v43 原参数（22–62px/0.12/×0.85），逐像素不变。
      const _glFxGlow = !!(GL && GL.fx && GL.fx.enabled && (OPT.perf | 0) >= 1);   // 与下方 gpuP 同义；此处先声明避免 TDZ
      const cutG = _glFxGlow ? (dP < 24 ? 0.10 : (dP < 72 ? 0.10 + 0.90 * (dP - 24) / 48 : 1))
                             : (dP < 22 ? 0.12 : (dP < 62 ? 0.12 + 0.88 * (dP - 22) / 40 : 1));
      ctx.globalAlpha = a * (_glFxGlow ? 0.78 : 0.85) * cutG;
      if(_glFxGlow) ctx.drawImage(img, p.x - r*Z, p.y - r*Z, r*2*Z, r*2*Z);   // v49.2：GL FX 下点光光晕为 camera-facing 正圆（不再随俯仰压成椭圆）
      else ctx.drawImage(img, p.x - r*Z, p.y - r*Z*COS_TA, r*2*Z, r*2*Z*COS_TA);
    }
  }

  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'lighter';
  // P1b-4 FX2：GL 模式（qlt≥1）下 spark/flash 由 GPU 粒子接管（互斥；2D 回退仍走本循环）
  const gpuP = !!(GL.fx && GL.fx.enabled && (OPT.perf | 0) >= 1);
  for(const p of parts){
    const a = clamp(p.life / p.max, 0, 1);
    if(gpuP && (p.t === 'spark' || p.t === 'flash')) continue;
    if(p.t === 'spark'){
      const q0 = glProjectDevice(p.x, p.y, 14), q1 = glProjectDevice(p.x - p.vx*0.02, p.y - p.vy*0.02, 14);
      ctx.strokeStyle = p.col; ctx.globalAlpha = a;
      ctx.lineWidth = Math.max(1, p.size * Z * 0.55);
      ctx.beginPath(); ctx.moveTo(q0.x, q0.y); ctx.lineTo(q1.x, q1.y); ctx.stroke();
    } else if(p.t === 'ring'){
      // P1-01：GL/FX 启用时，explode() 的两个旧式粗亮 2D 冲击环由 FX3 新材质环面片接管（更细/更短命/更低峰值、加色近玩家只收紧）；
      // 其它功能性提示环（冲刺青环/炮口环/拾取环等）照旧 2D 绘制；qlt=0/gl=0 不走本分支（保留原 2D 回退，逐像素不变）。
      if(gpuP && ((p.max === 0.42 && p.r1 > 30 && p.col !== '#8fd0ff') || (p.max === 0.25 && p.col === '#fff3c4'))) continue;
      const k = 1 - a, rr = lerp(p.r0, p.r1, k*k*0.4 + k*0.6);
      const q0 = glProjectDevice(p.x, p.y, 3);
      ctx.strokeStyle = p.col; ctx.globalAlpha = a * 0.9;
      ctx.lineWidth = (5*a + 1) * Z * 0.55;
      ctx.beginPath(); ctx.ellipse(q0.x, q0.y, rr*Z, rr*Z*COS_TA, 0, 0, TAU); ctx.stroke();
    } else if(p.t === 'flash'){
      const q0 = glProjectDevice(p.x, p.y, 12);
      ctx.globalAlpha = a; ctx.fillStyle = p.col;
      ctx.beginPath(); ctx.arc(q0.x, q0.y, (4 + 8*a) * Z * 0.45, 0, TAU); ctx.fill();
    }
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  for(const p of parts){
    const a = clamp(p.life / p.max, 0, 1);
    if(gpuP && (p.t === 'smoke' || p.t === 'dust')) continue;   // FX2：烟/尘走 GPU 粒子（被坦克深度遮挡，不再糊住玩家）
    // FX4a：GL 且 qlt≥1 时 3D 弹壳池接管 casing → 2D overlay 跳过，绝不重复绘制；qlt=0 / gl=0 / 池未就绪仍走下方原 2D 矩形
    if(p.t === 'casing' && gpuP && GL.fx.casings && GL.fx.casings.ready) continue;
    if(p.t === 'smoke'){
      const r = p.size * (2.0 - a);
      const q0 = glProjectDevice(p.x, p.y, 18);
      // 可读性：烟团贴近玩家车体时淡出（爆炸烟不糊住玩家与描边；纯视觉，不改粒子寿命/数值）
      const dP = Math.hypot(p.x - P.x, p.y - P.y);
      const cut = dP < 36 ? 0 : (dP < 64 ? (dP - 36) / 28 : 1);
      ctx.globalAlpha = a * 0.50 * cut; ctx.fillStyle = p.col;
      ctx.beginPath(); ctx.ellipse(q0.x, q0.y, r*Z, r*Z*COS_TA, 0, 0, TAU); ctx.fill();
    } else if(p.t === 'dust'){
      const q0 = glProjectDevice(p.x, p.y, 3);
      ctx.globalAlpha = a * 0.28; ctx.fillStyle = p.col;
      ctx.beginPath(); ctx.ellipse(q0.x, q0.y, p.size*Z, p.size*Z*COS_TA, 0, 0, TAU); ctx.fill();
    } else if(p.t === 'deb' || p.t === 'casing'){
      const q0 = glProjectDevice(p.x, p.y, 10);
      const sz = p.size * Z * 0.72;
      if(p.t === 'deb' && gpuP){
        // P2-1：GL+新 FX 启用时接管 gameplay 2D 弹片——不再画深褐小方块，按粒子自身数据确定性选变体绘制不规则受火金属碎块。
        // 仅渲染替代（源-over 2D 叠加），不改 parts/RNG、不增 GL draw call/粒子预算；qlt=0/gl=0/池外仍走下方旧方块路径。
        const hv = _ar(p.x * 0.37 + p.y * 0.61 + p.size * 1.73 + p.max * 3.17);
        const v = Math.floor(hv * 3) % 3;
        const sx = _ar(p.x * 1.91 - p.y * 0.57 + 5.3) > 0.5 ? 1 : -1;
        const sy = 0.82 + _ar(p.x * 0.53 + p.y * 2.17 + p.rot * 0.31) * 0.36;
        ctx.save(); ctx.translate(q0.x, q0.y); ctx.rotate(p.rot); ctx.scale(sx * sz * 0.68, sy * sz * 0.68);
        ctx.beginPath();
        if(v === 0){ ctx.moveTo(1.05, 0.04); ctx.lineTo(0.22, -0.44); ctx.lineTo(-0.82, -0.30); ctx.lineTo(-0.55, 0.10); ctx.lineTo(-0.12, 0.43); ctx.lineTo(0.46, 0.31); }
        else if(v === 1){ ctx.moveTo(1.12, -0.07); ctx.lineTo(0.27, -0.35); ctx.lineTo(-1.0, 0.09); ctx.lineTo(-0.25, 0.34); ctx.lineTo(0.5, 0.2); }
        else { ctx.moveTo(1.0, 0.02); ctx.lineTo(-0.72, -0.46); ctx.lineTo(-0.33, 0.05); ctx.lineTo(-0.80, 0.40); ctx.lineTo(0.55, 0.23); }
        ctx.closePath();
        // 受火金属：迎火前缘暖橙→棕铜→背火焦褐（局部线性渐变随形旋转）
        const gr = ctx.createLinearGradient(0.9, -0.28, -0.75, 0.26);
        gr.addColorStop(0, 'rgb(255,176,96)'); gr.addColorStop(0.30, 'rgb(222,120,58)'); gr.addColorStop(0.65, 'rgb(132,72,42)'); gr.addColorStop(1, 'rgb(58,34,24)');
        ctx.globalAlpha = Math.min(1, a * 1.28);
        ctx.fillStyle = gr; ctx.fill();
        ctx.lineJoin = 'round'; ctx.lineWidth = 0.10; ctx.strokeStyle = 'rgba(255,152,82,0.55)'; ctx.stroke();
        // 迎火前缘细白热高光（小面积；不进 GL 加色预算/Bloom）
        if(v !== 2){ ctx.lineCap = 'round'; ctx.lineWidth = 0.075; ctx.strokeStyle = 'rgba(255,224,168,0.78)'; ctx.beginPath(); ctx.moveTo(0.12, -0.04); ctx.lineTo(0.62, 0.015); ctx.stroke(); }
        ctx.restore();
      } else {
        ctx.globalAlpha = (p.t === 'casing') ? Math.min(1, a*1.9) : a;
        ctx.save(); ctx.translate(q0.x, q0.y); ctx.rotate(p.rot);
        ctx.fillStyle = p.col;
        if(p.t === 'casing'){
          ctx.fillRect(-sz*0.95, -sz*0.34, sz*1.9, sz*0.68);
          ctx.strokeStyle = 'rgba(48,30,10,0.6)'; ctx.lineWidth = 1; ctx.strokeRect(-sz*0.95, -sz*0.34, sz*1.9, sz*0.68);
          ctx.fillStyle = 'rgba(255,250,220,0.85)'; ctx.fillRect(-sz*0.55, -sz*0.30, sz*0.7, sz*0.20);
        } else {
          ctx.fillRect(-sz/2, -sz/2, sz, sz);
        }
        ctx.restore();
      }
    }
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';

  // 玩家常驻亮描边（P0-2：贴轮廓 rx 15.2·Z、亮边约 2 逻辑 px + 外侧 1px 暗边；常驻不随受击/无敌衰减）
  if(S.mode !== 'over' || P.hp > 0){
    const q0 = glProjectDevice(P.x, P.y, 1);
    ctx.save();
    const lwP = Math.max(3.6, 2.35 * Z);
    ctx.strokeStyle = 'rgba(5,7,9,0.90)'; ctx.lineWidth = lwP + 2.8;
    ctx.beginPath(); ctx.ellipse(q0.x, q0.y, 15.2 * Z, 15.2 * Z * COS_TA, 0, 0, TAU); ctx.stroke();
    ctx.strokeStyle = ART.tok.rim || '#FFF4DC';
    ctx.lineWidth = lwP;
    ctx.beginPath(); ctx.ellipse(q0.x, q0.y, 15.2 * Z, 15.2 * Z * COS_TA, 0, 0, TAU); ctx.stroke();
    // 亮芯（白热细线，同预警环的「警示色 + 热芯」结构；受击/无敌时同样常驻）
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(2.6, lwP * 1.0);
    ctx.beginPath(); ctx.ellipse(q0.x, q0.y, 15.2 * Z, 15.2 * Z * COS_TA, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  // 敌车底缘暗描边（§2.9：1px 暗描边，避免在亮地面上散开）
  ctx.save();
  ctx.strokeStyle = 'rgba(5,7,9,0.90)';
  ctx.lineWidth = Math.max(2.2, 1.1 * Z * 0.8);
  for(const e of enemies){
    if(e.spawn > 0 || e.type === 'boss') continue;   // v44：BOSS 外形已扩为宽肩装甲，旧小车底圆描边不再贴合，改由 3D 冷钢轮廓/深度自证
    const q0 = glProjectDevice(e.x, e.y, 0);
    const rr = 17.2 * (e.size || 1) * Z;
    ctx.beginPath(); ctx.ellipse(q0.x, q0.y, rr, rr * COS_TA, 0, 0, TAU); ctx.stroke();
  }
  ctx.restore();

  // 敌人出现预警环（§2.9：≥12% 填充 + 暗描边 + 警示色环 + 白热亮芯，闪烁下限 0.86）
  for(const e of enemies){
    if(e.spawn > 0){
      const k = 1 - e.spawn / 0.85, rr = 32 * (1 - k) + 12;
      const q0 = glProjectDevice(e.x, e.y, 0);
      const rx = rr * Z, ry = rr * Z * COS_TA;
      const lwm = Math.max(4.2, 1.9 * Z);
      ctx.save();
      ctx.fillStyle = cbAlertFill(0.15);
      ctx.beginPath(); ctx.ellipse(q0.x, q0.y, rx, ry, 0, 0, TAU); ctx.fill();
      ctx.globalAlpha = OPT.reduceFlash ? 0.93 : (0.86 + 0.14 * Math.abs(Math.sin(S.t * 22)));
      ctx.strokeStyle = 'rgba(5,7,9,0.92)'; ctx.lineWidth = lwm + 3.6;
      ctx.stroke();
      ctx.strokeStyle = ART.tok.enemyAlert; ctx.lineWidth = lwm;
      ctx.stroke();
      ctx.strokeStyle = ART.tok.alertHot || '#FFFFFF'; ctx.lineWidth = Math.max(2.2, lwm * 0.62);
      ctx.stroke();
      ctx.restore();
    }
  }
  // 词缀护盾泡（与 2D 版同源数值，仅做投影近似）
  for(const e of enemies){
    if(e.spawn > 0 || e.affix !== 'shield' || !(e.shieldMax > 0)) continue;
    const k = clamp((e.shieldA || 0) / e.shieldMax, 0, 1);
    const q0 = glProjectDevice(e.x, e.y, glTankTopZ(e.size || 1, e.type === 'boss') + 3);
    const rr = 26 * (e.size || 1) * (0.82 + 0.18 * k) * Z;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(80,170,255,0.06)';
    ctx.strokeStyle = 'rgba(125,215,255,' + (0.35 + 0.3 * k).toFixed(3) + ')';
    ctx.lineWidth = Math.max(1.5, 2.2 * Z * 0.55);
    ctx.beginPath(); ctx.ellipse(q0.x, q0.y, rr, rr * 0.86, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // 玩家无敌/冲刺环提示（简化）
  if(P.inv > 0.4 && P.dashT <= 0){
    const q0 = glProjectDevice(P.x, P.y, 0);
    ctx.globalAlpha = 0.35 + 0.2 * Math.sin(S.t * 10);
    ctx.strokeStyle = '#8fe3ff'; ctx.lineWidth = Math.max(2, 2.4 * Z * 0.55);
    ctx.beginPath(); ctx.ellipse(q0.x, q0.y, 27*Z, 27*Z*COS_TA, 0, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // 血条（与 2D 版相同的显隐规则：受伤才显示）
  const drawBar = (x, y, z, size, hp, maxhp, col) => {
    if(!(maxhp && hp < maxhp && hp > 0)) return;
    const q0 = glProjectDevice(x, y, z);
    const bw = 22 * (size || 1) * Z, bh = Math.max(3, 3.4 * Z);
    ctx.fillStyle = 'rgba(0,0,0,0.62)'; ctx.fillRect(q0.x - bw/2, q0.y, bw, bh);
    ctx.fillStyle = col || '#fff'; ctx.fillRect(q0.x - bw/2, q0.y, bw * clamp(hp / maxhp, 0, 1), bh);
  };
  for(const e of enemies){
    if(e.spawn > 0 || v47BossHidden(e)) continue;   // v47.1：潜鳄下潜期间不画头顶血条
    drawBar(e.x, e.y, glTankTopZ(e.size || 1, e.type === 'boss') + 12, e.size || 1, e.hp, e.maxhp, e.col2);
  }
  if(S.mode !== 'over' || P.hp > 0) drawBar(P.x, P.y, glTankTopZ(1, false) + 12, 1, P.hp, P.maxhp, '#ffe0a8');

  // 敌人攻击预警（狙击线 / BOSS 环）
  for(const e of enemies){
    if(e.spawn > 0 || v47BossHidden(e)) continue;   // v47.1：潜鳄下潜期间不画本体预警
    if(e.type === 'boss' && v47BossIsVar(e)){ v47BDrawBossTelegraph(e, v47BMapGL, ZS, 1, ZS); continue; }   // v47 变体（蓄力环/扇面/环弹/重炮线）
    if(!(e.charge > 0)) continue;
    if(e.type === 'sniper'){
      const p0 = { x:e.x + Math.cos(e.tang)*18, y:e.y + Math.sin(e.tang)*18 };
      const q0 = glProjectDevice(p0.x, p0.y, bulletZ3 + 1);
      const q1 = glProjectDevice(p0.x + Math.cos(e.tang)*420, p0.y + Math.sin(e.tang)*420, bulletZ3 + 1);
      const lwS = Math.max(3.6, 2.0 * Z * 0.9);
      ctx.save();
      // 暗描边底线
      ctx.strokeStyle = 'rgba(5,7,9,0.86)'; ctx.lineWidth = lwS + 4.2; ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(q0.x, q0.y); ctx.lineTo(q1.x, q1.y); ctx.stroke();
      // 白热亮芯虚线（占空比 80%，保证虚线间隔不削弱辨认）
      ctx.strokeStyle = ART.tok.alertHot || '#FFFFFF';
      ctx.lineWidth = lwS; ctx.setLineDash([16 * Z * 0.55, 4 * Z * 0.55]); ctx.lineCap = 'butt';
      ctx.globalAlpha = OPT.reduceFlash ? 0.95 : (0.88 + 0.12 * Math.abs(Math.sin(S.t * 26)));
      ctx.beginPath(); ctx.moveTo(q0.x, q0.y); ctx.lineTo(q1.x, q1.y); ctx.stroke();
      ctx.restore();
    } else if(e.type === 'boss'){
      const rr = 22 + 5 * (e.phase || 0), q0 = glProjectDevice(e.x, e.y, 2);
      const lwb = Math.max(4, 1.8 * Z);
      ctx.save();
      ctx.beginPath(); ctx.ellipse(q0.x, q0.y, rr*Z, rr*Z*COS_TA, 0, 0, TAU);
      ctx.strokeStyle = 'rgba(5,7,9,0.9)'; ctx.lineWidth = lwb + 3.6; ctx.stroke();
      ctx.strokeStyle = ART.tok.enemyAlert; ctx.lineWidth = lwb; ctx.stroke();
      ctx.strokeStyle = ART.tok.alertHot || '#FFFFFF'; ctx.lineWidth = Math.max(2.2, lwb * 0.62); ctx.stroke();
      ctx.strokeStyle = ART.tok.enemyAlert; ctx.lineWidth = lwb;
      for(let i = 0; i < 6; i++){
        const a0 = i * Math.PI / 3 + 0.4, a1 = a0 - 0.26;
        const B0 = glProjectDevice(e.x + Math.cos(a0)*rr, e.y + Math.sin(a0)*rr, 2);
        const B1 = glProjectDevice(e.x + Math.cos(a1)*rr, e.y + Math.sin(a1)*rr, 2);
        ctx.beginPath(); ctx.moveTo(B0.x, B0.y); ctx.lineTo(B1.x, B1.y); ctx.stroke();
      }
      ctx.restore();
    }
  }
  v47BDrawZones(v47BMapGL, ZS, 1);   // v47 地面区（喷口/落石）叠加预警
  ctx.restore();
}

