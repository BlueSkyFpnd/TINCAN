/* ---------- 绘制：静态层缓存 ---------- */
let floorCv = null, fxCv = null, glowCv = null, gctx = null;
let shade = new Float32Array(GW*4*GH*4);
for(let i=0;i<shade.length;i++) shade[i] = grndVis();   // v49.2：视觉私有流

let floorCells = [];
function buildFloorCells(){
  floorCells = [];
  const sg = 15;
  const nx = Math.floor(W/sg), ny = Math.floor(H/sg);
  const n = Math.round(nx*ny*0.10);
  for(let i=0;i<n;i++){
    const gx = rndiV(0,nx), gy = rndiV(0,ny);   // v49.2：地面装饰格走视觉私有流（不再消耗玩法随机数）
    floorCells.push({ x:gx*sg, y:gy*sg, s:sg, n: grndVis()<0.45, c: grndVis()<0.4 ? '#181330' : '#130f1b' });
  }
}
function paintFloor(c){ }
function drawFloor(){
  const vb = viewBounds();
  const x0 = vb.x0, y0 = vb.y0, x1 = vb.x1, y1 = vb.y1;
  const th = TH(S.theme);
  ctx.fillStyle = th.base;
  ctx.fillRect(x0-2, y0-2, (x1-x0)+4, (y1-y0)+4);
  // P1b-6：2D 回退的碎格块改由主题 token 派生（原固定紫色 #181330/#130f1b 仅与冷青主题协调）
  const _bp = hexRgb(th.base);
  const _fA = 'rgb(' + Math.round(_bp[0]*0.79) + ',' + Math.round(_bp[1]*0.79) + ',' + Math.round(_bp[2]*0.79) + ')';
  const _fB = 'rgb(' + Math.round(_bp[0]*0.88) + ',' + Math.round(_bp[1]*0.88) + ',' + Math.round(_bp[2]*0.88) + ')';
  for(const c of floorCells){
    if(c.x + c.s < x0 || c.x > x1 || c.y + c.s < y0 || c.y > y1) continue;
    ctx.fillStyle = (c.n ? th.cell : (((((c.x / c.s) | 0) + ((c.y / c.s) | 0)) & 1) ? _fA : _fB));
    ctx.fillRect(c.x, c.y, c.s, c.s);
  }
  ctx.strokeStyle = th.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  const gx0 = Math.max(1, Math.floor(x0/T)), gx1 = Math.min(GW-1, Math.ceil(x1/T));
  const gy0 = Math.max(1, Math.floor(y0/T)), gy1 = Math.min(GH-1, Math.ceil(y1/T));
  for(let gx=gx0;gx<=gx1;gx++){ c_line(gx*T+0.5, y0, gx*T+0.5, y1); }
  for(let gy=gy0;gy<=gy1;gy++){ c_line(x0, gy*T+0.5, x1, gy*T+0.5); }
  ctx.stroke();
}
function c_line(x1,y1,x2,y2){ ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); }

/* 只改变倾斜角时重算投影偏移与离屏缓冲，不重生成地图 */
function refreshView(){
  if(cv.width > 1 && cv.height > 1){
    OX = Math.floor((cv.width  - W*K)/2);
    OY  = Math.floor((cv.height - H*K)/2);
    OYW = Math.floor((cv.height - H*K*COS_TA)/2);
  }
  computeView();
  /* v49.1.1：GL 路径只用 computeView（2D 离屏缓存/墙贴图在 GL 下不用）；避免拖相机收尾时重建整套 2D 缓存并消耗 grnd */
  if(!(typeof RENDER_GL !== 'undefined' && RENDER_GL && typeof GL !== 'undefined' && GL)) rebuildFilters();
}

