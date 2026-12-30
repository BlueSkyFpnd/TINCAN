/* ---------- 主题环境天气（解析式粒子，无状态、无更新数组） ---------- */
function hash01(i, k){
  const x = Math.sin(i * 127.1 + k * 311.7 + 17.13) * 43758.5453;
  return x - Math.floor(x);
}
function wrapF(v, m){ v %= m; return v < 0 ? v + m : v; }
function drawWeather(){
  const th = (((S.theme || 0) % THEMES.length) + THEMES.length) % THEMES.length;
  const wx = (ART.wx && ART.wx[th]) || null;
  const q = OPT.perf | 0;
  const mul = q === 0 ? 0.55 : (q === 1 ? 0.8 : 1);
  const t = S.t || 0;
  const w = W, h = H;
  ctx.save();
  if(th === 1){
    // 熔炉：上升的火星 + 热光晕
    const n = Math.round((wx && wx.n ? wx.n : 52) * mul);
    const wr = wx ? wx.r : 255, wgBase = wx ? wx.g : 150, wb = wx ? wx.b : 80;
    ctx.globalCompositeOperation = 'lighter';
    for(let i=0;i<n;i++){
      const sp = 0.55 + hash01(i,1)*1.5;
      const rise = wrapF(t * sp * 34 + hash01(i,3) * (h + 60), h + 60);
      const y = h + 20 - rise;
      const x = wrapF(hash01(i,2) * w + Math.sin(t*sp + i*1.7) * 26 + rise * 0.16, w + 40) - 20;
      const fade = clamp(1 - rise / (h + 60), 0, 1) * (0.5 + 0.5 * Math.sin(t * 3.2 + i * 1.9));
      const a = clamp(fade, 0, 1) * 0.55;
      const r = 1.1 + hash01(i,4) * 2.1;
      if(i % 6 === 0){
        ctx.fillStyle = 'rgba(' + wr + ',' + wgBase + ',' + wb + ',' + (a*0.16).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(x, y, r*5.5, 0, TAU); ctx.fill();
      }
      ctx.fillStyle = 'rgba(' + wr + ',' + (wgBase + Math.floor(hash01(i,5)*20)) + ',' + wb + ',' + a.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    }
  } else if(th === 2){
    // 泥沼：萤火虫 + 低空雾带
    const n = Math.round(38 * mul);
    ctx.globalCompositeOperation = 'lighter';
    for(let i=0;i<n;i++){
      const bx = hash01(i,1) * w;
      const by = h * (0.18 + hash01(i,2) * 0.72);
      const x = wrapF(bx + Math.sin(t * (0.35 + hash01(i,3)*0.4) + i*1.3) * 46, w + 40) - 20;
      const y = by + Math.cos(t * (0.30 + hash01(i,4)*0.35) + i*2.1) * 30;
      const pulse = Math.max(0, Math.sin(t * (0.9 + hash01(i,5)*1.2) + i * 2.3));
      const a = pulse * 0.65 * (q === 0 ? 0.7 : 1);
      if(a < 0.02) continue;
      ctx.fillStyle = 'rgba(170,235,120,' + (a*0.15).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(x, y, 7 + hash01(i,6)*6, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(220,255,160,' + a.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(x, y, 1.1 + hash01(i,7)*1.3, 0, TAU); ctx.fill();
    }
    if(q > 0){
      ctx.globalCompositeOperation = 'source-over';
      for(let i=0;i<4;i++){
        const mx = wrapF(t * (5 + i*2.2) + hash01(i,11)*w, w + 300) - 150;
        const my = h * (0.56 + i * 0.08) + Math.sin(t*0.3 + i)*14;
        ctx.fillStyle = 'rgba(130,150,120,0.028)';
        ctx.beginPath(); ctx.ellipse(mx, my, 150 + i*22, 26 + i*4, 0, 0, TAU); ctx.fill();
      }
    }
  } else if(th === 3){
    // 废墟：飘落的灰烬与余烬
    const n = Math.round(58 * mul);
    for(let i=0;i<n;i++){
      const sp = 0.35 + hash01(i,1)*0.8;
      const y = wrapF(t * sp * 26 + hash01(i,2) * (h + 40), h + 40) - 20;
      const x = wrapF(hash01(i,3)*w + Math.sin(t*sp*1.1 + i*1.7)*40 - y*0.18, w + 40) - 20;
      const a = 0.16 + hash01(i,4)*0.26 + Math.sin(t*1.7 + i)*0.05;
      const r = 0.8 + hash01(i,5)*1.7;
      ctx.fillStyle = (i % 4 === 0) ? 'rgba(255,175,90,' + a.toFixed(3) + ')' : 'rgba(185,175,165,' + a.toFixed(3) + ')';
      ctx.fillRect(x, y, r*1.3, r);
    }
  } else if(th === 4){
    // 砂岩：横向风沙 + 尘粒
    const n = Math.round(34 * mul);
    ctx.lineCap = 'round';
    for(let i=0;i<n;i++){
      const sp = 0.7 + hash01(i,1)*1.5;
      const len = 10 + hash01(i,2)*26;
      const x = wrapF(t * sp * 150 + hash01(i,3) * (w + 120), w + 120) - 60;
      const y = hash01(i,4) * h + Math.sin(t*0.8 + i*2.1) * 10;
      const a = 0.07 + hash01(i,5)*0.13;
      ctx.strokeStyle = 'rgba(255,214,168,' + a.toFixed(3) + ')';
      ctx.lineWidth = 1 + hash01(i,6)*1.2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - len, y + len*0.24); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,205,150,0.11)';
    for(let i=0;i<Math.round(26*mul);i++){
      const x = wrapF(hash01(i+90,1)*w + t * (20 + hash01(i+90,2)*30), w + 20) - 10;
      const y = hash01(i+90,3)*h;
      ctx.fillRect(x, y, 1.6, 1.6);
    }
  } else {
    // 荒野：漂浮孢子 + 斜向风痕
    const n = Math.round(42 * mul);
    ctx.globalCompositeOperation = 'lighter';
    for(let i=0;i<n;i++){
      const bx = hash01(i,1) * w;
      const by = hash01(i,2) * h;
      const x = wrapF(bx + Math.sin(t * (0.2 + hash01(i,3)*0.25) + i*1.3) * 60 + t * 8, w + 40) - 20;
      const y = wrapF(by + Math.cos(t * (0.25 + hash01(i,4)*0.3) + i*2.1) * 24, h + 40) - 20;
      const a = (0.10 + 0.14 * (0.5 + 0.5*Math.sin(t*(0.7+hash01(i,5)) + i))) * 0.9;
      const r = 0.9 + hash01(i,6)*1.5;
      ctx.fillStyle = 'rgba(255,205,215,' + a.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    const ns = Math.round(7*mul);
    for(let i=0;i<ns;i++){
      const x = wrapF(t * (90 + i*13) + hash01(i,21)*w, w + 200) - 100;
      const y = h * (0.15 + hash01(i,22)*0.7);
      ctx.strokeStyle = 'rgba(255,190,200,0.055)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 110 - hash01(i,23)*90, y - 26); ctx.stroke();
    }
  }
  ctx.restore();
}

