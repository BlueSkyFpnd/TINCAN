/* ---------- 爆炸 ---------- */
let decals = [], scorchSprite = null;
let softShadowSprite = null;
function buildSoftShadow(){
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  gr.addColorStop(0,    'rgba(0,0,0,0.64)');
  gr.addColorStop(0.30, 'rgba(0,0,0,0.46)');
  gr.addColorStop(0.64, 'rgba(0,0,0,0.16)');
  gr.addColorStop(1,    'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  softShadowSprite = c;
}
function buildScorchSprite(){
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32,32,2,32,32,32);
  gr.addColorStop(0,   'rgba(6,4,10,0.75)');
  gr.addColorStop(0.5, 'rgba(8,6,12,0.34)');
  gr.addColorStop(1,   'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0,0,64,64);
  scorchSprite = c;
}
function scorch(x,y,r){
  decals.push({x:x, y:y, r:r});
  if(decals.length > 150) decals.shift();
}
function drawDecals(){
  if(!scorchSprite || !decals.length) return;
  const vb = viewBounds();
  for(const d of decals){
    if(d.x + d.r < vb.x0 || d.x - d.r > vb.x1 || d.y + d.r < vb.y0 || d.y - d.r > vb.y1) continue;
    ctx.drawImage(scorchSprite, d.x-d.r, d.y-d.r, d.r*2, d.r*2);
  }
}

function explode(x,y,scale,col){
  addLight(x,y, 80*scale, 0.34, 0);
  addLight(x,y, 44*scale, 0.20, 2);
  scorch(x,y, 22*scale);
  ring(x,y,col||'#ffb060',6,68*scale,0.42);
  ring(x,y,'#fff3c4',4,36*scale,0.25);
  spark(x,y,Math.round(18*scale),col||'#ffb060',1.6);
  spark(x,y,Math.round(9*scale),'#fff6d8',1.2);
  smoke(x,y,Math.round(11*scale),'#4a4258');
  debris(x,y,Math.round(7*scale),'#8a5a3b');
}