function rebuildFilters(){
  buildFloorCells();
  buildTileSprites();
  buildWallFaceSprites();
  buildGlowSprites();
  buildScorchSprite();
  buildSoftShadow();

  fxCv = document.createElement('canvas');
  fxCv.width = W*K; fxCv.height = H*K;
  const g2 = fxCv.getContext('2d');
  g2.setTransform(K,0,0,K,0,0);
  glowCv = document.createElement('canvas');
  glowCv.width  = Math.max(1, Math.ceil(cv.width / 2));
  glowCv.height = Math.max(1, Math.ceil(cv.height / 2));
  gctx = glowCv.getContext('2d');

  const vg = g2.createRadialGradient(W/2,H/2,H*0.34,W/2,H/2,H*0.94);
  vg.addColorStop(0,'rgba(0,0,0,0)');
  // 高/中档暗角移入 GL 合成（管线 H 的 post.vignette）；低档/2D 回退仍走 fxCv
  vg.addColorStop(1,'rgba(0,0,0,' + ((OPT.perf | 0) >= 1 ? 0 : (ART.post.vignette || 0.2)) + ')');
  g2.fillStyle = vg; g2.fillRect(0,0,W,H);
  if(OPT.crt){
    const c = document.createElement('canvas'); c.width=1; c.height=3;
    const x = c.getContext('2d');
    x.fillStyle='rgba(0,0,0,0.06)'; x.fillRect(0,0,1,1);
    const pat = g2.createPattern(c,'repeat');
    g2.globalAlpha = 0.22; g2.fillStyle = pat; g2.fillRect(0,0,W,H); g2.globalAlpha = 1;
  }
}

/* ---------- 绘制：瓦片（预烘焙精灵，避免每帧上千次 fillRect） ---------- */
let tileSprites = null;

function paintTileShape(g, t, seed){
  if(t===BRICK){
    g.fillStyle='#3d2519'; g.fillRect(0,0,T,T);
    for(let r=0;r<5;r++){
      const yy=r*6, off=(r%2)?7:0;
      for(let c=-1;c<3;c++){
        const xx=off+c*15;
        const bx=Math.max(0,xx), bx2=Math.min(T,xx+14);
        const w=bx2-bx;
        if(w<=0) continue;
        g.fillStyle='#7a4b32'; g.fillRect(bx,yy,w,5);
        g.fillStyle='#9a6444'; g.fillRect(bx,yy,w,1);
        g.fillStyle='#5a3524'; g.fillRect(bx,yy+4,w,1);
        if(((r*3+c*5+seed*7)%11)===0){
          g.fillStyle='#4a2b1c'; g.fillRect(bx+((seed+r)%3)+2, yy+2, 2,2);
        }
      }
    }
  } else if(t===STEEL){
    g.fillStyle='#3a4150'; g.fillRect(0,0,T,T);
    g.fillStyle='#4e5769'; g.fillRect(2,2,T-4,T-4);
    g.fillStyle='#79869e'; g.fillRect(3,3,T-6,2); g.fillRect(3,3,2,T-6);
    g.fillStyle='#242a35'; g.fillRect(3,T-5,T-6,2); g.fillRect(T-5,3,2,T-6);
    g.fillStyle='#5f6b80'; g.fillRect(9,9,T-18,T-18);
    const rv=[[6,6],[T-9,6],[6,T-9],[T-9,T-9]];
    g.fillStyle='#a8b4cc';
    for(const [rx,ry] of rv) g.fillRect(rx,ry,3,3);
    g.fillStyle='#2b3240';
    for(const [rx,ry] of rv) g.fillRect(rx+1,ry+1,1,1);
  } else if(t===GRASS){
    g.fillStyle='rgba(62,50,24,0.92)'; g.fillRect(0,0,T,T);
    for(let k=0;k<16;k++){
      const px = ((k*11+seed*13)%T), py = ((k*13+seed*7)%T);
      const hh = 4 + ((k+seed)%3)*2;
      g.fillStyle = (k%3===0) ? 'rgba(170,140,74,0.85)' : 'rgba(112,92,46,0.92)';
      g.fillRect(px, py, 2, hh);
    }
  }
}

