/* ============================================================
   v47 · 主题 BOSS 变体（BOSS 线：Batch 0 公共脚手架 + Batch 1 熔炉 + Batch 2 废墟）
   - 只启用 forge（熔炉·熔渣暴君）与 ruins（废墟·残垣炮垒）；其余主题回退现行巨像（e.variant=-1，原分支逐字节保留）
   - 数值一律走 diffNow()/bossPhase2Threshold()/enemyShotDmg()；不改 DIFF / ET / WAVE_TYPES
   - 新增顶层名：EN_V47B/BOSS_BY_THEME/BOSS_BY_ID/BOSS_ENABLED/BOSS_IRON/BOSS_BULLET_CAP/bossZones
               enemyBulletCount/bossEmit/v47B*（内部助手）/window.__v47.boss/zones/bossConfig
   ============================================================ */
const EN_V47B = {
  '熔渣暴君': 'Slag Tyrant',
  '残垣炮垒': 'Ruin Bastion',
  '荒原头狼': 'Prairie Alpha',
  '沙暴旋涡': 'Sirocco Vortex',
  '泥沼潜鳄': 'Mire Lurker',
  '要塞巨像': 'Fortress Colossus',
  '熔渣暴君 即将来袭，留意红白预警': 'Slag Tyrant incoming. Watch the red/white warnings',
  '残垣炮垒 即将来袭，留意红白预警': 'Ruin Bastion incoming. Watch the red/white warnings',
  '荒原头狼 即将来袭，留意红白预警': 'Prairie Alpha incoming. Watch the red/white warnings',
  '沙暴旋涡 即将来袭，留意红白预警': 'Sirocco Vortex incoming. Watch the red/white warnings',
  '泥沼潜鳄 即将来袭，留意红白预警': 'Mire Lurker incoming. Watch the red/white warnings',
  '正面重甲：绕到侧后方打核心': 'Frontal plating: flank to hit the core',
  '重甲剥落': 'Plating shed',
  '每 50 波五只主题要塞各登场一次，预警语义相同': 'Five themed fortresses rotate every 50 waves; warnings work the same way'
};
Object.assign(EN, EN_V47B);
const BOSS_BY_THEME = [
  { id:'wilds', n:'荒原头狼', en:'Prairie Alpha', hpMul:0.90, spdMul:1.12, chargeMul:0.90,
    fan:{n:3, gap:0.16, spdMul:1.00}, ring:[10,14,18], col:'#d97a86', col2:'#ffd0d8', dark:'#6e2c3a' },
  { id:'forge', n:'熔渣暴君', en:'Slag Tyrant', hpMul:1.08, spdMul:0.90, chargeMul:1.00,
    fan:{n:9, gap:0.105, spdMul:0.72}, ring:[10,14,18], col:'#e0904a', col2:'#ffe0b0', dark:'#7a3410',
    sigFirst:5.0, sigCd:[7.5,6.5,5.6], sigP2:5.2, ventR:54, ventWarn:1.10, ventWarn2:0.95, ventRing:6, ventRing2:8, ventSpd:0.60, ventLife:1.8 },
  { id:'mire', n:'泥沼潜鳄', en:'Mire Lurker', hpMul:1.00, spdMul:0.96, chargeMul:1.05,
    fan:{n:5, gap:0.15, spdMul:0.82}, ring:[10,14,18], col:'#7fa66a', col2:'#d6f0b8', dark:'#33422a' },
  { id:'ruins', n:'残垣炮垒', en:'Ruin Bastion', hpMul:0.90, spdMul:0.98, chargeMul:1.05,
    fan:{n:5, gap:0.15, spdMul:1.00}, ring:[8,12,16], col:'#b8653a', col2:'#ffc48a', dark:'#5e2c14',
    armorFront:0.65, armorRear:1.25, keepRange:true,
    lanceFirst:3.0, lanceCd:4.5, lanceCd2:3.6, lanceSpd:1.70, lanceLife:1.10, lanceLen:420,
    rubbleFirst:4.0, rubbleCd:5.5, rubbleCd2:4.6, rubbleR:46, rubbleWarn:0.95, rubbleN:3, rubbleN2:4 },
  { id:'sand', n:'沙暴旋涡', en:'Sirocco Vortex', hpMul:1.00, spdMul:0.94, chargeMul:0.97,
    fan:{n:7, gap:0.125, spdMul:0.88}, ring:[10,14,18], col:'#e6b46a', col2:'#ffeccc', dark:'#7a4e24' }
];
const BOSS_BY_ID = {}; for(const B0 of BOSS_BY_THEME) BOSS_BY_ID[B0.id] = B0;
/* 变体启用闸门：只开 forge/ruins；其余主题回退现行巨像（e.variant=-1）。回滚时把值改 false 即可。 */
const BOSS_ENABLED = { wilds:false, forge:true, mire:false, ruins:true, sand:false };
const BOSS_IRON = {
  forge: { hull:'#6b3d22', dark:'#24130c', turret:'#7c4a2a', track:'#2e1a10', barrel:'#744226', armor:'#5a3320', trim:'#c87a3e' },
  ruins: { hull:'#6a4732', dark:'#1f1510', turret:'#7a523a', track:'#2b1c14', barrel:'#74503a', armor:'#5e3d2c', trim:'#c98048' }
};
const BOSS_BULLET_CAP = [80, 110, 130];   // 易/普/难：敌方并发弹闸门（Boss 线新增弹幕统一走 bossEmit）
let bossZones = [];                       // 地面区（先预警后结算）：{x,y,r,t,dur,kind:'vent'|'rubble',dmg,ringN}，上限 6，随存档入档
window.__v47 = window.__v47 || {};

