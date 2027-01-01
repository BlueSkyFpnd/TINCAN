/* ============================================================
   v47 · 主题 BOSS 变体（BOSS 线：Batch 0 公共脚手架 + Batch 1 熔炉 + Batch 2 废墟 + v47.1 Batch 3/4/5 荒野/砂岩/泥沼）
   - 5/5 启用：forge（熔炉·熔渣暴君）/ ruins（废墟·残垣炮垒）/ wilds（荒野·荒原头狼）/ sand（砂岩·沙暴旋涡）/ mire（泥沼·泥沼潜鳄）
   - 某主题变体未启用/异常时回退现行巨像（e.variant=-1，原分支逐字节保留）
   - 数值一律走 diffNow()/bossPhase2Threshold()/enemyShotDmg()；不改 DIFF / ET / WAVE_TYPES
   - 新增顶层名：EN_V47B/BOSS_BY_THEME/BOSS_BY_ID/BOSS_ENABLED/BOSS_IRON/BOSS_BULLET_CAP/bossZones
                enemyBulletCount/bossEmit/v47B*（内部助手）/window.__v47.boss/zones/bossConfig
   - v47.1 新机制（无随机数）：
       wilds: 绕圈游斗(v47WildsOrbit) + 红色通道预警(tele.kind='lane') + 扑击(e.lungeT/lungeDir/lungeHit/recoverT) + P2 唤群(v47WildsPackCall → spawnQ{add:true})
       sand : 双联转塔旋臂扫射(v47SandStartSweep/v47SandSweepFire/v47SandSweepTick；e.tele.kind='rot'、e.sweep{e.theta,step,n,dir}；P2 三拍 e.atkIdx)
       mire : 下潜不可选中(e.sub>0；hitEnemy 早退/子弹穿透/燃烧停跳/双渲染隐藏) → 出水点白环(bossZones kind:'emerge'，只画不炸) → 出水环(v47MireEmerge)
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
  '绕圈游斗：离开红色通道再还击': 'Circling duel: leave the red lane before striking back',
  '沙暴回旋：顺着旋臂方向绕行': 'Sirocco sweep: circle along the arms',
  '下潜不可选中：白环收完前离开出水点': 'Submerged and untargetable: leave the white ring before it closes',
  '每 50 波五只主题要塞各登场一次，预警语义相同': 'Five themed fortresses rotate every 50 waves; warnings work the same way'
};
Object.assign(EN, EN_V47B);
const BOSS_BY_THEME = [
  { id:'wilds', n:'荒原头狼', en:'Prairie Alpha', hpMul:0.85, spdMul:1.12, chargeMul:0.90,
    fan:{n:3, gap:0.16, spdMul:1.00}, ring:[10,14,18], col:'#d97a86', col2:'#ffd0d8', dark:'#6e2c3a',
    hint:'绕圈游斗：离开红色通道再还击',
    lungeFirst:2.0, lungeCd:7.0, lungeCd2:5.8, lungeLen:240, lungeHalfW:26, lungeWarn:0.85, lungeT:0.38, lungeSpd:640, lungeHitR:20,
    recover:0.40, recover2:0.30, packCd:[14,12,10.5], packN:2, packN60:3, packMax:4 },
  { id:'forge', n:'熔渣暴君', en:'Slag Tyrant', hpMul:1.08, spdMul:0.90, chargeMul:1.00,
    fan:{n:9, gap:0.105, spdMul:0.72}, ring:[10,14,18], col:'#e0904a', col2:'#ffe0b0', dark:'#7a3410',
    sigFirst:5.0, sigCd:[7.5,6.5,5.6], sigP2:5.2, ventR:54, ventWarn:1.10, ventWarn2:0.95, ventRing:6, ventRing2:8, ventSpd:0.60, ventLife:1.8 },
  { id:'mire', n:'泥沼潜鳄', en:'Mire Lurker', hpMul:0.86, spdMul:0.96, chargeMul:1.05,
    fan:{n:5, gap:0.15, spdMul:0.82}, ring:[10,14,18], col:'#7fa66a', col2:'#d6f0b8', dark:'#33422a',
    hint:'下潜不可选中：白环收完前离开出水点',
    subFirst:1.2, subCd:[10.5, 9.0, 8.0], subCd2:7.5, subDur:0.90, subDur2:0.75, emergeR:62,
    emergeRing:8, emergeRing2:10, emergeSpd:0.70, emergeSpd2:0.72, emergeLife:2.2 },
  { id:'ruins', n:'残垣炮垒', en:'Ruin Bastion', hpMul:0.90, spdMul:0.98, chargeMul:1.05,
    fan:{n:5, gap:0.15, spdMul:1.00}, ring:[8,12,16], col:'#b8653a', col2:'#ffc48a', dark:'#5e2c14',
    armorFront:0.70, armorRear:1.10, keepRange:true,
    lanceFirst:3.0, lanceCd:4.5, lanceCd2:3.6, lanceSpd:1.70, lanceLife:1.10, lanceLen:420,
    rubbleFirst:4.0, rubbleCd:5.5, rubbleCd2:4.6, rubbleR:46, rubbleWarn:0.95, rubbleN:3, rubbleN2:4 },
  { id:'sand', n:'沙暴旋涡', en:'Sirocco Vortex', hpMul:1.00, spdMul:0.94, chargeMul:0.97,
    fan:{n:7, gap:0.125, spdMul:0.88}, ring:[10,14,18], col:'#e6b46a', col2:'#ffeccc', dark:'#7a4e24',
    hint:'沙暴回旋：顺着旋臂方向绕行',
    sweepFirst:3.5, sweepCd:6.0, sweepCd2:5.0, sweepWarn:0.80, sweepRounds:3, sweepRounds2:5, sweepGap:0.28,
    sweepStep:0.42, sweepStep2:0.36, sweepOffs:[30,48,66], sweepSpd:0.70, sweepLife:2.6 }
];
const BOSS_BY_ID = {}; for(const B0 of BOSS_BY_THEME) BOSS_BY_ID[B0.id] = B0;
/* 变体启用闸门：5/5 全开（v47.1）。某主题异常/回滚时把值改 false → 该主题回退现行巨像（e.variant=-1）。 */
const BOSS_ENABLED = { wilds:true, forge:true, mire:true, ruins:true, sand:true };
const BOSS_IRON = {
  wilds: { hull:'#6e3b47', dark:'#231218', turret:'#7f4755', track:'#2d1a20', barrel:'#7a4452', armor:'#5c303c', trim:'#d98a98' },
  forge: { hull:'#6b3d22', dark:'#24130c', turret:'#7c4a2a', track:'#2e1a10', barrel:'#744226', armor:'#5a3320', trim:'#c87a3e' },
  mire:  { hull:'#3d4a30', dark:'#141a10', turret:'#475737', track:'#1d2418', barrel:'#445336', armor:'#36422a', trim:'#9cc27a' },
  ruins: { hull:'#6a4732', dark:'#1f1510', turret:'#7a523a', track:'#2b1c14', barrel:'#74503a', armor:'#5e3d2c', trim:'#c98048' },
  sand:  { hull:'#6f5230', dark:'#22180e', turret:'#7d5d38', track:'#2c2014', barrel:'#765634', armor:'#60472a', trim:'#e6b46a' }
};
const BOSS_BULLET_CAP = [80, 110, 130];   // 易/普/难：敌方并发弹闸门（Boss 线新增弹幕统一走 bossEmit）
let bossZones = [];                       // 地面区（先预警后结算）：{x,y,r,t,dur,kind:'vent'|'rubble'|'emerge',dmg,ringN}，上限 6，随存档入档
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
/* 泥沼下潜：不可选中/不可见（双渲染 + 敌方血条 + 预警都跳过）；非 BOSS/未下潜恒 false */
function v47BossHidden(e){ return !!e && e.type === 'boss' && e.sub > 0; }
/* 变体「签名占用」：头狼扑击/硬直；潜鳄下潜/出水硬直。占用期间不蓄力、不开火（含侧舱），位移由 v47BossTick 接管 */
function v47BossBusy(e){
  if(!e) return false;
  if(e.variant === 'wilds') return (e.lungeT > 0) || (e.recoverT > 0);
  if(e.variant === 'mire') return (e.sub > 0) || (e.emergeT > 0);
  return false;
}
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
function v47BSfxLunge(){ nz(0.20, 0.10, 900, 1.3); beep(120, 0.18, 'sine', 0.10, 70); }
function v47BSfxDive(){ beep(220, 0.28, 'sine', 0.10, 70); nz(0.28, 0.12, 420, 0.7); }
function v47BSfxEmerge(){ nz(0.20, 0.16, 280, 0.8); beep(90, 0.20, 'sine', 0.10, 50); }
function v47BSfxSweep(){ nz(0.05, 0.05, 620, 1.2); }

