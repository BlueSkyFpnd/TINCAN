/* ---------- 改装车间 ---------- */
let gSlot = 0;

function garageLayout(){
  const nSlots = SLOT_KEYS.length;
  const tabW = Math.min(116, Math.floor((W-56-(nSlots-1)*8)/nSlots));
  const totalW = nSlots*tabW + (nSlots-1)*8;
  const tabsX = (W-totalW)/2;
  const tabY = Math.round(H*0.105);
  const tabH = Math.max(26, Math.round(H*0.068));
  const tabs = SLOT_KEYS.map((k,i)=>({ k:k, i:i, x: tabsX+i*(tabW+8), y: tabY, w: tabW, h: tabH }));

  const botY = H - 50;
  const colY = botY - 46;
  const cols = W >= 1000 ? 4 : (W >= 780 ? 3 : 2);
  const gw = Math.min(W-56-200, 940);        // 右侧留 200 给成品预览
  let gx = (W-gw)/2;
  // v47：按 owned 过滤显示（保留部件真实索引 i：OPT.load 存的是真实索引；未拥有时与 v46 完全一致）
  const gKey = SLOT_KEYS[gSlot];
  const items = PARTS[gKey].map((it,i)=>({ it:it, i:i })).filter(o => v47PartOwned(gKey, o.i));
  // v47：车体 9 件（已购炉心）在 3 列布局下第 9 格会落到右下成品预览面板下方 → 网格左移 96；
  //      未拥有(8 件)/其他槽/4 列/2 列时 gx 与 v46 逐像素一致（对旧布局零回归）
  if(cols === 3 && gKey === 'hull' && items.length > 8) gx = Math.max(28, gx - 96);
  // v47.1：2 列窄屏（逻辑 630×420 / 540×420）网格居中时会压到右下的成品预览面板（v46 既有布局）→ 左移到预览左侧（大尺寸 3/4 列不受影响）
  if(cols === 2) gx = Math.max(28, Math.min(gx, W - 188 - gw));
  const rows = Math.ceil(items.length/cols);
  const gy = Math.round(H*0.235);
  const avail = Math.max(60, colY - 10 - gy);
  // v47.1：hull 追加到 11 项后 2 列窄屏（逻辑 630×420 / 540×420）是 6 行，旧的 cellH 下限 42 会让 6×42+5×10 越过 colY 压到色板和按钮 →
  //        只有「按 42 排不下」时才把行距收到 6 并允许格子缩到 24；常规尺寸（960×630 / 780×690 / 960×600）仍走原公式、逐像素不变
  const tight = (rows*42 + (rows-1)*10) > avail;
  const gap = tight ? 6 : 10;
  const cellH = tight ? Math.max(24, Math.min(94, (avail - (rows-1)*gap)/rows)) : Math.min(94, (avail - (rows-1)*gap)/rows);
  const cellW = (gw - (cols-1)*12)/cols;
  const cells = items.map((o,k)=>({
    i:o.i, it:o.it,
    x: gx + (k%cols)*(cellW+12),
    y: gy + Math.floor(k/cols)*(cellH+gap),
    w: cellW, h: cellH
  }));

  const sw = 32, sgap = 10;
  const palIdx = [];                         // v47：配色同样按 owned 过滤（真实索引）；未拥有时与 v46 逐像素一致
  for(let i=0;i<PAL.length;i++) if(v47PalOwned(i)) palIdx.push(i);
  const stotal = palIdx.length*sw + (palIdx.length-1)*sgap;
  const sx0 = (W-stotal)/2;
  const swatches = palIdx.map((pi,k)=>({ i:pi, x: sx0+k*(sw+sgap), y: colY, w: sw, h: sw }));

  const bw = Math.min(190, (gw-30)/2);
  return {
    tabs: tabs, cells: cells, swatches: swatches, colY: colY,
    showCol: !!COLORABLE[SLOT_KEYS[gSlot]],
    go:   { x: W/2-bw-12, y: botY, w: bw, h: 44, label:'出发' },
    back: { x: W/2+12,    y: botY, w: bw, h: 44, label:'返回' }
  };
}