function v47BDiffIdx(){ return clamp(OPT.diff|0, 0, 2); }   // v47 合并修正：按基础难度分档（不读 diffNow().bossCharge；Heat H6 会改它导致误判）
/* 预警时长：普通基准 × {易1.10, 普1.00, 难0.88}；并给所有变体新招式一个绝对下限（普 ≥0.85s / 难 ≥0.70s） */
function v47BWarn(base){ return base * [1.10, 1.00, 0.88][v47BDiffIdx()]; }
function v47BWarnFloor(){ return [0.935, 0.85, 0.70][v47BDiffIdx()]; }
function v47BWarnDur(raw){ const f = v47BWarnFloor(); return raw < f ? f : raw; }
function v47BossVariantForTheme(theme){
  const B = BOSS_BY_THEME[theme | 0];
  return (B && BOSS_ENABLED[B.id]) ? B : null;
}
function v47BossById(id){ return (typeof id === 'string' && BOSS_BY_ID[id]) ? BOSS_BY_ID[id] : null; }
function v47BossIsVar(e){ return !!e && typeof e.variant === 'string' && !!BOSS_BY_ID[e.variant]; }
function v47BossBulletBase(){ return 320 * (diffNow().bullet || 1) * (1 + Math.min(0.30, Math.max(0, S.wave - 15) * 0.006)); }
/* P-3 敌方弹幕闸门：仅在每批发射前调用（不是每帧）；超上限整批跳过 */
function enemyBulletCount(){
  let n = 0;
  for(let i = 0; i < bullets.length; i++){ const b = bullets[i]; if(!b.friendly && !b.dead) n++; }
  return n;
}
function bossEmit(list){
  if(!list || !list.length) return 0;
  const cap = BOSS_BULLET_CAP[v47BDiffIdx()] || 110;
  if(enemyBulletCount() + list.length > cap) return 0;
  if(bullets.length + list.length > 338) return 0;   // 离 shoot() 的 340 闸门留 2 发余量
  for(let i = 0; i < list.length; i++) bullets.push(list[i]);
  return list.length;
}
function v47BSfxVent(){ beep(90, 0.25, 'sawtooth', 0.13, 50, true); nz(0.30, 0.18, 320, 0.8); }
function v47BSfxLance(){ nz(0.06, 0.10, 560, 1.6); beep(120, 0.14, 'sawtooth', 0.07, 55); }
function v47BSfxRubble(){ nz(0.16, 0.16, 240, 0.9); beep(70, 0.16, 'triangle', 0.07, 40); }