/* 主炮蓄力时长（变体）：bossCharge × chargeMul × (P2 ? 0.82 : 1)，并夹到预警下限 */
function v47BossChargeDur(e){
  const B = v47BossById(e.variant);
  const raw = diffNow().bossCharge * (B ? B.chargeMul : 1) * (e.phase2 ? 0.82 : 1);
  return v47BWarnDur(raw);
}
function v47BossSigInterval(B, e){
  if(B.id === 'forge') return e.phase2 ? B.sigP2 : B.sigCd[v47BDiffIdx()];
  if(B.id === 'ruins') return e.phase2 ? B.lanceCd2 : B.lanceCd;
  if(B.id === 'wilds') return e.phase2 ? B.lungeCd2 : B.lungeCd;
  if(B.id === 'sand') return e.phase2 ? B.sweepCd2 : B.sweepCd;
  if(B.id === 'mire') return e.phase2 ? B.subCd2 : B.subCd[v47BDiffIdx()];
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
  e.lungeT = 0; e.lungeDir = null; e.lungeHit = false; e.recoverT = 0;
  e.orbitSign = 1; e.orbitT = 3.0; e.orbitK = 0; e.packCd = 0;
  e.sweep = null; e.sweepFlip = 1;
  e.sub = 0; e.subDur = 0; e.subTo = null; e.emergeT = 0;
  if(B.id === 'forge'){ e.sigCd = B.sigFirst; }
  else if(B.id === 'ruins'){ e.sigCd = B.lanceFirst; e.sig2Cd = B.rubbleFirst; }
  else if(B.id === 'wilds'){ e.sigCd = B.lungeFirst; }
  else if(B.id === 'sand'){ e.sigCd = B.sweepFirst; }
  else if(B.id === 'mire'){ e.sigCd = B.subFirst; }
  else { e.sigCd = 5.0; }
}
function v47BossPhase2Init(e){
  const B = v47BossById(e.variant); if(!B) return;
  e.armor = 1.0;          // 废墟：重甲剥落（P2 起全部 ×1.0）
  e.tele = null;          // 过载打断进行中的重炮/通道/旋臂蓄势预警
  // v47.1.1：转场不重置已累计的签名计时——保留剩余冷却并按 P2 间隔封顶，避免首轮签名被过载转场整段吃掉
  const sigIv = v47BossSigInterval(B, e);
  e.sigCd = Math.min(e.sigCd === undefined ? sigIv : Math.max(0, e.sigCd), sigIv);
  if(B.id === 'ruins'){
    const sig2Iv = v47BossSig2Interval(B, e);
    e.sig2Cd = Math.min(e.sig2Cd === undefined ? sig2Iv : Math.max(0, e.sig2Cd), sig2Iv);
  }
  if(B.id === 'wilds'){
    // 转场瞬间唤群 1 次（spawnQ 复用既有生成点 + 0.85s 入场预警环）；之后每 packCd 秒再唤（v47BossUpdate 内计时）
    v47WildsPackCall(e, B);
    e.packCd = B.packCd[v47BDiffIdx()];
  }
  if(B.id === 'mire') e.emergeT = 0;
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
/* ---------- v47.1 荒野·荒原头狼（Prairie Alpha） ---------- */
function v47BossSideOf(e){   // 最近地图边：0 上 / 1 下 / 2 左 / 3 右（与 spawnPoint 的 side 同口径）
  const dl = e.x, dr = W - e.x, dt = e.y, db = H - e.y;
  const m = Math.min(dl, dr, dt, db);
  return m === dt ? 0 : (m === db ? 1 : (m === dl ? 2 : 3));
}
function v47WildsPackAlive(){   // 场上存活 + 队列中待入场的跟班数（e.add）
  let n = 0;
  for(const o of enemies) if(o && o.add && o.hp > 0) n++;
  for(const q of spawnQ) if(q && q.add) n++;
  return n;
}
/* 唤群：存活 < 4 才唤；w≥60 每次 3 只、否则 2 只；新 fast 不吃 affix 形参 → 照常 rollAffix（可带 shield/swift/split/burst） */
function v47WildsPackCall(e, B){
  const alive = v47WildsPackAlive();
  if(alive >= B.packMax) return 0;
  const want = (S.wave >= 60) ? B.packN60 : B.packN;
  const n = Math.min(want, B.packMax - alive);
  const side = v47BossSideOf(e);
  for(let i = 0; i < n; i++) spawnQ.push({ type:'fast', add:true, side: side, t: 0.05 + i * 0.22 });
  ring(e.x, e.y, '#ffd0d8', 6, 60, 0.35);
  return n;
}
/* 头狼绕圈：d<160 远离；160≤d≤300 切向绕行（符号 e.orbitSign，每 3–5s 翻转）；d>300 接近 */
function v47WildsOrbit(e, dx, dy, d){
  if(d < 160) return [-dx, -dy];
  if(d <= 300){ const s = (e.orbitSign === -1) ? -1 : 1; return [-dy * s, dx * s]; }
  return [dx, dy];
}
/* ---------- v47.1 泥沼·泥沼潜鳄（Mire Lurker） ---------- */
/* 出水点：玩家为圆心 8 个候选角（45° 间隔，起始角 = sigStep×0.7 取模），半径 170px；
   需非实心格、距玩家 ≥150px、距最近墙 ≥1 格（3×3 无实心）。全不合法 → freeSpot(150,true)；仍失败 → 原地出水。无随机 */
function v47MireEmergeSpot(e, B){
  const step = e.sigStep || 0;
  e.sigStep = step + 1;
  const R = 170;
  const clear3 = (gx, gy) => {
    for(let dy = -1; dy <= 1; dy++) for(let dx = -1; dx <= 1; dx++){
      const tt = tileIdx(gx + dx, gy + dy);
      if(tt === BRICK || tt === STEEL) return false;
    }
    return true;
  };
  for(let k = 0; k < 8; k++){
    const a = step * 0.7 + k * Math.PI / 4;
    const x = P.x + Math.cos(a) * R, y = P.y + Math.sin(a) * R;
    const gx = Math.floor(x / T), gy = Math.floor(y / T);
    if(gx < 1 || gy < 1 || gx >= GW - 1 || gy >= GH - 1) continue;
    if(!clear3(gx, gy)) continue;
    if(Math.hypot(x - P.x, y - P.y) < 150) continue;
    return { x: x, y: y };
  }
  const fs = freeSpot(150, true);
  if(fs && isFinite(fs.x) && isFinite(fs.y) && Math.hypot(fs.x - P.x, fs.y - P.y) >= 150){
    const gx = Math.floor(fs.x / T), gy = Math.floor(fs.y / T);
    const tt = tileIdx(gx, gy);
    if(tt !== BRICK && tt !== STEEL && gx >= 1 && gy >= 1 && gx < GW - 1 && gy < GH - 1) return { x: fs.x, y: fs.y };
  }
  return { x: e.x, y: e.y };
}
/* 出水环：P1 8 发 / P2 10 发，弹速 0.70×bv（P2 0.72），寿命 2.2s；全部经 bossEmit 闸门 */
function v47MireEmerge(e, B){
  const bv = v47BossBulletBase();
  const n = e.phase2 ? B.emergeRing2 : B.emergeRing;
  const spd = bv * (e.phase2 ? B.emergeSpd2 : B.emergeSpd);
  const dmg = enemyShotDmg(), sz = e.size || 1;
  const list = [];
  for(let j = 0; j < n; j++){
    const a = j * TAU / n + 0.2;
    list.push({ x: e.x + Math.cos(a) * 22 * sz, y: e.y + Math.sin(a) * 22 * sz, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: B.emergeLife, bounce: 0, pierce: 0, friendly: false, dmg: dmg, dead: false });
  }
  bossEmit(list);
  ring(e.x, e.y, '#e8f6d0', 10, 76, 0.42);
  ring(e.x, e.y, '#9fd27e', 6, 48, 0.30);
  smoke(e.x, e.y, 6, '#33422a');
  addLight(e.x, e.y, 80, 0.25, 0);
  e.flash = 0.06;
  v47BSfxEmerge();
}
/* ---------- v47.1 砂岩·沙暴旋涡（Sirocco Vortex） ---------- */
/* 旋臂单轮：两臂对置（θ、θ+π），每臂 3 发沿臂半径偏移 30/48/66px 出膛；弹速 0.70×bv、寿命 2.6s */
function v47SandSweepFire(e, B){
  const sw = e.sweep; if(!sw) return 0;
  const bv = v47BossBulletBase(), spd = bv * B.sweepSpd, dmg = enemyShotDmg();
  const list = [];
  for(let arm = 0; arm < 2; arm++){
    const a = sw.theta + arm * Math.PI, ca = Math.cos(a), sa = Math.sin(a);
    for(let k = 0; k < B.sweepOffs.length; k++){
      const off = B.sweepOffs[k];
      list.push({ x: e.x + ca * off, y: e.y + sa * off, vx: ca * spd, vy: sa * spd, life: B.sweepLife, bounce: 0, pierce: 0, friendly: false, dmg: dmg, dead: false });
    }
  }
  sw.flash = 0.12;
  v47BSfxSweep();
  return bossEmit(list);
}
/* 开始旋臂：P1 3 轮 / P2 5 轮，方向每次交替（e.sweepFlip，确定性）；立即发第 1 轮（θ0=蓄势锁定角） */
function v47SandStartSweep(e, B, theta0){
  const n = e.phase2 ? B.sweepRounds2 : B.sweepRounds;
  e.sweepFlip = (e.sweepFlip === 1) ? -1 : 1;
  const dir = e.sweepFlip;
  e.charge = 0;
  e.sweep = { left: dir < 0, theta: theta0, step: 0, t: 0, dir: dir, n: n, gap: B.sweepGap, spd: e.phase2 ? B.sweepStep2 : B.sweepStep, flash: 0 };
  v47SandSweepFire(e, B);      // 第 1 轮 @θ0
  e.sweep.step = 1;
}
/* 轮间隔 0.28s：每到点 θ += dir·step（P1 0.42 / P2 0.36）再发一轮；末轮后 ~0.12s 收臂 */
function v47SandSweepTick(e, dt, B){
  const sw = e.sweep; if(!sw) return;
  sw.t += dt;
  if(sw.flash > 0) sw.flash = Math.max(0, sw.flash - dt);
  if(sw.step < sw.n && sw.t >= sw.gap){
    sw.t -= sw.gap;
    sw.theta += sw.dir * sw.spd;
    v47SandSweepFire(e, B);
    sw.step++;
  }
  if(sw.step >= sw.n && sw.t >= 0.12) e.sweep = null;
}
function v47BossAddZone(x, y, r, dur, kind, ringN){
  if(bossZones.length >= 6) return false;   // 并发上限 6
  bossZones.push({ x:x, y:y, r:r, t:0, dur:dur, kind:kind, dmg:(kind === 'emerge' ? 0 : 1), ringN:ringN });
  return true;
}
function v47BossStartSig(e, B, which, aim){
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
  if(which === 0 && B.id === 'wilds'){
    const d = Math.hypot(P.x - e.x, P.y - e.y);
    if(d < 80 || d > 420) return false;                      // 只在 dist∈[80,420] 启动
    const ang = Math.atan2(P.y - e.y, P.x - e.x);            // 锁定即固定（通道不跟瞄）
    const dur = v47BWarnDur(v47BWarn(B.lungeWarn));
    e.tele = { kind:'lane', ang: ang, len: B.lungeLen, halfW: B.lungeHalfW, t: dur, dur: dur };
    e.sigCd = v47BossSigInterval(B, e);
    v47BSfxLunge();
    return true;
  }
  if(which === 0 && B.id === 'sand'){
    if(e.sweep) return false;
    const dur = v47BWarnDur(v47BWarn(B.sweepWarn));
    e.tele = { kind:'rot', ang: aim, arms:2, t: dur, dur: dur };    // θ0 = 启动瞬间 aim（指向玩家）
    e.sigCd = v47BossSigInterval(B, e);
    return true;
  }
  if(which === 0 && B.id === 'mire'){
    if(e.sub > 0) return false;
    const dur = v47BWarnDur(v47BWarn(e.phase2 ? B.subDur2 : B.subDur));
    const spot = v47MireEmergeSpot(e, B);                    // 出水点先锁定（不再变）
    e.sub = dur; e.subDur = dur; e.subTo = spot;
    e.charge = 0; e.vx = 0; e.vy = 0;
    e.sigCd = v47BossSigInterval(B, e);
    ring(e.x, e.y, '#d6f0b8', 8, 52, 0.42);                  // 原位置涟漪
    smoke(e.x, e.y, 5, '#2e3a24');
    v47BossAddZone(spot.x, spot.y, B.emergeR, dur, 'emerge', 0);   // 出水点白环：只画不炸
    v47BSfxDive();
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
  // 头狼 P2：唤群计时（转场已唤 1 次；之后每 12s / 易 14 / 难 10.5，跟班 <4 才唤）
  if(B.id === 'wilds' && e.phase2){
    if(e.packCd === undefined || e.packCd === null) e.packCd = B.packCd[v47BDiffIdx()];
    e.packCd -= dt;
    if(e.packCd <= 0){ e.packCd = B.packCd[v47BDiffIdx()]; v47WildsPackCall(e, B); }
  }
  if(v47BossBusy(e)) return true;                          // 扑击/硬直/下潜/出水硬直：不蓄力不出招
  if(e.sweep){ v47SandSweepTick(e, dt, B); return true; }  // 旋臂扫射中：主炮停火（sigBusy）
  if(e.tele){
    e.tele.t -= dt;
    if(e.tele.t <= 0){
      const tele = e.tele; e.tele = null;
      if(tele.kind === 'lance'){ v47BossFireLance(e, tele.offs || [-20, 20]); }
      else if(tele.kind === 'lane'){
        e.lungeT = B.lungeT; e.lungeDir = tele.ang; e.lungeHit = false;
        e.dirx = 0; e.diry = 0; e.vx = 0; e.vy = 0;
        e.cd = Math.max(e.cd || 0, 0.3);
        v47BSfxLunge();
      } else if(tele.kind === 'rot'){ v47SandStartSweep(e, B, tele.ang); }
    }
    return true;
  }
  if(e.phasePause > 0) return false;
  if(e.sigCd === undefined) e.sigCd = 0;
  e.sigCd -= dt;
  if(e.sig2Cd !== undefined) e.sig2Cd -= dt;
  if(e.charge <= 0 && canSee){
    if(B.id === 'sand' && e.phase2){
      // 旋涡 P2 三拍循环 [环 → 扇 → 旋]：第三拍（atkIdx=2）在 cd 就绪且旋臂冷却（sigCd=5.0）结束后起手沙暴回旋
      if(e.atkIdx === 2 && e.cd <= 0){
        if(e.sigCd <= 0 && v47BossStartSig(e, B, 0, aim)){ e.atkIdx = 0; return true; }
        return true;                       // 第三拍等待中：不蓄力、不出扇面
      }
    } else {
      if(e.sigCd <= 0 && v47BossStartSig(e, B, 0, aim)) return true;
      if(B.id === 'ruins' && e.sig2Cd <= 0 && v47BossStartSig(e, B, 1, aim)) return true;
    }
  }
  return false;
}
/* 变体逐帧状态机（updateEnemies 的 think 之前调用）：
   返回 true = 本帧位移由变体接管（扑击已在内部 moveEntity / 通道蓄势·硬直·下潜原地不动），调用方跳过常规移动
   并强制 dirx=diry=0；返回 false = 常规移动（头狼绕圈符号计时在此推进）。全程不耗随机流。 */
function v47BossTick(e, dt){
  const B = v47BossById(e.variant); if(!B) return false;
  if(B.id === 'wilds'){
    if(e.tele && e.tele.kind === 'lane'){ e.vx = 0; e.vy = 0; e.dirx = 0; e.diry = 0; return true; }   // 通道蓄势：原地锁定
    if(e.lungeT > 0){
      const spd = B.lungeSpd * (1 + Math.min(0.30, Math.max(0, S.wave - 15) * 0.006));   // 640px/s，不吃 spdMul/slowT/wet
      moveEntity(e, Math.cos(e.lungeDir) * spd * dt, Math.sin(e.lungeDir) * spd * dt, e.size);
      e.ang = angLerp(e.ang, e.lungeDir, 1 - Math.exp(-dt * 14));
      e.tread = (e.tread || 0) + spd * dt * 1.6;
      if(!e.lungeHit && Math.hypot(e.x - P.x, e.y - P.y) < B.lungeHitR * (e.size || 1)){
        e.lungeHit = true;       // 每次扑击只结算 1 次
        hurtPlayer(1);           // 吃冲刺 i 帧 / P.inv / 护盾 / 复活
      }
      e.lungeT -= dt;
      if(e.lungeT <= 0){ e.lungeT = 0; e.recoverT = e.phase2 ? B.recover2 : B.recover; }
      e.vx = 0; e.vy = 0;
      return true;
    }
    if(e.recoverT > 0){ e.recoverT -= dt; if(e.recoverT < 0) e.recoverT = 0; e.vx = 0; e.vy = 0; return true; }
    if(e.orbitT === undefined) e.orbitT = 3.0;
    e.orbitT -= dt;
    if(e.orbitT <= 0){                 // 绕圈符号翻转：确定性 3→4→5s 循环（不耗 grnd）
      e.orbitSign = -(e.orbitSign || 1);
      e.orbitK = ((e.orbitK || 0) + 1) % 3;
      e.orbitT = 3 + e.orbitK;
    }
    return false;
  }
  if(B.id === 'mire'){
    if(e.sub > 0){
      e.sub -= dt;
      if(e.sub <= 0){
        e.sub = 0;
        if(e.subTo && isFinite(e.subTo.x) && isFinite(e.subTo.y)){ e.x = e.subTo.x; e.y = e.subTo.y; }
        e.subTo = null;
        e.vx = 0; e.vy = 0; e.dirx = 0; e.diry = 0;
        e.emergeT = 0.25; e.charge = 0;
        e.cd = Math.max(e.cd || 0, 0.35);
        v47MireEmerge(e, B);           // 出水环（此刻与 bossZones 的 emerge 白环同帧收完）
      }
      e.vx = 0; e.vy = 0;
      return true;
    }
    if(e.emergeT > 0){ e.emergeT -= dt; if(e.emergeT < 0) e.emergeT = 0; e.vx = 0; e.vy = 0; return true; }
    return false;
  }
  return false;
}
/* P-4 变体主炮齐射：P1=扇面；P2=[环形 ↔ 扇面]（熔炉/荒野/泥沼/废墟三线重炮）；旋涡 P2 三拍 [环形 ↔ 扇面 ↔ 旋臂]；全部经 bossEmit 闸门 */
function v47BossVolley(e, aim, bv, shotDmg){
  const B = v47BossById(e.variant); if(!B) return 0;
  const sz = e.size || 1;
  const ringMode = e.phase2 && (B.id === 'sand' ? e.atkIdx === 0 : e.bossAtk === 1);
  const laneMode = e.phase2 && B.id === 'ruins' && e.bossAtk === 0;
  let fired = 0;
  if(ringMode){
    const ringN = B.ring[v47BDiffIdx()] || B.ring[1];
    const ringSpeed = bv * 0.82;
    const list = [];
    if(B.id === 'mire'){
      // 泥沼：毒泡双环 —— 内圈 ringN/2 @0.68bv，外圈 ringN/2 @0.88bv，角度错开半步；总数 = 基线 ringN（10/14/18）
      const half = Math.max(1, Math.round(ringN / 2));
      for(let j = 0; j < half; j++){
        const a1 = aim + j * TAU / half;
        list.push({ x: e.x + Math.cos(a1) * 22 * sz, y: e.y + Math.sin(a1) * 22 * sz, vx: Math.cos(a1) * bv * 0.68, vy: Math.sin(a1) * bv * 0.68, life: 3.6, bounce: 0, pierce: 0, friendly: false, dmg: shotDmg, dead: false });
        const a2 = aim + (j + 0.5) * TAU / half;
        list.push({ x: e.x + Math.cos(a2) * 22 * sz, y: e.y + Math.sin(a2) * 22 * sz, vx: Math.cos(a2) * bv * 0.88, vy: Math.sin(a2) * bv * 0.88, life: 3.6, bounce: 0, pierce: 0, friendly: false, dmg: shotDmg, dead: false });
      }
    } else {
      for(let j = 0; j < ringN; j++){
        const a = aim + j * TAU / ringN + rnd(-0.025, 0.025);
        list.push({ x: e.x + Math.cos(a) * 22 * sz, y: e.y + Math.sin(a) * 22 * sz, vx: Math.cos(a) * ringSpeed, vy: Math.sin(a) * ringSpeed, life: 3.6, bounce: 0, pierce: 0, friendly: false, dmg: shotDmg, dead: false });
      }
      list.push({ x: e.x + Math.cos(aim) * 22 * sz, y: e.y + Math.sin(aim) * 22 * sz, vx: Math.cos(aim) * ringSpeed * 1.12, vy: Math.sin(aim) * ringSpeed * 1.12, life: 3.4, bounce: 0, pierce: 0, friendly: false, dmg: shotDmg, dead: false });
    }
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
/* P-1 地面区结算：白环收完 → 半径内 hurtPlayer(1)（吃冲刺 i 帧/护盾/无敌/复活）；熔炉爆后追加环弹，落石不出弹，emerge（潜鳄出水点）只画不炸 */
function updateBossZones(dt){
  if(!bossZones.length) return;
  for(let i = bossZones.length - 1; i >= 0; i--){
    const z = bossZones[i];
    z.t += dt;
    if(z.t < z.dur) continue;
    bossZones.splice(i, 1);
    if(z.kind !== 'emerge'){
      const dx = P.x - z.x, dy = P.y - z.y;
      if(dx * dx + dy * dy <= z.r * z.r && P.inv <= 0) hurtPlayer(z.dmg || 1);
    }
    if(z.kind === 'emerge'){
      ring(z.x, z.y, '#e8f6d0', 8, z.r * 1.1, 0.34);
      nz(0.12, 0.10, 520, 0.7);
    } else if(z.kind === 'rubble'){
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
    ctx.strokeStyle = ART.tok.alertHot || '#FFFFFF'; ctx.globalAlpha = OPT.reduceFlash ? 0.95 : (0.88 + 0.12 * Math.abs(Math.sin(S.t * 26)));
    ctx.lineWidth = 1.8 * lwk; ctx.setLineDash([16 * 0.55 * u, 4 * 0.55 * u]);
    ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
  }
  ctx.restore();
}
/* 头狼「红色通道」：15% 红填充四边形 + 红边 + 白热中线（虚线 80% 占空比）；起点=BOSS 中心，长 len，半宽 halfW */
function v47BDrawLaneChannel(map, x, y, a, len, halfW, progress, lwk, u){
  const ca = Math.cos(a), sa = Math.sin(a), px = -sa, py = ca;
  const c = [
    map(x + px * halfW, y + py * halfW, 0),
    map(x + ca * len + px * halfW, y + ca * len + py * halfW, 0),
    map(x + ca * len - px * halfW, y + ca * len - py * halfW, 0),
    map(x - px * halfW, y - py * halfW, 0)
  ];
  ctx.save();
  ctx.beginPath(); ctx.moveTo(c[0].x, c[0].y); ctx.lineTo(c[1].x, c[1].y); ctx.lineTo(c[2].x, c[2].y); ctx.lineTo(c[3].x, c[3].y); ctx.closePath();
  ctx.fillStyle = cbAlertFill(0.15); ctx.fill();
  ctx.strokeStyle = ART.tok.enemyAlert; ctx.globalAlpha = 0.60 + 0.35 * progress; ctx.lineWidth = 2.6 * lwk; ctx.stroke();
  const p0 = map(x, y, 0), p1 = map(x + ca * len, y + sa * len, 0);
  ctx.strokeStyle = ART.tok.alertHot || '#FFFFFF'; ctx.lineWidth = 1.8 * lwk;
  ctx.globalAlpha = OPT.reduceFlash ? 0.95 : (0.88 + 0.12 * Math.abs(Math.sin(S.t * 26)));
  ctx.setLineDash([16 * 0.55 * u, 4 * 0.55 * u]);
  ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
  ctx.restore();
}
/* 旋涡「旋臂」：两条对置的红白径向线（θ、θ+π），沿真实世界角投影；flash>0 时线宽脉冲加粗 */
function v47BDrawArms(map, x, y, theta, len, k, lwk, u, flash){
  ctx.save();
  ctx.lineCap = 'butt';
  for(let arm = 0; arm < 2; arm++){
    const a = theta + arm * Math.PI, ca = Math.cos(a), sa = Math.sin(a);
    const p0 = map(x, y, 0), p1 = map(x + ca * len, y + sa * len, 0);
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(5,7,9,0.86)'; ctx.lineWidth = 4.8 * lwk;
    ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
    ctx.strokeStyle = ART.tok.enemyAlert; ctx.globalAlpha = 0.55 + 0.35 * k; ctx.lineWidth = 2.8 * lwk;
    ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
    ctx.strokeStyle = ART.tok.alertHot || '#FFFFFF'; ctx.globalAlpha = OPT.reduceFlash ? 0.95 : (0.86 + 0.14 * Math.abs(Math.sin(S.t * 26)));
    ctx.lineWidth = (1.9 + 1.8 * (flash || 0)) * lwk; ctx.setLineDash([16 * 0.55 * u, 4 * 0.55 * u]);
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
    ctx.beginPath(); ctx.ellipse(o.x, o.y, rr, rr * COS_TA, 0, 0, TAU);
    ctx.strokeStyle = 'rgba(5,7,9,0.90)'; ctx.lineWidth = ((hot ? 3.0 : 2.5) + 3.6) * lwk; ctx.stroke();
    ctx.strokeStyle = ART.tok.enemyAlert; ctx.lineWidth = (hot ? 3.0 : 2.5) * lwk; ctx.stroke();
    ctx.strokeStyle = ART.tok.alertHot || '#FFFFFF'; ctx.lineWidth = Math.max(2.2 * lwk, (hot ? 3.0 : 2.5) * lwk * 0.62); ctx.stroke();
    ctx.globalCompositeOperation = 'lighter';
    const c2 = cbAlertGlowRGB(hot);
    ctx.strokeStyle = 'rgba(' + c2 + ',' + (0.22 + 0.35 * k).toFixed(3) + ')';
    ctx.lineWidth = 1.4 * lwk;
    const ringMode = hot && (B.id === 'sand' ? e.atkIdx === 0 : e.bossAtk === 1);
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
  if(e.tele && e.tele.kind === 'lane'){
    const k = clamp(1 - e.tele.t / e.tele.dur, 0, 1);
    v47BDrawLaneChannel(map, e.x, e.y, e.tele.ang, e.tele.len || 240, e.tele.halfW || 26, k, lwk, u);
  }
  if(e.tele && e.tele.kind === 'rot'){
    const k = clamp(1 - e.tele.t / e.tele.dur, 0, 1);
    v47BDrawArms(map, e.x, e.y, e.tele.ang, 190, k, lwk, u, 0);
  }
  if(e.sweep){
    v47BDrawArms(map, e.x, e.y, e.sweep.theta, 190, 1, lwk, u, e.sweep.flash ? clamp(e.sweep.flash / 0.12, 0, 1) : 0);
  }
}
/* 地面区：15% 红填充 + red 描边 + 白色收缩环（r→0 与倒计时同步）+ 中心十字；落石内圈砖尘色；emerge（潜鳄出水点）内圈苔白 */
function v47BDrawZones(map, s, lwk){
  if(!bossZones.length) return;
  for(let zi = 0; zi < bossZones.length; zi++){
    const z = bossZones[zi];
    const k = clamp(z.t / z.dur, 0, 1);
    const o = map(z.x, z.y, 0);
    const rx = z.r * s, ry = z.r * s * COS_TA;
    ctx.save();
    ctx.fillStyle = cbAlertFill(0.15);
    ctx.beginPath(); ctx.ellipse(o.x, o.y, rx, ry, 0, 0, TAU); ctx.fill();
    if(z.kind === 'rubble'){
      ctx.fillStyle = 'rgba(201,138,90,0.16)';
      ctx.beginPath(); ctx.ellipse(o.x, o.y, rx * 0.72, ry * 0.72, 0, 0, TAU); ctx.fill();
    } else if(z.kind === 'emerge'){
      ctx.fillStyle = 'rgba(214,240,184,0.14)';
      ctx.beginPath(); ctx.ellipse(o.x, o.y, rx * 0.78, ry * 0.78, 0, 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(5,7,9,0.88)'; ctx.lineWidth = 4.6 * lwk;
    ctx.beginPath(); ctx.ellipse(o.x, o.y, rx, ry, 0, 0, TAU); ctx.stroke();
    ctx.strokeStyle = ART.tok.enemyAlert; ctx.lineWidth = 2.4 * lwk;
    ctx.beginPath(); ctx.ellipse(o.x, o.y, rx, ry, 0, 0, TAU); ctx.stroke();
    const rr = Math.max(0.5, z.r * (1 - k)) * s;
    ctx.strokeStyle = ART.tok.alertHot || '#FFFFFF'; ctx.lineWidth = 2.2 * lwk;
    ctx.beginPath(); ctx.ellipse(o.x, o.y, rr, rr * COS_TA, 0, 0, TAU); ctx.stroke();
    const cs = 9 * s;
    ctx.lineWidth = 1.8 * lwk;
    ctx.beginPath();
    ctx.moveTo(o.x - cs, o.y); ctx.lineTo(o.x + cs, o.y);
    ctx.moveTo(o.x, o.y - cs * COS_TA); ctx.lineTo(o.x, o.y + cs * COS_TA);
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
    tele: b.tele ? { kind:b.tele.kind, t:b.tele.t, dur:b.tele.dur, offs:b.tele.offs, ang:b.tele.ang, len:b.tele.len, halfW:b.tele.halfW } : null,
    /* v47.1 新变体读数（QA 用；不影响旧字段） */
    atkIdx: b.atkIdx,
    sweep: b.sweep ? { theta:b.sweep.theta, step:b.sweep.step, n:b.sweep.n, dir:b.sweep.dir, t:b.sweep.t, gap:b.sweep.gap, left:!!b.sweep.left } : null,
    lungeT: b.lungeT || 0, lungeDir: (b.lungeDir === undefined ? null : b.lungeDir), lungeHit: !!b.lungeHit, recoverT: b.recoverT || 0,
    orbitSign: (b.orbitSign === undefined ? null : b.orbitSign), packCd: (b.packCd === undefined ? null : b.packCd),
    sub: b.sub || 0, subDur: b.subDur || 0, subTo: b.subTo ? { x:b.subTo.x, y:b.subTo.y } : null, emergeT: b.emergeT || 0,
    zoneKinds: bossZones.map(function(z){ return z.kind; }),
    theme: S.theme, wave: S.wave };
};
window.__v47.zones = function(){
  return bossZones.map(function(z){ return { x:z.x, y:z.y, r:z.r, t:z.t, dur:z.dur, kind:z.kind, dmg:z.dmg, ringN:z.ringN }; });
};
window.__v47.bossConfig = function(){ return { enabled: Object.assign({}, BOSS_ENABLED), byTheme: BOSS_BY_THEME.map(function(B){ return B.id; }), cap: BOSS_BULLET_CAP.slice() }; };
let paused = false, settingsFromMenu = false;
