/* ---------- 标题 ---------- */
function stepperLayout(){
  const bw = 40, gap = 8;
  const nbw = Math.min(190, Math.max(120, Math.round(W*0.18)));
  const total = 4*bw + 4*gap + nbw;
  const x = (W-total)/2, y = Math.round(H*0.588), h = 34;
  let cx = x;
  const r = {};
  r.down2 = {x:cx, y:y, w:bw, h:h}; cx += bw+gap;
  r.down1 = {x:cx, y:y, w:bw, h:h}; cx += bw+gap;
  r.num   = {x:cx, y:y, w:nbw, h:h}; cx += nbw+gap;
  r.up1   = {x:cx, y:y, w:bw, h:h}; cx += bw+gap;
  r.up2   = {x:cx, y:y, w:bw, h:h};
  return r;
}

const CAM_LEVELS = [1.0, 1.2, 1.4, 1.7];
function camBtns(){
  const gap = 10;
  const w = Math.max(56, Math.min(84, Math.floor((W-260-3*gap)/4)));
  const total = 4*w + 3*gap;
  const x0 = (W-total)/2 + 16;
  const y = Math.round(H*0.675);
  const h = Math.max(26, Math.round(H*0.056));
  return CAM_LEVELS.map((v,i)=>({ v:v, x: x0+i*(w+gap), y:y, w:w, h:h }));
}

/* v46：标题按钮改为两行 —— 第一行 继续/开始战斗/每日挑战，第二行 改装车间/设置/成就/战绩 */
function titleBtns(){
  const gap = 12;
  const hasResume = !!savedRun;
  const row1 = hasResume ? ['resume','start','daily'] : ['start','daily'];
  const row2 = ['garage','opt','ach','hist'];
  const labels = {
    resume: LANG === 'en' ? ('Resume · Wave ' + (savedRun && savedRun.S && savedRun.S.wave || '?')) : ('继续 · 第 ' + (savedRun && savedRun.S && savedRun.S.wave || '?') + ' 波'),
    start: '开始战斗', daily: V46_TXT.daily, garage: '改装车间', opt: '设置',
    ach: V46_TXT.ach, hist: V46_TXT.hist
  };
  const bh1 = Math.min(50, Math.round(H*0.092));
  const bh2 = Math.min(38, Math.round(H*0.072));
  const y1 = Math.round(H*0.772);
  const y2 = y1 + bh1 + 8;
  const bw1 = Math.min(hasResume ? 228 : 250, Math.floor((W - 150 - gap*(row1.length-1))/row1.length));
  const bw2 = Math.min(168, Math.floor((W - 200 - gap*(row2.length-1))/row2.length));
  const out = {};
  let x = (W - (row1.length*bw1 + (row1.length-1)*gap))/2;
  for(const k of row1){
    out[k] = { key:k, x:x, y:y1, w:bw1, h:bh1, label:labels[k], main:(k==='daily') || (k==='start' && !hasResume) };
    x += bw1+gap;
  }
  x = (W - (row2.length*bw2 + (row2.length-1)*gap))/2;
  for(const k of row2){
    out[k] = { key:k, x:x, y:y2, w:bw2, h:bh2, label:labels[k], main:false };
    x += bw2+gap;
  }
  return out;
}