/* 主炮蓄力时长（变体）：bossCharge × chargeMul × (P2 ? 0.82 : 1)，并夹到预警下限 */
function v47BossChargeDur(e){
  const B = v47BossById(e.variant);
  const raw = diffNow().bossCharge * (B ? B.chargeMul : 1) * (e.phase2 ? 0.82 : 1);
  return v47BWarnDur(raw);
}
function v47BossSigInterval(B, e){
  if(B.id === 'forge') return e.phase2 ? B.sigP2 : B.sigCd[v47BDiffIdx()];
  if(B.id === 'ruins') return e.phase2 ? B.lanceCd2 : B.lanceCd;
  return 5;
}
function v47BossSig2Interval(B, e){
  if(B.id === 'ruins') return e.phase2 ? B.rubbleCd2 : B.rubbleCd;
  return 99;
}
/* makeEnemy() 里对启用的 boss 变体调用；只写纯数据字段（enemies 整体入档，旧档缺省=e.variant 不存在 → 基线巨像） */
function v47BossInit(e, B){
  e.bossKey = B.id; e.col = B.col; e.col2 = B.col2; e.dark = B.dark;
  e.sigStep = 0; e.atkIdx = 0; e.tele = null;
  e.armor = (B.id === 'ruins') ? B.armorFront : 1.0;
  e.keepRange = !!B.keepRange;
  e.teleFanN = B.fan.n; e.teleFanGap = B.fan.gap;
  if(B.id === 'forge'){ e.sigCd = B.sigFirst; }
  else if(B.id === 'ruins'){ e.sigCd = B.lanceFirst; e.sig2Cd = B.rubbleFirst; }
  else { e.sigCd = 5.0; }
}
function v47BossPhase2Init(e){
  const B = v47BossById(e.variant); if(!B) return;
  e.armor = 1.0;          // 废墟：重甲剥落（P2 起全部 ×1.0）
  e.tele = null;          // 过载打断进行中的重炮预警
  e.sigCd = v47BossSigInterval(B, e);
  if(B.id === 'ruins') e.sig2Cd = v47BossSig2Interval(B, e);
}
/* 落点合法化：不落在砖/钢/水格；若在墙内沿最近可站空格推出（确定式，无随机） */
function v47BossLegalSpot(x, y){
  const okT = (gx, gy) => { if(gx < 1 || gy < 1 || gx >= GW - 1 || gy >= GH - 1) return false; const tt = tileIdx(gx, gy); return tt !== BRICK && tt !== STEEL && tt !== WATER; };
  const gx0 = clamp(Math.floor(x / T), 1, GW - 2), gy0 = clamp(Math.floor(y / T), 1, GH - 2);
  if(okT(gx0, gy0)) return { x: clamp(x, gx0 * T + T * 0.15, gx0 * T + T * 0.85), y: clamp(y, gy0 * T + T * 0.15, gy0 * T + T * 0.85) };
  let best = null, bd = 1e18;
  for(let r = 1; r <= 5 && !best; r++){
    for(let dy = -r; dy <= r; dy++) for(let dx = -r; dx <= r; dx++){
      if(Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const gx = gx0 + dx, gy = gy0 + dy;
      if(!okT(gx, gy)) continue;
      const cx = gx * T + T / 2, cy = gy * T + T / 2;
      const d = (cx - x) * (cx - x) + (cy - y) * (cy - y);
      if(d < bd){ bd = d; best = { x: cx, y: cy }; }
    }
  }
  return best || { x: clamp(x, T * 1.5, W - T * 1.5), y: clamp(y, T * 1.5, H - T * 1.5) };
}
/* 熔炉喷口三点：A=玩家当前站位；B=P+clamp(P.v·0.6s,220px) 预测位；C=A+垂直(P→B)±80px（奇偶交替）；全程不用随机数 */
function v47BossVentSpots(e){
  const A = { x: P.x, y: P.y };
  let bx = (P.vx || 0) * 0.6, by = (P.vy || 0) * 0.6;
  const bl = Math.hypot(bx, by);
  if(bl > 220){ bx = bx / bl * 220; by = by / bl * 220; }
  const Bp = { x: A.x + bx, y: A.y + by };
  let dx = bx, dy = by, dl = Math.hypot(dx, dy);
  if(dl < 1){ dx = P.x - e.x; dy = P.y - e.y; dl = Math.hypot(dx, dy) || 1; }
  dx /= dl; dy /= dl;
  const sgn = ((e.sigStep || 0) & 1) ? -1 : 1;
  e.sigStep = (e.sigStep || 0) + 1;
  const C = { x: A.x - dy * 80 * sgn, y: A.y + dx * 80 * sgn };
  return [A, Bp, C].map(p => v47BossLegalSpot(p.x, p.y));
}
/* 废墟落石点：首点=玩家短预测位，其余围绕玩家确定性分布（无随机） */
function v47BossRubbleSpots(e, n){
  let bx = (P.vx || 0) * 0.4, by = (P.vy || 0) * 0.4;
  const bl = Math.hypot(bx, by);
  if(bl > 140){ bx = bx / bl * 140; by = by / bl * 140; }
  const pts = [{ x: P.x + bx, y: P.y + by }];
  const step = e.sigStep || 0;
  for(let i = 1; i < n; i++){
    const a = step * 0.9 + (i - 1) * TAU / Math.max(1, n - 1) + 0.6;
    const rr = 72 + ((i - 1) % 2) * 26;
    pts.push({ x: P.x + Math.cos(a) * rr, y: P.y + Math.sin(a) * rr });
  }
  e.sigStep = step + 1;
  return pts.map(p => v47BossLegalSpot(p.x, p.y));
}
function v47BossAddZone(x, y, r, dur, kind, ringN){
  if(bossZones.length >= 6) return false;   // 并发上限 6
  bossZones.push({ x:x, y:y, r:r, t:0, dur:dur, kind:kind, dmg:1, ringN:ringN });
  return true;
}
function v47BossStartSig(e, B, which){
  if(which === 0 && B.id === 'forge'){
    const spots = v47BossVentSpots(e);
    const dur = v47BWarn(e.phase2 ? B.ventWarn2 : B.ventWarn);
    const rn = e.phase2 ? B.ventRing2 : B.ventRing;
    for(const p of spots) v47BossAddZone(p.x, p.y, B.ventR, dur, 'vent', rn);
    e.sigCd = v47BossSigInterval(B, e);
    v47BSfxVent();
    return true;
  }
  if(which === 0 && B.id === 'ruins'){
    const raw = diffNow().bossCharge * B.chargeMul * (e.phase2 ? 0.85 : 1);
    const dur = v47BWarnDur(raw);
    e.tele = { kind:'lance', t:dur, dur:dur, n: e.phase2 ? 3 : 2, offs: e.phase2 ? [-26, 0, 26] : [-20, 20] };
    e.sigCd = v47BossSigInterval(B, e);
    return true;
  }
  if(which === 1 && B.id === 'ruins'){
    const n = e.phase2 ? B.rubbleN2 : B.rubbleN;
    const spots = v47BossRubbleSpots(e, n);
    const dur = v47BWarn(B.rubbleWarn);
    for(const p of spots) v47BossAddZone(p.x, p.y, B.rubbleR, dur, 'rubble', 0);
    e.sig2Cd = v47BossSig2Interval(B, e);
    v47BSfxRubble();
    return true;
  }
  return false;
}
/* 重炮弹列表（沿当前瞄准角 e.tang：线实时跟瞄，到点按当前 e.tang 发射） */
function v47BossLanceList(e, offs, bv){
  const B = v47BossById(e.variant);
  const a = e.tang, ca = Math.cos(a), sa = Math.sin(a), px = -sa, py = ca;
  const sz = e.size || 1;
  const ox = e.x + ca * 26 * sz, oy = e.y + sa * 26 * sz;
  const spd = bv * ((B && B.lanceSpd) || 1.70), life = (B && B.lanceLife) || 1.10, dmg = enemyShotDmg();
  const list = [];
  for(let i = 0; i < offs.length; i++){
    const off = offs[i];
    list.push({ x: ox + px * off, y: oy + py * off, vx: ca * spd, vy: sa * spd, life: life, bounce: 0, pierce: 0, friendly: false, dmg: dmg, dead: false });
  }
  return list;
}
function v47BossFireLance(e, offs){
  const bv = v47BossBulletBase();
  bossEmit(v47BossLanceList(e, offs, bv));
  e.flash = 0.06; e.fireKick = 0.10;
  muzzleSmoke(e.x, e.y, e.tang, e.size || 1);
  v47BSfxLance();
}
/* 变体签名计时/起手：返回 true 表示本帧有签名在起手或进行中（主炮蓄力顺延） */
function v47BossUpdate(e, dt, canSee, aim){
  const B = v47BossById(e.variant); if(!B) return false;
  if(e.tele){
    e.tele.t -= dt;
    if(e.tele.t <= 0){
      v47BossFireLance(e, e.tele.offs || [-20, 20]);
      e.tele = null;
    }
    return true;
  }
  if(e.phasePause > 0) return false;
  if(e.sigCd === undefined) e.sigCd = 0;
  e.sigCd -= dt;
  if(e.sig2Cd !== undefined) e.sig2Cd -= dt;
  if(e.charge <= 0 && canSee){
    if(e.sigCd <= 0 && v47BossStartSig(e, B, 0)) return true;
    if(B.id === 'ruins' && e.sig2Cd <= 0 && v47BossStartSig(e, B, 1)) return true;
  }
  return false;
}
/* P-4 变体主炮齐射：P1=扇面；P2=[环形 ↔ 扇面(熔炉)/三线重炮(废墟)]；全部经 bossEmit 闸门 */
function v47BossVolley(e, aim, bv, shotDmg){
  const B = v47BossById(e.variant); if(!B) return 0;
  const sz = e.size || 1;
  const ringMode = e.phase2 && e.bossAtk === 1;
  const laneMode = e.phase2 && B.id === 'ruins' && e.bossAtk === 0;
  let fired = 0;
  if(ringMode){
    const ringN = B.ring[v47BDiffIdx()] || B.ring[1];
    const ringSpeed = bv * 0.82;
    const list = [];
    for(let j = 0; j < ringN; j++){
      const a = aim + j * TAU / ringN + rnd(-0.025, 0.025);
      list.push({ x: e.x + Math.cos(a) * 22 * sz, y: e.y + Math.sin(a) * 22 * sz, vx: Math.cos(a) * ringSpeed, vy: Math.sin(a) * ringSpeed, life: 3.6, bounce: 0, pierce: 0, friendly: false, dmg: shotDmg, dead: false });
    }
    list.push({ x: e.x + Math.cos(aim) * 22 * sz, y: e.y + Math.sin(aim) * 22 * sz, vx: Math.cos(aim) * ringSpeed * 1.12, vy: Math.sin(aim) * ringSpeed * 1.12, life: 3.4, bounce: 0, pierce: 0, friendly: false, dmg: shotDmg, dead: false });
    fired = bossEmit(list);
  } else if(laneMode){
    fired = bossEmit(v47BossLanceList(e, [-26, 0, 26], bv));
  } else {
    const n = B.fan.n, gap = B.fan.gap, spd = bv * B.fan.spdMul;
    const list = [];
    for(let j = 0; j < n; j++){
      const a = aim + (j - (n - 1) / 2) * gap + rnd(-0.03, 0.03);
      list.push({ x: e.x + Math.cos(a) * 20 * sz, y: e.y + Math.sin(a) * 20 * sz, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 3.2, bounce: 0, pierce: 0, friendly: false, dmg: shotDmg, dead: false });
    }
    fired = bossEmit(list);
  }
  e.flash = 0.06; e.fireKick = 0.10;
  muzzleSmoke(e.x, e.y, e.tang, sz);
  nz(0.05, 0.06, 760, 2);
  return fired;
}
/* P-1 地面区结算：白环收完 → 半径内 hurtPlayer(1)（吃冲刺 i 帧/护盾/无敌/复活）；熔炉爆后追加环弹，落石不出弹 */
function updateBossZones(dt){
  if(!bossZones.length) return;
  for(let i = bossZones.length - 1; i >= 0; i--){
    const z = bossZones[i];
    z.t += dt;
    if(z.t < z.dur) continue;
    bossZones.splice(i, 1);
    const dx = P.x - z.x, dy = P.y - z.y;
    if(dx * dx + dy * dy <= z.r * z.r && P.inv <= 0) hurtPlayer(z.dmg || 1);
    if(z.kind === 'rubble'){
      ring(z.x, z.y, '#c98a5a', 6, z.r * 1.25, 0.32);
      smoke(z.x, z.y, 7, '#7a5a44'); debris(z.x, z.y, 10, '#9a6a44');
      spark(z.x, z.y, 8, '#ffd0a0', 1.0);
      nz(0.14, 0.16, 240, 0.9);
    } else {
      ring(z.x, z.y, '#ffb060', 7, z.r * 1.5, 0.36);
      ring(z.x, z.y, '#fff3c4', 4, z.r * 0.8, 0.22);
      addLight(z.x, z.y, 90, 0.28, 0);
      spark(z.x, z.y, 12, '#ffcf8a', 1.2);
      smoke(z.x, z.y, 5, '#4a4258');
      nz(0.18, 0.20, 180, 0.8);
      const rn = z.ringN | 0;
      if(rn > 0){
        const spd = v47BossBulletBase() * 0.60, dmg = enemyShotDmg();
        const list = [];
        for(let j = 0; j < rn; j++){
          const a = j * TAU / rn + 0.3;
          list.push({ x: z.x + Math.cos(a) * 8, y: z.y + Math.sin(a) * 8, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 1.8, bounce: 0, pierce: 0, friendly: false, dmg: dmg, dead: false });
        }
        bossEmit(list);
      }
    }
  }
}
/* ---------- v47 BOSS 预警绘制（2D 回退与 GL 叠加层共用；map/s/lwk/u 适配两套坐标系） ---------- */
function v47BMap2D(x, y, z){ return { x: x + hx(z || 0), y: y + hy(z || 0) }; }
function v47BMapGL(x, y, z){ return glProjectDevice(x, y, z || 0); }
function v47BDrawLanes(map, x, y, a, startOff, len, offs, progress, lwk, u){
  const ca = Math.cos(a), sa = Math.sin(a), px = -sa, py = ca;
  const bx0 = x + ca * startOff, by0 = y + sa * startOff;
  const ex0 = bx0 + ca * len, ey0 = by0 + sa * len;
  ctx.save();
  ctx.lineCap = 'butt';
  for(let i = 0; i < offs.length; i++){
    const off = offs[i];
    const p0 = map(bx0 + px * off, by0 + py * off, 4);
    const p1 = map(ex0 + px * off, ey0 + py * off, 4);
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(5,7,9,0.86)'; ctx.lineWidth = 4.8 * lwk;
    ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
    ctx.strokeStyle = ART.tok.enemyAlert; ctx.globalAlpha = 0.55 + 0.35 * progress; ctx.lineWidth = 2.6 * lwk;
    ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
    ctx.strokeStyle = ART.tok.alertHot || '#FFFFFF'; ctx.globalAlpha = 0.88 + 0.12 * Math.abs(Math.sin(S.t * 26));
    ctx.lineWidth = 1.8 * lwk; ctx.setLineDash([16 * 0.55 * u, 4 * 0.55 * u]);
    ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
  }
  ctx.restore();
}
function v47BDrawBossTelegraph(e, map, s, lwk, u){
  const B = v47BossById(e.variant); if(!B) return;
  const hot = !!e.phase2, sz = e.size || 1;
  if(e.charge > 0){
    const full = (e.chargeMax && e.chargeMax > 0) ? e.chargeMax : v47BossChargeDur(e);
    const k = clamp(1 - e.charge / full, 0, 1);
    const o = map(e.x, e.y, 2);
    const rr = sz * ((hot ? 34 : 30) + 26 * k) * s;
    ctx.save();
    ctx.beginPath(); ctx.ellipse(o.x, o.y, rr, rr * COS_T, 0, 0, TAU);
    ctx.strokeStyle = 'rgba(5,7,9,0.90)'; ctx.lineWidth = ((hot ? 3.0 : 2.5) + 3.6) * lwk; ctx.stroke();
    ctx.strokeStyle = ART.tok.enemyAlert; ctx.lineWidth = (hot ? 3.0 : 2.5) * lwk; ctx.stroke();
    ctx.strokeStyle = ART.tok.alertHot || '#FFFFFF'; ctx.lineWidth = Math.max(2.2 * lwk, (hot ? 3.0 : 2.5) * lwk * 0.62); ctx.stroke();
    ctx.globalCompositeOperation = 'lighter';
    const c2 = hot ? '255,190,120' : '255,180,210';
    ctx.strokeStyle = 'rgba(' + c2 + ',' + (0.22 + 0.35 * k).toFixed(3) + ')';
    ctx.lineWidth = 1.4 * lwk;
    const ringMode = hot && e.bossAtk === 1;
    const laneMode = (B.id === 'ruins' && hot && e.bossAtk === 0);
    if(laneMode){
      v47BDrawLanes(map, e.x, e.y, e.tang, 26 * sz, B.lanceLen || 420, [-26, 0, 26], k, lwk, u);
    } else {
      let tt, gap, r0, r1;
      if(ringMode){
        tt = B.ring[v47BDiffIdx()] || B.ring[1]; gap = TAU / tt; r0 = 26 * sz; r1 = r0 + 34 + 44 * k;
      } else {
        tt = e.teleFanN || B.fan.n; gap = e.teleFanGap || B.fan.gap; r0 = 24 * sz; r1 = r0 + 70 + 60 * k;
      }
      ctx.beginPath();
      for(let j = 0; j < tt; j++){
        const a2 = ringMode ? (e.tang + j * gap) : (e.tang + (j - (tt - 1) / 2) * gap);
        const p0 = map(e.x + Math.cos(a2) * r0, e.y + Math.sin(a2) * r0, 0);
        const p1 = map(e.x + Math.cos(a2) * r1, e.y + Math.sin(a2) * r1, 0);
        ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
  if(e.tele && e.tele.kind === 'lance'){
    const k = clamp(1 - e.tele.t / e.tele.dur, 0, 1);
    v47BDrawLanes(map, e.x, e.y, e.tang, 26 * sz, B.lanceLen || 420, e.tele.offs || [-20, 20], k, lwk, u);
  }
}
/* 地面区：15% 红填充 + red 描边 + 白色收缩环（r→0 与倒计时同步）+ 中心十字；落石内圈砖尘色 */
function v47BDrawZones(map, s, lwk){
  if(!bossZones.length) return;
  for(let zi = 0; zi < bossZones.length; zi++){
    const z = bossZones[zi];
    const k = clamp(z.t / z.dur, 0, 1);
    const o = map(z.x, z.y, 0);
    const rx = z.r * s, ry = z.r * s * COS_T;
    ctx.save();
    ctx.fillStyle = 'rgba(255,74,94,0.15)';
    ctx.beginPath(); ctx.ellipse(o.x, o.y, rx, ry, 0, 0, TAU); ctx.fill();
    if(z.kind === 'rubble'){
      ctx.fillStyle = 'rgba(201,138,90,0.16)';
      ctx.beginPath(); ctx.ellipse(o.x, o.y, rx * 0.72, ry * 0.72, 0, 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(5,7,9,0.88)'; ctx.lineWidth = 4.6 * lwk;
    ctx.beginPath(); ctx.ellipse(o.x, o.y, rx, ry, 0, 0, TAU); ctx.stroke();
    ctx.strokeStyle = ART.tok.enemyAlert; ctx.lineWidth = 2.4 * lwk;
    ctx.beginPath(); ctx.ellipse(o.x, o.y, rx, ry, 0, 0, TAU); ctx.stroke();
    const rr = Math.max(0.5, z.r * (1 - k)) * s;
    ctx.strokeStyle = ART.tok.alertHot || '#FFFFFF'; ctx.lineWidth = 2.2 * lwk;
    ctx.beginPath(); ctx.ellipse(o.x, o.y, rr, rr * COS_T, 0, 0, TAU); ctx.stroke();
    const cs = 9 * s;
    ctx.lineWidth = 1.8 * lwk;
    ctx.beginPath();
    ctx.moveTo(o.x - cs, o.y); ctx.lineTo(o.x + cs, o.y);
    ctx.moveTo(o.x, o.y - cs * COS_T); ctx.lineTo(o.x, o.y + cs * COS_T);
    ctx.stroke();
    ctx.restore();
  }
}
/* QA 钩子（增量挂载，不覆盖 window.__v47 其它线字段） */
window.__v47.boss = function(){
  const b = (typeof enemies !== 'undefined') ? enemies.find(function(x){ return x.type === 'boss'; }) : null;
  if(!b) return null;
  const v = (typeof b.variant === 'number' || typeof b.variant === 'string') ? b.variant : -1;
  const B = v47BossById(v);
  return { variant: v, name: B ? tr(B.n) : tr('要塞巨像'), nameEn: B ? B.en : 'Fortress Colossus',
    hp: b.hp, maxhp: b.maxhp, spd: b.spd, phase2: !!b.phase2, phasePause: b.phasePause,
    charge: b.charge || 0, chargeMax: b.chargeMax || 0,
    sigCd: (b.sigCd === undefined ? null : b.sigCd), sig2Cd: (b.sig2Cd === undefined ? null : b.sig2Cd),
    armor: (b.armor === undefined ? null : b.armor),
    tele: b.tele ? { kind:b.tele.kind, t:b.tele.t, dur:b.tele.dur, offs:b.tele.offs } : null,
    theme: S.theme, wave: S.wave };
};
window.__v47.zones = function(){
  return bossZones.map(function(z){ return { x:z.x, y:z.y, r:z.r, t:z.t, dur:z.dur, kind:z.kind, dmg:z.dmg, ringN:z.ringN }; });
};
window.__v47.bossConfig = function(){ return { enabled: Object.assign({}, BOSS_ENABLED), byTheme: BOSS_BY_THEME.map(function(B){ return B.id; }), cap: BOSS_BULLET_CAP.slice() }; };
let paused = false, settingsFromMenu = false;