function buildTileSprites(){
  const make = (kind, seed) => {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(T*ZS)); c.height = Math.max(1, Math.round(T*ZS));
    const g = c.getContext('2d');
    g.setTransform(Math.round(T*ZS)/T,0,0,Math.round(T*ZS)/T,0,0);
    g.imageSmoothingEnabled = false;
    paintTileShape(g, kind, seed);
    return c;
  };
  tileSprites = {
    brick: [0,1,2,3].map(s=>make(BRICK,s)),
    steel: make(STEEL,0),
    grass: [0,1].map(s=>make(GRASS,s))
  };
}

function drawWater(x,y,gx,gy){
  const ph0 = Math.sin(S.t*2 + gx*0.7 + gy*0.5);
  if((OPT.perf | 0) === 0){
    ctx.fillStyle='#1e2b33'; ctx.fillRect(x,y,T,T);
    ctx.fillStyle='#283a43'; ctx.fillRect(x,y+8,T,12);
    ctx.fillStyle='rgba(160,195,190,'+(0.12+ph0*0.06).toFixed(3)+')';
    ctx.fillRect(x, y+12+ph0*2, T, 2.5);
    return;
  }
  const ph = Math.sin(S.t*2 + gx*0.7 + gy*0.5);
  const ph2 = Math.sin(S.t*2.7 + gx*1.1 - gy*0.9);
  // 水体：上浅下深的环境反射
  ctx.fillStyle='#1c2830'; ctx.fillRect(x,y,T,T);
  ctx.fillStyle='#273a44'; ctx.fillRect(x,y+4,T,16);
  ctx.fillStyle='rgba(160,205,220,0.09)'; ctx.fillRect(x,y+3,T,8);
  ctx.fillStyle='rgba(4,8,14,0.20)'; ctx.fillRect(x,y+22,T,8);
  // 波纹
  ctx.fillStyle='rgba(160,195,190,'+(0.13+ph*0.07).toFixed(3)+')';
  ctx.fillRect(x, y+8+ph*3, T, 2.5);
  ctx.fillRect(x, y+18-ph*3, T, 2.5);
  // 扫过的反光条
  const sw = 0.5 + 0.5*Math.sin(S.t*1.6 + gx*0.9 + gy*1.3);
  ctx.fillStyle='rgba(190,235,235,'+(0.05+0.09*sw).toFixed(3)+')';
  ctx.fillRect(x+2+sw*18, y+5, 3.5, T-10);
  ctx.fillStyle='rgba(215,235,225,'+(0.08+0.05*ph2).toFixed(3)+')';
  ctx.fillRect(x+7, y+12+ph2*2, 11, 2);
  ctx.fillRect(x+17, y+23-ph*2, 8, 1.5);
  // 附近枪口/爆炸的动态反光
  const pl = pointLightAt(x+T/2, y+T/2);
  if(pl.e > 0.02){
    const lc = pl.tint===1 ? '120,210,255' : (pl.tint===2 ? '255,246,220' : '255,180,100');
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    ctx.fillStyle='rgba('+lc+','+Math.min(0.34, pl.e*0.36).toFixed(3)+')';
    ctx.beginPath(); ctx.ellipse(x+T/2, y+T/2, T*0.46, T*0.24, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
}


/* 辉光：把发光元素画到半分辨率缓冲，再放大叠加 —— 廉价 bloom */
function drawGlow(){
  if((OPT.perf | 0) === 0 || !gctx || !glowCv) return;
  const main = ctx;
  const tf = worldTf();
  try{
    ctx = gctx;
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,glowCv.width,glowCv.height);
    // 半分辨率缓冲：worldTf 整体乘以 0.5
    ctx.setTransform(tf[0]*0.5, tf[1]*0.5, tf[2]*0.5, tf[3]*0.5, tf[4]*0.5, tf[5]*0.5);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'lighter';
    drawBullets3();
    ctx.globalCompositeOperation = 'lighter';
    drawParticles();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  } finally {
    ctx = main;
  }
  main.save();
  main.setTransform(1,0,0,1,0,0);
  main.globalCompositeOperation = 'lighter';
  main.globalAlpha = (OPT.perf | 0) === 2 ? 0.60 : 0.50;
  main.imageSmoothingEnabled = true;
  main.drawImage(glowCv, 0, 0, glowCv.width*2, glowCv.height*2);
  main.restore();
}

