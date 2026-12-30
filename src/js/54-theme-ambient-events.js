/* ---------- 主题周期性环境事件（纯视觉，解析式时间驱动） ---------- */
function drawAmbientEvents(){
  const th = (((S.theme || 0) % THEMES.length) + THEMES.length) % THEMES.length;
  const q = OPT.perf | 0;
  const t = S.t || 0, w = W, h = H;
  ctx.save();
  if(th === 1){
    // 熔炉：每 9 秒一次熔炉喷发——火光、地面冲击环、向上喷出的火星
    const period = 9, cyc = t % period, p = cyc / 1.7;
    if(p < 1){
      const ci = Math.floor(t / period);
      const ex = w*(0.18 + 0.64*hash01(ci,41)), ey = h*(0.18 + 0.55*hash01(ci,42));
      const e = 1 - (1-p)*(1-p);
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255,130,50,' + (0.12*(1-p)).toFixed(3) + ')';
      ctx.beginPath(); ctx.ellipse(ex, ey, 60+180*e, 30+80*e, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,165,85,' + (0.48*(1-p)).toFixed(3) + ')';
      ctx.lineWidth = 2.5*(1-p) + 0.5;
      ctx.beginPath(); ctx.ellipse(ex, ey, 20+110*e, (20+110*e)*0.45, 0, 0, TAU); ctx.stroke();
      const n = q === 0 ? 10 : (q === 1 ? 16 : 24);
      for(let i=0;i<n;i++){
        const a = -Math.PI/2 + (hash01(ci*31+i,5)-0.5)*2.2;
        const sp = 70 + hash01(ci*31+i,7)*160;
        const px = ex + Math.cos(a)*sp*p*1.15;
        const py = ey + Math.sin(a)*sp*p + 110*p*p;
        const al = (1-p)*(0.5 + 0.4*hash01(i,9));
        ctx.fillStyle = 'rgba(255,' + (150+Math.floor(hash01(i,3)*70)) + ',70,' + Math.max(0,al).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(px, py, 1.4 + hash01(i,4)*2.2, 0, TAU); ctx.fill();
      }
    }
  } else if(th === 3){
    // 废墟：每 8.5 秒一处落石——先有下坠阴影，再有落地尘环与碎尘
    const period = 8.5, cyc = t % period, ci = Math.floor(t / period);
    const ex = w*(0.15 + 0.7*hash01(ci,51)), ey = h*(0.35 + 0.4*hash01(ci,52));
    if(cyc < 0.42){
      const p = cyc / 0.42;
      const sx0 = ex - 180 - 120*hash01(ci,53), sy0 = ey - h*0.72;
      const px = sx0 + (ex-sx0)*p, py = sy0 + (ey-sy0)*p;
      ctx.strokeStyle = 'rgba(8,6,12,' + (0.16 + 0.28*p).toFixed(3) + ')';
      ctx.lineWidth = 12 - 6*p; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 26 - 20*p, py - h*0.16*(1-p) - 10); ctx.stroke();
    }
    if(cyc >= 0.36 && cyc < 1.25){
      const p = (cyc - 0.36) / 0.89;
      ctx.fillStyle = 'rgba(28,20,15,' + (0.36*(1-p)).toFixed(3) + ')';
      ctx.beginPath(); ctx.ellipse(ex, ey, 30+46*p, (30+46*p)*0.42, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(215,175,125,' + (0.55*(1-p)).toFixed(3) + ')'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(ex, ey, 18+90*p, (18+90*p)*0.42, 0, 0, TAU); ctx.stroke();
      const n = q === 0 ? 10 : (q === 1 ? 16 : 22);
      for(let i=0;i<n;i++){
        const a = -Math.PI/2 + (hash01(ci*53+i,7)-0.5)*2.6, sp = 50 + hash01(i,8)*120;
        const px = ex + Math.cos(a)*sp*p*0.8, py = ey + Math.sin(a)*sp*p + 80*p*p;
        ctx.fillStyle = 'rgba(165,140,118,' + (0.55*(1-p)).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(px, py, 1.4 + hash01(i,9)*2.8, 0, TAU); ctx.fill();
      }
    }
  } else if(th === 2){
    // 泥沼：每 9.5 秒双闪雷光 + 折线闪电
    const period = 9.5, cyc = t % period, ci = Math.floor(t / period);
    if(cyc < 0.55){
      const pulse1 = Math.max(0, 1 - cyc/0.10);
      const pulse2 = cyc > 0.16 ? Math.max(0, 1 - (cyc-0.16)/0.14) : 0;
      const fl = Math.max(pulse1, pulse2);
      if(fl > 0.01){
        ctx.globalCompositeOperation = 'lighter';
        if(!OPT.reduceFlash){ ctx.fillStyle = 'rgba(130,220,190,' + (0.10*fl).toFixed(3) + ')'; ctx.fillRect(0, 0, w, h); }   // v47.2：减少闪屏时去掉全屏雷光洗屏（保留就地闪电折线）
        const ex = w*(0.15 + 0.7*hash01(ci,61)), ey = h*(0.25 + 0.55*hash01(ci,62));
        let x = w*(0.35 + 0.3*hash01(ci,63)), y = -10;
        ctx.strokeStyle = 'rgba(210,255,235,' + (0.55*fl).toFixed(3) + ')';
        ctx.lineWidth = 2.2; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(x, y);
        for(let k=1;k<=6;k++){
          x += (ex-x)*0.28 + (hash01(ci*7+k,3)-0.5)*50;
          y += (ey+10)*0.16;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
  } else if(th === 4){
    // 砂岩：每 8 秒一阵沙暴——横扫的沙色光带 + 加长风线
    const period = 8, cyc = t % period;
    if(cyc < 2.2){
      const p = cyc / 2.2, fade = Math.sin(Math.PI*p);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const gx = (-0.3 + 1.5*p)*w;
      ctx.fillStyle = 'rgba(255,205,150,' + (0.055*fade).toFixed(3) + ')';
      ctx.beginPath(); ctx.ellipse(gx, h*0.5, w*0.28, h*0.55, 0.12, 0, TAU); ctx.fill();
      const n = q === 0 ? 12 : (q === 1 ? 20 : 30);
      ctx.strokeStyle = 'rgba(255,220,175,' + (0.12*fade).toFixed(3) + ')'; ctx.lineWidth = 1.3;
      for(let i=0;i<n;i++){
        const yy = h*(0.08 + 0.84*hash01(i,71));
        const len = 30 + hash01(i,72)*90;
        const xx = wrapF(gx + (hash01(i,73)-0.5)*w*0.55, w+160) - 80;
        ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx-len, yy+len*0.22); ctx.stroke();
      }
      ctx.restore();
    }
  } else {
    // 荒野：每 8.5 秒一次孢子风涡
    const period = 8.5, cyc = t % period, ci = Math.floor(t / period);
    if(cyc < 1.7){
      const p = cyc / 1.7, fade = Math.sin(Math.PI*p);
      const ex = w*(0.2 + 0.6*hash01(ci,81)), ey = h*(0.25 + 0.5*hash01(ci,82));
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(255,190,205,' + (0.22*fade).toFixed(3) + ')'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(ex, ey, 14+90*p, (14+90*p)*0.55, 0, 0, TAU); ctx.stroke();
      const n = q === 0 ? 10 : (q === 1 ? 16 : 24);
      for(let i=0;i<n;i++){
        const a = hash01(ci*11+i,5)*TAU + p*0.8;
        const rr = (20 + hash01(i,6)*70)*(1-p*0.3) + p*20;
        const px = ex + Math.cos(a)*rr, py = ey + Math.sin(a)*rr*0.55;
        ctx.fillStyle = 'rgba(255,210,225,' + (0.32*fade).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(px, py, 1.2 + hash01(i,7)*1.8, 0, TAU); ctx.fill();
      }
    }
  }
  ctx.restore();
}

function overlay(){
  if(flashA>0 && !OPT.reduceFlash){   // v47.2：减少闪屏时全屏白闪不绘制（flashA 状态/衰减逻辑不变）
    ctx.globalCompositeOperation='lighter';
    ctx.fillStyle='rgba(255,220,190,'+clamp(flashA,0,1)*0.55+')';
    ctx.fillRect(0,0,W,H);
    ctx.globalCompositeOperation='source-over';
  }
}
/* 屏幕滤镜层：fxCv（扫描线/暗角）铺满整个画布，画在 HUD/UI 之下，避免把文字峰值亮度压下去 */
function drawScreenFx(){
  // 高/中档：暗角/颗粒已入 GL 合成，去掉每帧 2D 全屏 alpha blit；仅 OPT.crt 时保留扫描线层
  if((OPT.perf | 0) >= 1 && !OPT.crt) return;
  if(fxCv){
    ctx.save();
    ctx.setTransform(1,0,0,1,0,0);
    ctx.drawImage(fxCv, 0, 0, cv.width, cv.height);
    ctx.restore();
  }
}
