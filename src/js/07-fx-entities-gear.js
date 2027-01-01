/* ---------- 特效状态 ---------- */
let hitstop=0, shakeMag=0, sx=0, sy=0, flashA=0;
const LIGHT_TINT = ['255,176,96','143,208,255','255,246,220'];
let glowSprites = null;
function buildGlowSprites(){
  glowSprites = ART.light.pointTints.map(rgb=>{
    const rs = rgb[0]+','+rgb[1]+','+rgb[2];
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(64,64,2,64,64,64);
    gr.addColorStop(0,   'rgba('+rs+',0.95)');
    gr.addColorStop(0.35,'rgba('+rs+',0.42)');
    gr.addColorStop(0.7, 'rgba('+rs+',0.12)');
    gr.addColorStop(1,   'rgba('+rs+',0)');
    g.fillStyle = gr; g.fillRect(0,0,128,128);
    return c;
  });
}
function addLight(x,y,r,life,tint){
  if(lights.length > 26) lights.shift();
  lights.push({x:x,y:y,r:r,life:life,max:life,tint:tint||0});
}
function updateLights(dt){
  for(let i=lights.length-1;i>=0;i--){
    lights[i].life -= dt;
    if(lights[i].life<=0) lights.splice(i,1);
  }
}
function drawLights(){
  if(!glowSprites || !lights.length) return;
  const LZX = hx(12), LZY = hy(12);
  ctx.globalCompositeOperation='lighter';
  for(const L of lights){
    const a = clamp(L.life/L.max,0,1);
    const r = L.r*(0.55+0.45*a);
    ctx.globalAlpha = a*0.85;
    ctx.drawImage(glowSprites[L.tint]||glowSprites[0], L.x + LZX - r, L.y + LZY - r, r*2, r*2*COS_TA);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation='source-over';
}

function shake(m){ if(OPT.shake<=0) return; shakeMag = Math.min(shakeMag + m*OPT.shake, 14); }

/* ---------- 实体 ---------- */
let bullets=[], enemies=[], parts=[], spawnQ=[], cards=[], pops=[], lights=[], spawnLater=[], ghosts=[];

const P = {
  x:0,y:0,vx:0,vy:0,ang:-Math.PI/2,tang:-Math.PI/2,
  hp:3,maxhp:3,cd:0,inv:0,flash:0,
  spd:164, rate:0.19, bspd:600, bounces:1, pierce:0, shots:1, splash:0,
  dmg:1, crit:0, shield:0, regen:0, vamp:0, ricochet:0, freeze:0, muzzle:0,
  spread:0.09, blife:2.4, waterSpd:0.6,
  burn:0, thorns:0, ram:0, bumper:0, sideGun:0,
  dashCd:0, dashT:0, dashX:0, dashY:0, fireKick:0, hullPassive:0, dashCdMul:1
};
const taken = {};

/* ---------- 装备 ---------- */
const PARTS = {
  hull: [
    { n:'标准车体', d:'均衡',              hp:0,  spd:1.00 },
    { n:'重装车体', d:'生命+2 移速-12%',   hp:2,  spd:0.88 },
    { n:'轻骑车体', d:'生命-1 移速+15%',   hp:-1, spd:1.15 },
    { n:'堡垒车体', d:'生命+4 移速-25%',   hp:4,  spd:0.75 },
    { n:'掠袭车体', d:'生命-2 移速+28%',   hp:-2, spd:1.28 },
    { n:'步兵车体', d:'生命+1 移速+2%',    hp:1,  spd:1.02 },
    { n:'犀牛车体', d:'生命+3 移速-8%',    hp:3,  spd:0.92 },
    { n:'幽灵车体', d:'生命-1 移速+20%',   hp:-1, spd:1.20 },
    { n:'炉心', d:'生命+2 移速-10% · 余温：每波开始若生命为 1 则回 1 点', hp:2, spd:0.90, passive:1 },
    { n:'掠影', d:'生命-1 移速+18% · 滑步：冲刺冷却-25%', hp:-1, spd:1.18, passive:2 },
    { n:'棱镜', d:'生命+1 移速-4% · 折光：受伤后无敌时间 +0.5s', hp:1, spd:0.96, passive:3 }
  ],
  turret: [
    { n:'标准炮塔', d:'均衡',                        shots:1, rate:0.95, bspd:1.00, pierce:0, spread:0.09, blife:2.4 },
    { n:'双联炮塔', d:'弹丸+1 射速-25%',              shots:2, rate:1.25, bspd:1.00, pierce:0, spread:0.095, blife:2.4 },
    { n:'长管炮塔', d:'弹速+30% 穿透+1',              shots:1, rate:1.16, bspd:1.30, pierce:1, spread:0.07, blife:2.6 },
    { n:'散弹炮塔', d:'弹丸+3 近距散射',              shots:4, rate:1.22, bspd:0.85, pierce:0, spread:0.12, blife:1.2 },
    { n:'磁轨炮塔', d:'弹速+90% 穿透+2 射速-45%',     shots:1, rate:1.80, bspd:1.90, pierce:2, spread:0.03, blife:3.0 },
    { n:'镰刀炮塔', d:'三管散射 弹丸+1',              shots:3, rate:0.98, bspd:1.18, pierce:0, spread:0.11, blife:2.3 },
    { n:'四联炮塔', d:'弹丸+4 射速-25% 散射大',        shots:5, rate:1.25, bspd:1.05, pierce:0, spread:0.125, blife:2.2 },
    { n:'重炮塔',   d:'弹速+25% 穿透+2 射速-25%',     shots:1, rate:1.25, bspd:1.25, pierce:2, spread:0.06, blife:2.8 }
  ],
  ammo: [
    { n:'标准弹', d:'均衡',                  bounce:0, dmg:1, bspdMul:1.00, splash:0 },
    { n:'跳弹',   d:'反弹+3',                bounce:3, dmg:1, bspdMul:0.92, splash:0 },
    { n:'穿甲弹', d:'穿透+1 弹速+15%',        bounce:0, dmg:1, bspdMul:1.15, pierce:1, splash:0 },
    { n:'爆破弹', d:'命中爆炸 射速-20%',      bounce:0, dmg:1, bspdMul:0.90, splash:1, rateMul:1.2 },
    { n:'燃烧弹', d:'命中后持续燃烧',          bounce:0, dmg:1, bspdMul:0.95, burn:1 },
    { n:'碎甲弹', d:'爆炸范围更大 弹速-20%',   bounce:0, dmg:1, bspdMul:0.80, splash:2 },
    { n:'重载弹', d:'伤害+1 射速-15% 弹速-10%', bounce:0, dmg:2, bspdMul:0.90, splash:0, rateMul:1.15 },
    { n:'跳爆弹', d:'弹跳+2 命中爆炸 弹速-15%', bounce:2, dmg:1, bspdMul:0.85, splash:1, rateMul:1.10 }
  ],
  armor: [
    { n:'无装甲',   d:'轻装上路',            hp:0, shield:0, regen:0 },
    { n:'反应装甲', d:'生命+2',              hp:2, shield:0, regen:0 },
    { n:'相位护盾', d:'受伤后无敌+0.8s',      hp:0, shield:0.8, regen:0 },
    { n:'自修复',   d:'每波开始回复1点生命',   hp:0, shield:0, regen:1 },
    { n:'棱镜装甲', d:'受击反弹伤害',          hp:0, shield:0, regen:0, thorns:2 },
    { n:'纳米装甲', d:'每波开始回复2点生命',   hp:0, shield:0, regen:2 },
    { n:'反射装甲', d:'生命+1 无敌时间+0.4s',  hp:1, shield:0.4, regen:0 },
    { n:'蜂巢装甲', d:'生命+2 受击反弹',       hp:2, shield:0, regen:0, thorns:1 },
    { n:'余烬镀层', d:'生命+1 · 受伤无敌+0.3s · 受击反弹 1', hp:1, shield:0.3, regen:0, thorns:1 }
  ],
  track: [
    { n:'标准履带', d:'均衡',                 hp:0, spd:1.00 },
    { n:'宽履带',   d:'生命+1 移速-6%',       hp:1, spd:0.94 },
    { n:'竞速履带', d:'移速+18%',             hp:0, spd:1.18 },
    { n:'悬浮履带', d:'水面不减速 移速+6%',    hp:0, spd:1.06, water:1 },
    { n:'履带齿刺', d:'碾过敌人造成伤害',      hp:0, spd:0.96, ram:1 },
    { n:'双排履带', d:'生命+2 移速-10%',       hp:2, spd:0.90 },
    { n:'浮空滑板', d:'水面不减速 移速+22% 生命-1', hp:-1, spd:1.22, water:1 },
    { n:'重型履带', d:'生命+2 可碾压敌人',     hp:2, spd:0.95, ram:1 }
  ],
  engine: [
    { n:'标准引擎', d:'均衡' },
    { n:'柴油重机', d:'移速+12% 射速-8%',  spd:1.12, rate:1.08 },
    { n:'燃气轮机', d:'射速+20% 移速-10%', spd:0.90, rate:0.83 },
    { n:'推进器',   d:'移速+30% 生命-1',   spd:1.30, hp:-1 },
    { n:'双联引擎', d:'移速+15% 射速+10%', spd:1.15, rate:0.91 },
    { n:'核动力引擎', d:'射速+18% 移速+8% 生命-1', spd:1.08, rate:0.85, hp:-1 },
    { n:'脉冲引擎',   d:'移速+20% 射速-5%',        spd:1.20, rate:1.05 }
  ],
  gadget: [
    { n:'无附件',   d:'轻装' },
    { n:'涡轮增压', d:'移速+18% 尾焰',           spd:1.18, fx:'turbo' },
    { n:'外附炮筒', d:'背后额外炮击',            sideGun:1, fx:'sidegun' },
    { n:'弹跳减震', d:'反弹+2 震开敌人',         bounce:2, bumper:1, fx:'bumper' },
    { n:'自由之翼', d:'复活+1 移速+10%',         life:1, spd:1.10, fx:'wings' },
    { n:'外附装甲', d:'生命+2',                  hp:2, fx:'plates' },
    { n:'反应堆',   d:'射速+25% 生命-1',         rate:0.80, hp:-1, fx:'reactor' },
    { n:'维修无人机',d:'每 32 秒回复 1 点生命',   drone:1, fx:'drone' },
    { n:'能量护盾', d:'生命+2 护盾发生器',        hp:2, fx:'shield' },
    { n:'雷达阵列', d:'移速+8% 雷达扫描',         spd:1.08, fx:'radar' },
    { n:'双联涡轮', d:'移速+22% 射速-5%',         spd:1.22, rate:1.05, fx:'turbo' },
    { n:'双联炮座', d:'弹丸+1 · 射速-10%',        shots:1, rate:1.10, fx:'plates' }
  ],
  decal: [
    { n:'无徽记' }, { n:'双条纹' }, { n:'骷髅' }, { n:'箭头' },
    { n:'星徽' }, { n:'交叉刀痕' }, { n:'铆钉条' },
    { n:'火焰' }, { n:'闪电' }, { n:'棋格' }, { n:'十字' }
  ]
};

const PAL = [
  { n:'琥珀', col:'#f2a33c', col2:'#ffe0a8', dark:'#7a4a12' },
  { n:'青瓷', col:'#54d7c4', col2:'#bdf6ee', dark:'#1c6a61' },
  { n:'猩红', col:'#e8637a', col2:'#ffb6c4', dark:'#7d2434' },
  { n:'苔绿', col:'#9fd45a', col2:'#ddf5b0', dark:'#4a6e22' },
  { n:'靛蓝', col:'#6f8cf0', col2:'#c2d0ff', dark:'#2a3a86' },
  { n:'钛白', col:'#c8ccd8', col2:'#ffffff', dark:'#6a6f7e' },
  { n:'紫晶', col:'#b473e6', col2:'#e2c0ff', dark:'#55307a' },
  { n:'墨黑', col:'#4a4f60', col2:'#8a90a4', dark:'#22262f' },
  { n:'珊瑚', col:'#e8734a', col2:'#ffb79a', dark:'#8a3218' },
  { n:'湖蓝', col:'#3fa9d9', col2:'#a8e4ff', dark:'#1a5a7a' },
  { n:'锈金', col:'#b8863c', col2:'#ffe2b0', dark:'#5c3d14' },
  { n:'极光', col:'#5ce0a8', col2:'#d4ffec', dark:'#1f6b4d' }
];
const SLOT_KEYS = ['hull','turret','ammo','armor','track','engine','gadget','decal'];
const SLOT_NAMES = { hull:'车体', turret:'炮塔', ammo:'弹药', armor:'装甲', track:'履带', engine:'引擎', gadget:'附件', decal:'徽记' };
const COLORABLE = { hull:1, turret:1, track:1, gadget:1 };

const ET = {
  grunt : {hp:2, spd:92,  rate:1.7, col:'#46d6b4', col2:'#9dfce7', dark:'#186a58', score:10, spread:1, dmg:1},
  // P1-1：fast 由金褐改为偏冷黄绿（与玩家琥珀拉开色相，玩家仍是唯一高饱和暖色）
  fast  : {hp:1, spd:172, rate:2.6, col:'#c9d24a', col2:'#eeffb4', dark:'#5c6620', score:16, spread:1, dmg:1},
  sniper: {hp:2, spd:68,  rate:2.0, col:'#b473e6', col2:'#e2c0ff', dark:'#55307a', score:22, spread:1, dmg:1},
  heavy : {hp:5, spd:56,  rate:2.3, col:'#e25555', col2:'#ffa8a8', dark:'#7a2222', score:34, spread:3, dmg:1},
  boss  : {hp:26, spd:60, rate:1.3, col:'#ff6f9d', col2:'#ffd0e2', dark:'#8a2b4e', score:220, spread:5, dmg:1, size:1.7}
};

const ENEMY_LOOKS = {
  grunt : { hull:0, turret:0, track:0, gadget:0, decal:2 },
  fast  : { hull:2, turret:1, track:2, gadget:1, decal:3 },
  sniper: { hull:7, turret:4, track:6, gadget:9, decal:8 },
  heavy : { hull:3, turret:7, track:7, gadget:5, decal:6 },
  boss  : { hull:6, turret:6, track:7, gadget:6, decal:4 }
};
const MAX_PINS = 5;
const S = {
  mode:'title', wave:0, score:0, best:parseInt(load('tincan.best')||'0',10)||0,
  combo:0, comboT:0, t:0, banner:'', bannerT:0, lives:3, sel:1, startWave:1,
  kills:0, noKillT:0, stall:0, waveT:0,
  pins: (function(){
    try{
      const a = JSON.parse(load('tincan.pins') || '[]');
      return Array.isArray(a) ? a.filter(x => typeof x === 'string').slice(0, MAX_PINS) : [];
    }catch(e){ return []; }
  })(),
  runPicks: 0, runPickShown: 0,
  evos: [],   // v49 进化：本局已触发进化 id 数组（按获得顺序）
  /* v47 波间事件（events 线）：本局事件种子与事件状态（旧档缺省=0/null → 不补发事件） */
  runSeed: 0, evt: null, pickMode: null, buff: null, bounty: null, bonusPicks: 0,
  /* v48 模式线默认值（reset() 会统一清零；此处保证标题界面即有合法 kind='normal'） */
  kind:'normal', mods:[], dailyReplay:false, brStage:0, brT:0, brReward:0, brDown:0, v48Reroll:null, endlessClear:0, rushRank:'', rushClear:0, _v48Cleared:0, _rushDone:0
};
function savePins(){ try{ store('tincan.pins', JSON.stringify(S.pins)); }catch(e){} }
function togglePin(id){
  if(!id || id[0] === '_') return false;
  const i = S.pins.indexOf(id);
  if(i >= 0){ S.pins.splice(i,1); savePins(); return true; }
  if(S.pins.length >= MAX_PINS) return false;
  S.pins.push(id); savePins(); return true;
}
const WAVES_TO = [1,10,20,30,50,75];