function drawGarage(){
  ctx.fillStyle='#0b0912'; ctx.fillRect(0,0,W,H);
  const L = garageLayout();

  cnFit('改装车间', 24, Math.round(H*0.075), 20, 'rgba(255,200,150,0.9)', 'left', W*0.42, 'bold');

  // 成品预览：右下角，按当前改装实时渲染（与战斗内 3D 外观一致）；U3：预览底 panelSolid 切角面板
  const pvx = W - 84, pvy = Math.round(H * 0.74);
  uiPanel(pvx - 96, pvy - 62, 192, 152, { fill: ART.tok.panelSolid || '#0E1216', stripe: 0 });
  ctx.save();
  ctx.fillStyle = 'rgba(255,176,96,0.05)';
  ctx.beginPath(); ctx.ellipse(pvx, pvy + 14, 84, 34*COS_TA, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(255,176,96,0.22)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(pvx, pvy + 14, 84, 34*COS_TA, 0, 0, TAU); ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.translate(pvx, pvy);
  ctx.scale(2.6, 2.6);
  ctx.transform(COS_YAW, SIN_YAW * COS_T, -SIN_YAW, COS_YAW * COS_T, 0, 0);
  drawTank3(0, 0, -Math.PI/2, -Math.PI/2 + Math.sin(S.t*0.7)*0.6,
    { hull: partPal('hull').col, turret: partPal('turret').col, track: partPal('track').col },
    { flash: false, look: OPT.load });
  ctx.restore();
  cnFit('成品预览', pvx, pvy + 46, 13, 'rgba(255,200,150,0.8)', 'center', 130);

  for(const t of L.tabs){
    const on = (t.i===gSlot), hv = inRect(mouse,t) && !touchMode;
    uiPanel(t.x, t.y, t.w, t.h, { fill: on ? 'rgba(240,169,80,0.16)' : (hv ? 'rgba(42,52,60,0.95)' : 'rgba(20,24,28,0.92)'), main: on, border: on ? ART.tok.primary : (hv ? ART.tok.primaryHi : ART.tok.border), stripe: on ? undefined : 0 });
    cnFit(SLOT_NAMES[t.k], t.x+t.w/2, t.y+t.h/2+6, Math.min(17, Math.round(t.h*0.45)),
      on ? ART.tok.primaryHi : (hv ? ART.tok.text : 'rgba(220,216,208,0.88)'), 'center', t.w-8, on?'bold':'');
  }

  const key = SLOT_KEYS[gSlot];
  const sel = OPT.load[key];
  for(const c of L.cells){
    const on = (c.i===sel), hv = inRect(mouse,c) && !touchMode;
    // U3：选中行 —— panelCard 底 + 左 4px primary 竖条；未选 border；hover 外框 primaryHi
    uiPanel(c.x, c.y, c.w, c.h, { fill: on ? 'rgba(20,24,28,0.96)' : (hv ? 'rgba(28,34,39,0.95)' : 'rgba(16,20,24,0.92)'), main: false, stripe: 0, border: on ? ART.tok.primary : (hv ? ART.tok.primaryHi : ART.tok.border) });
    if(on){ ctx.fillStyle = ART.tok.primary || '#F0A950'; ctx.fillRect(c.x, c.y + 4, 4, c.h - 8); }

    const tw2 = Math.min(c.h-10, c.w*(LANG === 'en' ? 0.27 : 0.42));   // i18n：英文描述更长，EN 下缩略图让位给文字
    drawThumb(c.x + tw2/2 + 6, c.y + c.h/2, Math.min(2.0, (tw2-8)/28), key, c.i, -Math.PI/2, 0);

    const tx = c.x + tw2 + (LANG === 'en' ? 12 : 14);
    const tw3 = c.w - tw2 - (LANG === 'en' ? 14 : 20);   // i18n：EN 文字区 226-61-14=151px，容纳最长 140.5px（9px）
    const fs = Math.min(17, Math.max(10, Math.round(c.h*0.26)));
    cnFit(c.it.n, tx, c.y + c.h*0.41, fs, on ? ART.tok.primaryHi : (ART.tok.text || '#F0ECE2'), 'left', tw3, on?'bold':'');
    if(c.it.d) cnClip(c.it.d, tx, c.y + c.h*0.73, Math.max(9, fs-3), 'rgba(214,210,200,0.86)', 'left', tw3);   // v47.1：长描述缩到 9px 仍放不下则省略号截断，不压到邻格
  }

  if(L.showCol){
    cnFit('配色', Math.max(20, L.swatches[0].x-52), L.colY+22, 14, 'rgba(150,142,180,0.85)', 'left', 48);
    for(const sw of L.swatches){
      const on = (OPT.col[key]===sw.i), hv = inRect(mouse,sw) && !touchMode;
      const pp = PAL[sw.i];
      ctx.fillStyle = pp.col; ctx.fillRect(sw.x, sw.y, sw.w, sw.h);
      ctx.fillStyle = pp.dark; ctx.fillRect(sw.x, sw.y+sw.h-6, sw.w, 6);
      ctx.strokeStyle = on ? '#ffffff' : (hv?'rgba(220,210,255,0.85)':'rgba(0,0,0,0.5)');
      ctx.lineWidth = on?3:1.5;
      ctx.strokeRect(sw.x+1, sw.y+1, sw.w-2, sw.h-2);
    }
  }

  uiBtn(L.go, L.go.label, { main: true, fs: 20 });
  uiBtn(L.back, L.back.label, { main: false, fs: 20 });
}

function clickGarage(p){
  const L = garageLayout();
  for(const t of L.tabs){
    if(inRect(p,t)){ gSlot = t.i; SFX.ui(); return; }
  }
  const key = SLOT_KEYS[gSlot];
  for(const c of L.cells){
    if(!inRect(p,c)) continue;
    OPT.load[key] = c.i; saveOpt(); SFX.ui();
    ring(c.x+c.w/2, c.y+c.h/2, '#ffcf8a', 4, 34, 0.3);
    return;
  }
  if(L.showCol){
    for(const sw of L.swatches){
      if(!inRect(p,sw)) continue;
      OPT.col[key] = sw.i; saveOpt(); SFX.ui();
      ring(sw.x+sw.w/2, sw.y+sw.h/2, '#ffe0a8', 3, 22, 0.3);
      return;
    }
  }
  if(inRect(p, L.go)){ SFX.pick(); startGame(S.sel); return; }
  if(inRect(p, L.back)){ SFX.ui(); S.mode='title'; return; }
}

