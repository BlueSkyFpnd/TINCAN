/* ---------- 文本 ---------- */
function txt(s,x,y,size,col,align,bold){
  s = tr(s);
  size = Math.round(size * (OPT.ui||1));
  ctx.font = (bold===false?'':'bold ')+size+'px "Courier New",ui-monospace,monospace';
  ctx.textAlign = align||'left';
  ctx.textBaseline='alphabetic';
  ctx.fillStyle=col; ctx.fillText(s,x,y);
}
const CJKFONT = 'system-ui,"PingFang SC","Noto Sans CJK SC",sans-serif';
function cn(s,x,y,size,col,align,w){
  s = tr(s);
  size = Math.round(size * (OPT.ui||1));
  ctx.font = (w?w+' ':'')+size+'px '+CJKFONT;
  ctx.textAlign = align||'left';
  ctx.textBaseline='alphabetic';
  ctx.fillStyle=col; ctx.fillText(s,x,y);
}
/* 过长就自动缩字号，窄屏不会溢出 */
function cnFit(s,x,y,size,col,align,maxW,w){
  s = tr(s);
  let sz = Math.round(size * (OPT.ui||1));
  ctx.textAlign = align||'left';
  ctx.textBaseline='alphabetic';
  do {
    ctx.font = (w?w+' ':'')+sz+'px '+CJKFONT;
    if(ctx.measureText(s).width <= maxW || sz <= 9) break;
    sz -= 1;
  } while(true);
  ctx.fillStyle=col; ctx.fillText(s,x,y);
}
/* v47.1：放不下就缩字号，缩到 9px 仍放不下则截断加省略号 —— 车间里长描述（如新解锁车体）不会溢出到相邻格/预览面板上 */
function cnClip(s,x,y,size,col,align,maxW,w){
  s = tr(s);
  let sz = Math.round(size * (OPT.ui||1));
  ctx.textAlign = align||'left';
  ctx.textBaseline='alphabetic';
  const setF = function(z){ ctx.font = (w?w+' ':'')+z+'px '+CJKFONT; };
  setF(sz);
  while(sz > 9 && ctx.measureText(s).width > maxW){ sz -= 1; setF(sz); }
  if(ctx.measureText(s).width > maxW){
    const ell = '…';
    let lo = 0, hi = s.length;
    while(lo < hi){
      const mid = Math.ceil((lo+hi)/2);
      setF(sz);
      if(ctx.measureText(s.slice(0, mid) + ell).width <= maxW) lo = mid; else hi = mid - 1;
    }
    s = s.slice(0, lo) + ell;
  }
  ctx.fillStyle=col; ctx.fillText(s,x,y);
}

/* ---------- P1b-5 UI 形状级语言（Canvas2D；只换形状/颜色/动效，不改布局与命中矩形） ---------- */
const hudPip = { hp: -1, t: -9 };
function uiCutPath(x, y, w, h, c){   // 右上 + 左下 4px 45° 切角
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w - c, y); ctx.lineTo(x + w, y + c);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + c, y + h); ctx.lineTo(x, y + h - c);
  ctx.closePath();
}
/* uiPanel：暗钢面板 —— 底 panelHud/panelCard、右上+左下切角、1px border 外框、顶部 4px(主)/2px(次) 强调条、内侧 1px 暗线 */
function uiPanel(x, y, w, h, o){
  o = o || {};
  const T = ART.tok, c = Math.min(4, Math.floor(Math.min(w, h) * 0.25));
  ctx.save();
  uiCutPath(x, y, w, h, c);
  ctx.fillStyle = o.fill || (o.card ? 'rgba(20,24,28,0.94)' : 'rgba(14,18,22,0.90)');
  ctx.fill();
  // 内侧 1px 暗线
  uiCutPath(x + 1.25, y + 1.25, w - 2.5, h - 2.5, Math.max(0, c - 0.8));
  ctx.strokeStyle = 'rgba(11,14,17,0.9)'; ctx.lineWidth = 1; ctx.stroke();
  // 外框 1px border
  uiCutPath(x + 0.5, y + 0.5, w - 1, h - 1, c);
  ctx.strokeStyle = o.border || T.border || '#3A4A52';
  ctx.lineWidth = 1; ctx.stroke();
  // 顶部强调条：主面板 4px primary；次面板 2px border；stripe:0 关闭
  const sw = o.stripe === 0 ? 0 : (o.main ? 4 : 2);
  if(sw > 0){
    ctx.save(); uiCutPath(x, y, w, h, c); ctx.clip();
    ctx.fillStyle = o.accent || (o.main ? (T.primary || '#F0A950') : (T.border || '#3A4A52'));
    ctx.fillRect(x, y, w - c, sw);
    ctx.restore();
  }
  ctx.restore();
}
/* 双线框（主按钮）：外 1px primary + 内 1px rgba(255,233,188,0.55)；hover 外框 2px primary + shadowBlur 12（仅 hover） */
function uiPrimaryLines(x, y, w, h, hover, c){
  const c2 = c === undefined ? Math.min(4, Math.floor(Math.min(w, h) * 0.25)) : c;
  ctx.save();
  if(hover){ ctx.shadowColor = 'rgba(240,169,80,0.55)'; ctx.shadowBlur = 12; }
  uiCutPath(x + 0.5, y + 0.5, w - 1, h - 1, c2);
  ctx.strokeStyle = ART.tok.primary || '#F0A950'; ctx.lineWidth = hover ? 2 : 1; ctx.stroke();
  ctx.shadowBlur = 0;
  uiCutPath(x + 3.5, y + 3.5, w - 7, h - 7, Math.max(0, c2 - 1.5));
  ctx.strokeStyle = 'rgba(255,233,188,0.55)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.restore();
}
/* 统一按钮：切角面板 + 主/次样式 + hover(底 α +0.06)/按下(下移 1px) 反馈；不改变点击矩形 */
function uiBtn(r, label, o){
  o = o || {};
  const hover = !touchMode && inRect(mouse, r), down = hover && mouse.down;
  const main = !!o.main;
  ctx.save();
  if(o.disabled) ctx.globalAlpha = 0.45;
  ctx.translate(0, down ? 1 : 0);
  if(main){
    uiPanel(r.x, r.y, r.w, r.h, { fill: hover ? 'rgba(240,169,80,0.26)' : 'rgba(240,169,80,0.14)', main:true, accent: ART.tok.primary });
    uiPrimaryLines(r.x, r.y, r.w, r.h, hover);
  } else {
    uiPanel(r.x, r.y, r.w, r.h, { fill: hover ? 'rgba(42,52,60,0.96)' : 'rgba(20,26,31,0.94)', border: hover ? (ART.tok.primaryHi || '#FFDFA8') : (ART.tok.border || '#3A4A52') });
  }
  const fs = o.fs || Math.min(24, Math.round(r.h * 0.42));
  cnFit(label, r.x + r.w / 2, r.y + r.h / 2 + Math.round(fs * 0.36), fs, main ? (ART.tok.primaryHi || '#FFDFA8') : (ART.tok.text || '#F0ECE2'), 'center', r.w - 16, 'bold');
  ctx.restore();
}

