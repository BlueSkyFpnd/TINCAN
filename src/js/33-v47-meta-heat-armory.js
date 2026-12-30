/* ============================================================
   v47 · 元进度线（meta）：Ascension Heat 1–10 + 军械库（钢铁徽章 / MVP 5 件）
   存储：tincan.asc（Heat 进度）/ tincan.meta（徽章与解锁物）；均为纯本地新键，缺失时安全初始化。
   原则：DIFF 表与 OPT.diff 永不修改；Heat 只在读取侧由 diffNow() 合成；全部规则是 (heat, wave) 的确定性纯函数，
         不新增任何 grnd()/rnd()/Math.random() 调用；Heat 0 / 每日挑战与 v46.1.0 逐位同流。
   文案：新增中文常量在 V47_TXT，英文在 EN_V47；紧随其后并入 EN（已存在的键不覆盖）。
   ============================================================ */
const V47_TXT = {
  asc: '进阶难度',
  unlockCond: '在任意难度击败第 30 波要塞 BOSS 解锁进阶难度',
  lockedHeat: '未解锁：击败第 30 波要塞 BOSS 解锁进阶难度',
  ascUnlocked: '已解锁 · 进阶难度',
  ascHint: '已解锁 · 进阶难度 — 在标题界面用 HEAT 调节',
  achFirst: '初燃',
  achFirstDesc: '以 Heat 1 或更高击败任意要塞 BOSS',
  achMelt: '熔毁行者',
  achMeltDesc: '以 Heat 10 击败第 20 波要塞 BOSS',
  armory: '军械库',
  badges: '钢铁徽章',
  badge: '徽章',
  owned: '已拥有',
  unlock: '解锁',
  noBadges: '徽章不足',
  unlockedPrefix: '已解锁 · ',
  badgePlus: '徽章 +{n}',
  dailyBadge: '每日挑战完成 · 徽章 +5',
  condForgeheart: '需先拥有「车体·炉心」',
  condAsc: '需已解锁进阶难度',
  condH3Boss10: '需以 Heat 3 击败第 10 波 BOSS',
  items: {
    pal_rustgold:    { name:'涂装·锈金', desc:'新配色 · 车间可选' },
    pal_aurora:      { name:'涂装·极光', desc:'新配色 · 车间可选' },
    card_glass:      { name:'玻璃大炮',  desc:'伤害 +2 · 生命上限 -1' },
    hull_forgeheart: { name:'车体·炉心', desc:'生命 +2 · 移速 -10% · 余温：每波开始若生命为 1 则回复 1 点' },
    card_rail:       { name:'磁轨加速',  desc:'弹速 +35% · 穿透 +1 · 射速 -10%' },
    /* v47.1 二期 6 件（设计稿 B.3 / §5.2） */
    hull_shade:      { name:'车体·掠影',     desc:'生命 -1 · 移速 +18% · 滑步：冲刺冷却 -25%' },
    gadget_twin:     { name:'附件·双联炮座', desc:'弹丸 +1 · 射速 -10%' },
    armor_ember:     { name:'装甲·余烬镀层', desc:'生命 +1 · 受伤无敌 +0.3s · 受击反弹 1' },
    card_scav:       { name:'以战养战',      desc:'每 5 次击杀回复 1 生命（等级越高越易）' },
    card_phase:      { name:'相位校准',      desc:'受伤无敌 +0.8s · 暴击 +10%' },
    hull_prism:      { name:'车体·棱镜',     desc:'生命 +1 · 移速 -4% · 折光：受伤后无敌时间 +0.5s' }
  }
};
const EN_V47 = {
  '进阶难度': 'Ascension',
  '在任意难度击败第 30 波要塞 BOSS 解锁进阶难度': 'Defeat the Wave 30 Fortress BOSS on any difficulty to unlock Ascension',
  '未解锁：击败第 30 波要塞 BOSS 解锁进阶难度': 'Locked: defeat the Wave 30 Fortress BOSS to unlock Ascension',
  '已解锁 · 进阶难度': 'Unlocked · Ascension',
  '已解锁 · 进阶难度 — 在标题界面用 HEAT 调节': 'Unlocked · Ascension — tune HEAT on the title screen',
  '余烬': 'Ember', '灼热': 'Sear', '淬火': 'Quench', '过载': 'Overload', '断供': 'Shortfall',
  '锁喉': 'Chokehold', '焦土': 'Scorched', '白热': 'White Heat', '处刑': 'Execution', '熔毁': 'Meltdown',
  '敌弹速度 +6% · 敌人开火间隔 -4%': 'Enemy bullet speed +6% · Enemy fire interval -4%',
  '敌人移速 +5% · 每波敌人 +5% · 敌人数量上限每 2 点 Heat +1': 'Enemy move speed +5% · Enemy count +5% · Enemy cap +1 per 2 Heat',
  '精英保底：每 6 个敌人必有 1 个带词缀（轮换，不耗随机数）· 词缀提前 1 波 · 词缀概率 +10%': 'Elite guarantee: every 6th enemy carries an affix (rotating, no RNG cost) · Affixes start 1 wave earlier · Affix chance +10%',
  '敌人生命 +8% · 敌方子弹伤害升级提前 4 波': 'Enemy HP +8% · Enemy bullet damage tiers arrive 4 waves earlier',
  '清波选卡 5→4 张 · BOSS 奖励 3→2 次': 'Card picks 5→4 · BOSS rewards 3→2',
  '敌人开火间隔再 -5% · 狙击/BOSS 蓄力预警 -10% · 词缀概率 +20%（上限 36%）': 'Enemy fire interval -5% more · Sniper/BOSS charge telegraph -10% · Affix chance +20% (cap 36%)',
  '取消每 3 波清波回血 · 开局复活次数 -1': 'No heal every 3 waves · Start with 1 fewer spare tank',
  'BOSS 核心过载阈值 +8% · BOSS 生命 +10%': 'BOSS Core Overload threshold +8% · BOSS HP +10%',
  '精英保底加密为每 4 个敌人必有 1 个 · BOSS 波额外出现 1 辆带护盾的重装': 'Elite guarantee: every 4th enemy · BOSS waves add 1 shielded Heavy',
  '敌弹速度再 +8% · 敌人数再 +8% · 敌移速再 +4% · 词缀上限 42% · 要塞波随从系数 0.60→0.80': 'Enemy bullet speed +8% more · Enemy count +8% more · Enemy speed +4% more · Affix cap 42% · Fortress escort multiplier 0.60→0.80',
  '初燃': 'First Flame',
  '以 Heat 1 或更高击败任意要塞 BOSS': 'Defeat any Fortress BOSS at Heat 1 or higher',
  '熔毁行者': 'Meltdown Runner',
  '以 Heat 10 击败第 20 波要塞 BOSS': 'Defeat the Wave 20 Fortress BOSS at Heat 10',
  '军械库': 'Armory',
  '钢铁徽章': 'Iron Badges',
  '徽章': 'Badges',
  '已拥有': 'Owned',
  '解锁': 'Unlock',
  '徽章不足': 'Not enough badges',
  '已解锁 · ': 'Unlocked · ',
  '徽章 +{n}': 'Badges +{n}',
  '每日挑战完成 · 徽章 +5': 'Daily Challenge complete · Badges +5',
  '需先拥有「车体·炉心」': 'Requires: Hull · Forgeheart',
  '需已解锁进阶难度': 'Requires: Ascension unlocked',
  '需以 Heat 3 击败第 10 波 BOSS': 'Requires: defeat the Wave 10 BOSS at Heat 3 or higher',
  '涂装·锈金': 'Livery · Rust Gold',
  '涂装·极光': 'Livery · Aurora',
  '车体·炉心': 'Hull · Forgeheart',
  '生命 +2 · 移速 -10% · 余温：每波开始若生命为 1 则回复 1 点': 'HP +2 · Speed -10% · Embers: at wave start, if at 1 HP heal 1',
  '玻璃大炮': 'Glass Cannon',
  '伤害 +2 · 生命上限 -1': 'Damage +2 · Max HP -1',
  '磁轨加速': 'Rail Feed',
  '弹速 +35% · 穿透 +1 · 射速 -10%': 'Bullet speed +35% · Pierce +1 · Fire rate -10%',
  '新配色 · 车间可选': 'New livery · selectable in the garage',
  '炉心': 'Forgeheart',
  '锈金': 'Rust Gold',
  '极光': 'Aurora',
  '生命+2 移速-10% · 余温：每波开始若生命为 1 则回 1 点': 'HP +2 · Speed -10% · Embers: at wave start, if at 1 HP heal 1',
  '伤害+2 · 生命上限-1': 'Damage +2 · Max HP -1',
  '弹速+35% · 穿透+1 · 射速-10%': 'Bullet speed +35% · Pierce +1 · Fire rate -10%',
  /* v47.1 二期 6 件（军械库条目 + 车间 PARTS + 选卡 UPGS 三处显示文案） */
  '车体·掠影': 'Hull · Shade',
  '生命 -1 · 移速 +18% · 滑步：冲刺冷却 -25%': 'HP -1 · Speed +18% · Slipstep: dash cooldown -25%',
  '附件·双联炮座': 'Gadget · Twin Mount',
  '弹丸 +1 · 射速 -10%': 'Projectiles +1 · Fire rate -10%',
  '装甲·余烬镀层': 'Armor · Ember Plating',
  '生命 +1 · 受伤无敌 +0.3s · 受击反弹 1': 'HP +1 · Post-hit invulnerability +0.3s · Thorns 1',
  '以战养战': 'Scavenger',
  '每 5 次击杀回复 1 生命（等级越高越易）': 'Heal 1 per 5 kills (cheaper at higher levels)',
  '相位校准': 'Phase Tune',
  '受伤无敌 +0.8s · 暴击 +10%': 'Post-hit invulnerability +0.8s · Crit +10%',
  '车体·棱镜': 'Hull · Prism',
  '生命 +1 · 移速 -4% · 折光：受伤后无敌时间 +0.5s': 'HP +1 · Speed -4% · Refract: post-hit invulnerability +0.5s',
  '掠影': 'Shade',
  '棱镜': 'Prism',
  '余烬镀层': 'Ember Plating',
  '双联炮座': 'Twin Mount',
  '生命-1 移速+18% · 滑步：冲刺冷却-25%': 'HP -1 · Speed +18% · Slipstep: dash cooldown -25%',
  '生命+1 移速-4% · 折光：受伤后无敌时间 +0.5s': 'HP +1 · Speed -4% · Refract: post-hit invulnerability +0.5s',
  '生命+1 · 受伤无敌+0.3s · 受击反弹 1': 'HP +1 · Post-hit invulnerability +0.3s · Thorns 1',
  '弹丸+1 · 射速-10%': 'Projectiles +1 · Fire rate -10%',
  '受伤无敌+0.8s · 暴击+10%': 'Post-hit invulnerability +0.8s · Crit +10%'
};
(function(){ for(const k in EN_V47){ if(Object.prototype.hasOwnProperty.call(EN_V47, k) && !Object.prototype.hasOwnProperty.call(EN, k)) EN[k] = EN_V47[k]; } })();
let V47_MEM_ONLY = false;            // ?heat=N / ?unlock=asc|meta|all：仅本次加载的内存覆盖，不写盘
let v47PanelTab = 'ach';             // 成就面板内的 tab：'ach' | 'armory'

/* ---------- Heat 数据：词缀表（表 A-1，每层只写本层「新增」修正）+ 累计表（表 A-2，0..10） ---------- */
const V47_HEATMAX = 10;
const V47_HEAT_KEY = 'tincan.asc';
const V47_HEAT_DEFS = [
  { n:'余烬', en:'Ember',      d:'敌弹速度 +6% · 敌人开火间隔 -4%', mods:{ bullet:1.06, rateMul:0.96 } },
  { n:'灼热', en:'Sear',       d:'敌人移速 +5% · 每波敌人 +5% · 敌人数量上限每 2 点 Heat +1', mods:{ spd:1.05, cnt:1.05 } },
  { n:'淬火', en:'Quench',     d:'精英保底：每 6 个敌人必有 1 个带词缀（轮换，不耗随机数）· 词缀提前 1 波 · 词缀概率 +10%', mods:{ forcedEvery:6, affixStart:-1, affixMul:1.10 } },
  { n:'过载', en:'Overload',   d:'敌人生命 +8% · 敌方子弹伤害升级提前 4 波', mods:{ hp:1.08, dmgWShift:-4 } },
  { n:'断供', en:'Shortfall',  d:'清波选卡 5→4 张 · BOSS 奖励 3→2 次', mods:{ cards:4, bossPicks:2 } },
  { n:'锁喉', en:'Chokehold',  d:'敌人开火间隔再 -5% · 狙击/BOSS 蓄力预警 -10% · 词缀概率 +20%（上限 36%）', mods:{ rateMul:0.95, sniperCharge:0.90, bossCharge:0.90, affixMul:1.20, affixCap:0.36 } },
  { n:'焦土', en:'Scorched',   d:'取消每 3 波清波回血 · 开局复活次数 -1', mods:{ regen:false, livesPenalty:1 } },
  { n:'白热', en:'White Heat', d:'BOSS 核心过载阈值 +8% · BOSS 生命 +10%', mods:{ phase2Add:0.08, bossHp:1.10 } },
  { n:'处刑', en:'Execution',  d:'精英保底加密为每 4 个敌人必有 1 个 · BOSS 波额外出现 1 辆带护盾的重装', mods:{ forcedEvery:4, bossEscort:1 } },
  { n:'熔毁', en:'Meltdown',   d:'敌弹速度再 +8% · 敌人数再 +8% · 敌移速再 +4% · 词缀上限 42% · 要塞波随从系数 0.60→0.80', mods:{ bullet:1.08, cnt:1.08, spd:1.04, affixCap:0.42, fortressCnt:0.80 } }
];
const V47_HEAT_SUM = (function(){            // 启动时折叠好 0..10 的累计表：运行期只读、零分配
  const out = [ { cnt:1, spd:1, rateMul:1, hp:1, bullet:1, affixStart:0, affixMul:1, affixCap:0.32,
                  forcedEvery:0, sniperCharge:1, bossCharge:1, phase2Add:0, dmgWShift:0, cards:5, bossPicks:3,
                  regen:true, livesPenalty:0, bossHp:1, bossEscort:0, fortressCnt:0.60, maxNAdd:0 } ];
  for(let h=1; h<=V47_HEATMAX; h++){
    const p = out[h-1], m = V47_HEAT_DEFS[h-1].mods, o = Object.assign({}, p);
    o.cnt *= (m.cnt || 1); o.spd *= (m.spd || 1); o.rateMul *= (m.rateMul || 1); o.hp *= (m.hp || 1); o.bullet *= (m.bullet || 1);
    o.affixMul *= (m.affixMul || 1); o.sniperCharge *= (m.sniperCharge || 1); o.bossCharge *= (m.bossCharge || 1); o.bossHp *= (m.bossHp || 1);
    if(m.affixStart) o.affixStart += m.affixStart;
    if(m.affixCap) o.affixCap = m.affixCap;
    if(m.forcedEvery) o.forcedEvery = m.forcedEvery;          // H9 覆盖 H3 的 6 → 4
    if(m.phase2Add) o.phase2Add += m.phase2Add;
    if(m.dmgWShift) o.dmgWShift += m.dmgWShift;
    if(m.cards) o.cards = m.cards;
    if(m.bossPicks) o.bossPicks = m.bossPicks;
    if(m.regen === false) o.regen = false;
    if(m.livesPenalty) o.livesPenalty += m.livesPenalty;
    if(m.bossEscort) o.bossEscort = m.bossEscort;
    if(m.fortressCnt) o.fortressCnt = m.fortressCnt;
    o.maxNAdd = Math.floor(h/2);                               // 通用规则：每 2 点 Heat 敌人数量上限 +1
    out.push(o);
  }
  return out;
})();
function heatOn(){ return (typeof S !== 'undefined' && S && !S.isDaily) ? clamp(S.heat|0, 0, V47_HEATMAX) : 0; }
function heatMods(h){ return V47_HEAT_SUM[(h === undefined) ? heatOn() : clamp(h|0, 0, V47_HEATMAX)]; }
function v47CardCount(){ if(S.kind==='bossrush') return 3; if(v48Mod('tight_draft')) return 3; return heatMods().cards; }   // H5：清波选卡 5→4（Heat 0 / 每日恒 5）；v48：连战 3 / 紧缩草案 3

/* ---------- 确定性规则：精英保底 + BOSS 护卫（只写 spawnQ 条目，不掷骰） ---------- */
const V47_AFFIX_CYCLE = ['swift','shield','burst','split'];
function v47AnnotateSpawnQ(list, baseN){
  const m = heatMods(), fe = m.forcedEvery;
  if(!fe && !(m.bossEscort > 0)) return;                    // Heat 0：直接返回（零随机、零改动）
  if(fe){
    for(let i = 0; i < baseN; i++){
      const q = list[i];
      if(!q || q.type === 'boss' || q.affix) continue;      // 不覆盖别人已写的 affix
      if(i >= fe && i % fe === 0) q.affix = V47_AFFIX_CYCLE[((i / fe) - 1) % 4];
    }
  }
  if(m.bossEscort > 0 && S.wave % BOSS_EVERY === 0){
    for(let k = 0; k < m.bossEscort; k++) list.push({ type:'heavy', t: 3.2 + k, side: null, far: false, affix:'shield' });
  }
}

/* ---------- tincan.asc：Heat 进度 {v, unlocked, sel, best:{h:score}, cleared:{h:1}, flags:{}, seenUnlock} ---------- */
function v47AscDefaults(){ return { v:1, unlocked:0, sel:0, best:{}, cleared:{}, flags:{}, seenUnlock:0 }; }
function v47AscLoad(){
  const o = v47AscDefaults();
  let raw = '';
  try{ raw = load(V47_HEAT_KEY) || ''; }catch(e){ raw = ''; }
  if(!raw) return o;
  let d = null;
  try{ d = JSON.parse(raw); }catch(e){ d = null; }
  if(!d || typeof d !== 'object' || Array.isArray(d)) return o;
  o.unlocked = d.unlocked ? 1 : 0;
  o.sel = clamp(parseInt(d.sel, 10) || 0, 0, V47_HEATMAX);
  if(!o.unlocked) o.sel = 0;
  if(d.best && typeof d.best === 'object' && !Array.isArray(d.best)){
    for(let h=1; h<=V47_HEATMAX; h++){ const n = parseInt(d.best[h], 10); if(isFinite(n) && n > 0) o.best[h] = n; }
  }
  if(d.cleared && typeof d.cleared === 'object' && !Array.isArray(d.cleared)){
    for(let h=1; h<=V47_HEATMAX; h++){ if(d.cleared[h]) o.cleared[h] = 1; }
  }
  if(d.flags && typeof d.flags === 'object' && !Array.isArray(d.flags)){
    for(const k in d.flags){ if(Object.prototype.hasOwnProperty.call(d.flags, k) && d.flags[k]) o.flags[k] = 1; }
  }
  o.seenUnlock = d.seenUnlock ? 1 : 0;
  return o;
}
let ASC = v47AscLoad();
function v47AscSave(){ if(V47_MEM_ONLY) return; try{ store(V47_HEAT_KEY, JSON.stringify(ASC)); }catch(e){} }
function v47AscUnlock(){
  if(ASC.unlocked) return false;
  ASC.unlocked = 1;
  v47AscSave();
  v46Toast(tr(V47_TXT.ascUnlocked));
  return true;
}
/* 回溯发放：旧战绩 tincan.history 里存在非每日且 wave>=31（证明第 30 波 BOSS 已清）→ 直接解锁 */
(function(){
  if(ASC.unlocked) return;
  let hit = false;
  try{
    const hist = v46HistLoad();
    for(const e of hist){ if(e && e.mode !== 'daily' && (e.wave|0) >= 31){ hit = true; break; } }
  }catch(e){}
  if(hit){ ASC.unlocked = 1; ASC.sel = 0; v47AscSave(); v46Toast(tr(V47_TXT.ascUnlocked)); }
})();

/* ---------- tincan.meta：钢铁徽章 {v, badges, earned, granted:{key:ts}, owned:{id:1}} ---------- */
const V47_META_KEY = 'tincan.meta';
const V47_ACH_BADGES = { first_clear:5, no_revive_wave5:10, wave_10:10, boss_first:10, kills_100:10, score_5000:10, cards_5:10, daily_done:5, wave_20:15, asc_first:15, asc_melt:40 };
/* 军械库货架（11 件，合计 295）：按价格升序展示，同价 MVP 在前；v47.1 二期 6 件只追加（MVP 5 件的 id/价格/条件不变）
   条件：forgeheart=已拥有车体·炉心；asc=已解锁进阶难度；h3_boss10=以 Heat≥3 击败第 10 波 BOSS（ASC.flags.h3_boss10） */
const V47_SHOP = [
  { id:'pal_rustgold',    kind:'pal',    price:10, cond:'',            name:V47_TXT.items.pal_rustgold.name,    desc:V47_TXT.items.pal_rustgold.desc },
  { id:'pal_aurora',      kind:'pal',    price:10, cond:'',            name:V47_TXT.items.pal_aurora.name,      desc:V47_TXT.items.pal_aurora.desc },
  { id:'card_glass',      kind:'card',   price:20, cond:'',            name:V47_TXT.items.card_glass.name,      desc:V47_TXT.items.card_glass.desc },
  { id:'hull_forgeheart', kind:'hull',   price:25, cond:'',            name:V47_TXT.items.hull_forgeheart.name, desc:V47_TXT.items.hull_forgeheart.desc },
  { id:'card_phase',      kind:'card',   price:25, cond:'',            name:V47_TXT.items.card_phase.name,      desc:V47_TXT.items.card_phase.desc },
  { id:'armor_ember',     kind:'armor',  price:30, cond:'',            name:V47_TXT.items.armor_ember.name,     desc:V47_TXT.items.armor_ember.desc },
  { id:'card_rail',       kind:'card',   price:30, cond:'',            name:V47_TXT.items.card_rail.name,       desc:V47_TXT.items.card_rail.desc },
  { id:'card_scav',       kind:'card',   price:30, cond:'',            name:V47_TXT.items.card_scav.name,       desc:V47_TXT.items.card_scav.desc },
  { id:'hull_shade',      kind:'hull',   price:35, cond:'forgeheart', name:V47_TXT.items.hull_shade.name,      desc:V47_TXT.items.hull_shade.desc },
  { id:'gadget_twin',     kind:'gadget', price:35, cond:'asc',         name:V47_TXT.items.gadget_twin.name,     desc:V47_TXT.items.gadget_twin.desc },
  { id:'hull_prism',      kind:'hull',   price:45, cond:'h3_boss10',  name:V47_TXT.items.hull_prism.name,      desc:V47_TXT.items.hull_prism.desc }
];
function v47MetaDefaults(){ return { v:1, badges:0, earned:0, granted:{}, owned:{} }; }
function v47MetaLoad(){
  const o = v47MetaDefaults();
  let raw = '';
  try{ raw = load(V47_META_KEY) || ''; }catch(e){ raw = ''; }
  if(!raw) return { meta:o, existed:false };
  let d = null;
  try{ d = JSON.parse(raw); }catch(e){ d = null; }
  if(!d || typeof d !== 'object' || Array.isArray(d)) return { meta:o, existed:false };
  const b = Number(d.badges), e = Number(d.earned);
  o.badges = (isFinite(b) && b > 0) ? Math.floor(b) : 0;
  o.earned = (isFinite(e) && e > 0) ? Math.floor(e) : 0;
  if(d.granted && typeof d.granted === 'object' && !Array.isArray(d.granted)){
    for(const k in d.granted){ if(Object.prototype.hasOwnProperty.call(d.granted, k)) o.granted[k] = d.granted[k]; }
  }
  if(d.owned && typeof d.owned === 'object' && !Array.isArray(d.owned)){
    for(const k in d.owned){ if(Object.prototype.hasOwnProperty.call(d.owned, k) && d.owned[k]) o.owned[k] = 1; }
  }
  return { meta:o, existed:true };
}
const V47_META_INIT = v47MetaLoad();
let META = V47_META_INIT.meta;
function v47MetaSave(){ if(V47_MEM_ONLY) return; try{ store(V47_META_KEY, JSON.stringify(META)); }catch(e){} }
function v47MetaGrant(key, n, toastTxt){
  if(!key || !(n > 0)) return false;
  if(Object.prototype.hasOwnProperty.call(META.granted, key)) return false;   // 幂等台账：每个来源只发一次
  META.granted[key] = Date.now();
  META.badges = (META.badges|0) + n;
  META.earned = (META.earned|0) + n;
  v47MetaSave();
  if(toastTxt) v46Toast(String(tr(toastTxt)).replace('{n}', String(n)));
  return true;
}
/* 旧档迁移（仅 tincan.meta 不存在/非法时跑一次；静默入账不弹 toast；按 granted 台账幂等） */
function v47MetaMigrate(){
  let any = false;
  try{
    const ach = v46AchLoad();
    for(const id in V47_ACH_BADGES){
      if(ach && ach.unlocked && ach.unlocked[id] && v47MetaGrant('ach:' + id, V47_ACH_BADGES[id])) any = true;
    }
  }catch(e){}
  try{
    const hist = v46HistLoad();
    let b20 = false, b30 = false, w30 = false, w50 = false;
    for(const e of hist){
      if(!e) continue;
      const w = e.wave|0, daily = (e.mode === 'daily');
      if(!daily && w >= 21) b20 = true;
      if(!daily && w >= 31) b30 = true;
      if(w >= 30) w30 = true;
      if(w >= 50) w50 = true;
    }
    if(b20 && v47MetaGrant('boss:20', 15)) any = true;
    if(b30 && v47MetaGrant('boss:30', 20)) any = true;
    if(w30 && v47MetaGrant('wave:30', 10)) any = true;
    if(w50 && v47MetaGrant('wave:50', 25)) any = true;
  }catch(e){}
  return any;
}
if(!V47_META_INIT.existed) v47MetaMigrate();

/* ---------- 徽章发放钩子（成就 / BOSS / 每日首局 / 到达波次） ---------- */
function v47MetaOnAch(id){
  const n = V47_ACH_BADGES[id];
  if(!n) return false;
  return v47MetaGrant('ach:' + id, n, null);   // 静默入账：成就解锁自身已有 toast，不再叠一条徽章提示（避免把旧成就 toast 挤出 4 条栈）
}
function v47MetaOnBoss(wave, heat){
  if(typeof S !== 'undefined' && S && (S.kind==='weekly' || S.kind==='bossrush')) return;   // v48：周常/连战不发 boss:20/30、heat5:*
  wave = wave|0; heat = heat|0;
  if(wave >= 20) v47MetaGrant('boss:20', 15, V47_TXT.badgePlus);
  if(wave >= 30) v47MetaGrant('boss:30', 20, V47_TXT.badgePlus);
  if(heat >= 5 && wave >= 20) v47MetaGrant('heat5:boss20', 25, V47_TXT.badgePlus);
}
function v47MetaOnDaily(date){
  if(!date) return false;
  return v47MetaGrant('daily:' + date, 5, V47_TXT.dailyBadge);   // 每日首局结算 +5（按日期幂等）
}
function v47MetaOnRunOver(){
  const w = (typeof S !== 'undefined' && S) ? (S.wave|0) : 0;
  if(w >= 30) v47MetaGrant('wave:30', 10, V47_TXT.badgePlus);
  if(w >= 50) v47MetaGrant('wave:50', 25, V47_TXT.badgePlus);
}
/* 真实 BOSS 击杀入口（killEnemy 的 boss 分支调用；waveOpt 缺省用 S.wave，供 QA 直接注入） */
function v47OnBossKilled(e, waveOpt){
  const wave = (waveOpt === undefined) ? ((typeof S !== 'undefined' && S) ? (S.wave|0) : 0) : (waveOpt|0);
  const heat = heatOn();
  if(S.kind==='bossrush') S.brDown = 1;                                              // v48 连战：BOSS 已击破（随从清完才进奖励）
  if(S.kind==='weekly' && wave >= 10){ S._v48Cleared = 1; v47MetaGrant('weekly:' + v48mIsoWeek(v46DateStr()), 10, V48M_TXT.weeklyBadge); }   // v48 周常：首通第 10 波 BOSS +10（每周幂等）
  if(heat >= 1){
    v46AchUnlock('asc_first');                                   // 以 Heat>=1 击败任意要塞 BOSS
    if(heat >= 10 && wave >= 20) v46AchUnlock('asc_melt');      // 以 Heat 10 击败第 20 波要塞 BOSS
    if(wave >= 30 && !ASC.cleared[heat]){ ASC.cleared[heat] = 1; v47AscSave(); }   // 第 30 波 BOSS 印记
  }
  if(heat >= 3 && wave >= 10 && !ASC.flags.h3_boss10){ ASC.flags.h3_boss10 = 1; v47AscSave(); }
  if(S.kind==='normal' && !S.isDaily && wave >= 30) v47AscUnlock();   // v48：Heat 解锁仅标准局（每日/周常/连战/无尽不解锁）
  v47MetaOnBoss(wave, heat);
}

/* ---------- 解锁物门控（只追加尾部；旧索引恒 owned；未知 id 保留但不生效） ---------- */
/* 只追加尾部：hull[8..10] / gadget[11] / armor[8] / UPGS 末尾 glass,rail,scav,phase —— 旧索引 0..N-1 永不在表内（恒 owned） */
const V47_PART_ITEM = { 'hull:8': 'hull_forgeheart', 'hull:9': 'hull_shade', 'hull:10': 'hull_prism', 'gadget:11': 'gadget_twin', 'armor:8': 'armor_ember' };
const V47_PAL_ITEM  = { 10: 'pal_rustgold', 11: 'pal_aurora' };
const V47_CARD_ITEM = { glass: 'card_glass', rail: 'card_rail', scav: 'card_scav', phase: 'card_phase' };
function v47PartOwned(key, i){ const it = V47_PART_ITEM[key + ':' + i]; return it ? !!META.owned[it] : true; }
function v47PalOwned(i){ const it = V47_PAL_ITEM[i|0]; return it ? !!META.owned[it] : true; }
function v47CardAllowed(id){ const it = V47_CARD_ITEM[id]; return it ? !!META.owned[it] : true; }
function v47ItemCond(it){
  if(!it || !it.cond) return '';
  if(it.cond === 'forgeheart') return META.owned.hull_forgeheart ? '' : V47_TXT.condForgeheart;
  if(it.cond === 'asc') return ASC.unlocked ? '' : V47_TXT.condAsc;
  if(it.cond === 'h3_boss10') return (ASC.unlocked && ASC.flags && ASC.flags.h3_boss10) ? '' : V47_TXT.condH3Boss10;
  return '';
}
function v47ItemState(it){
  const owned = !!META.owned[it.id];
  const cond = owned ? '' : v47ItemCond(it);
  const affordable = (META.badges|0) >= it.price;
  return { owned: owned, cond: cond, affordable: affordable, canBuy: !owned && !cond && affordable };
}
function v47FindItem(id){ for(const it of V47_SHOP) if(it.id === id) return it; return null; }
let v47ArmoryMsg = '', v47ArmoryMsgUntil = 0;
function v47ArmorySay(s){ v47ArmoryMsg = String(s || ''); v47ArmoryMsgUntil = Date.now() + 3000; }
function v47MetaBuy(id){
  const it = v47FindItem(id);
  if(!it) return false;
  if(META.owned[it.id]) return false;                            // 已拥有：no-op，不扣款
  const cond = v47ItemCond(it);
  if(cond){ const m = tr(cond); v46Toast(m); v47ArmorySay(m); return false; }
  if((META.badges|0) < it.price){ const m = tr(V47_TXT.noBadges); v46Toast(m); v47ArmorySay(m); return false; }
  META.badges = (META.badges|0) - it.price;
  META.owned[it.id] = 1;
  v47MetaSave();                                                 // 每次购买写盘 1 次
  const ok = tr(V47_TXT.unlockedPrefix) + tr(it.name);
  v46Toast(ok);
  v47ArmorySay(ok);
  return true;
}
/* 一次性清洗：OPT.load / OPT.col 指向未拥有的新内容（只可能是删档后残留）→ 重置 0；旧索引 0..N-1 原样保留 */
(function(){
  let changed = false;
  try{
    for(const k of SLOT_KEYS){
      const li = OPT.load[k] | 0;
      if(li < 0 || li >= PARTS[k].length || !v47PartOwned(k, li)){ OPT.load[k] = 0; changed = true; }
    }
    for(const k of ['hull','turret','track','gadget']){
      const ci = OPT.col[k] | 0;
      if(ci < 0 || ci >= PAL.length || !v47PalOwned(ci)){ OPT.col[k] = 0; changed = true; }
    }
  }catch(e){}
  if(changed) saveOpt();
})();

/* ---------- 标题界面：HEAT 选择器（与「选择起点」同一行靠右；窄屏回退标题右上角；不新增按钮行） ---------- */
function v47HeatChipLayout(){
  const S3 = stepperLayout();
  const h = 34;
  const right0 = S3.up2.x + S3.up2.w;
  const avail = W - 16 - right0 - 12;
  let w = Math.min(214, Math.max(128, Math.round(W*0.20)));
  if(w > avail){                                              // 窄屏（W<~640）：回退到标题右上角
    w = Math.min(150, W - 32);
    return { x: W - 16 - w, y: 10, w: w, h: 30, compact: true };
  }
  let y = S3.down2.y;                                         // stepperLayout 返回各矩形（同一 y 行）
  const cb = camBtns();                                       // 小高度时上移，避免压到镜头档位行
  const camY = cb.length ? cb[0].y : H;
  if(y + h + 2 > camY) y = Math.max(4, camY - h - 4);
  return { x: W - 16 - w, y: y, w: w, h: h, compact: false };
}
function v47DrawHeatChip(){
  const r = v47HeatChipLayout();
  const T = ART.tok;
  const unlocked = !!ASC.unlocked;
  const sel = unlocked ? clamp(ASC.sel|0, 0, V47_HEATMAX) : 0;
  const aw = 30, vx = r.x + aw, vw = r.w - 2*aw, vh = r.h;
  const hot = unlocked && sel > 0;
  // 值框
  uiPanel(vx, r.y, vw, vh, { fill: hot ? 'rgba(240,169,80,0.14)' : 'rgba(20,24,28,0.88)', main: hot, accent: T.primary,
    border: hot ? T.primary : (unlocked ? T.border : 'rgba(58,74,82,0.7)'), stripe: hot ? undefined : 0 });
  if(hot) uiPrimaryLines(vx, r.y, vw, vh, false);
  const label = unlocked ? ('HEAT ' + sel) : tr(V46_TXT.locked);
  cnFit(label, vx + vw/2, r.y + vh/2 + 6, Math.min(17, Math.round(vh*0.42)),
    unlocked ? (hot ? (T.primaryHi || '#FFDFA8') : 'rgba(206,212,220,0.92)') : 'rgba(132,140,152,0.62)', 'center', vw - 8, 'bold');
  // 两侧箭头
  const drawArrow = function(x, ch, enabled){
    const hv = enabled && !touchMode && inRect(mouse, { x:x, y:r.y, w:aw, h:vh });
    uiPanel(x, r.y, aw, vh, { fill: hv ? 'rgba(42,52,60,0.95)' : 'rgba(20,24,28,0.88)', stripe: 0,
      border: hv ? T.primaryHi : (enabled ? T.border : 'rgba(58,74,82,0.55)') });
    txt(ch, x + aw/2, r.y + vh/2 + 6, 18, enabled ? (hv ? T.primaryHi : T.text) : 'rgba(110,118,130,0.42)', 'center');
  };
  drawArrow(r.x, '‹', unlocked && sel > 0);
  drawArrow(r.x + r.w - aw, '›', unlocked && sel < V47_HEATMAX);
  // 首次解锁提示（有安全空位时才画：不压镜头行；小高度时省略，chip 本身已高亮可用）
  if(unlocked && !ASC.seenUnlock){
    const cb = camBtns();
    const camY = cb.length ? cb[0].y : H;
    const hy = r.y + r.h + 11;
    if(hy <= camY - 2) cnFit(tr(V47_TXT.ascHint), W - 16, hy, 11, 'rgba(255,200,150,0.82)', 'right', W - 32, '');
  }
}
function v47ClickHeatChip(p){
  const r = v47HeatChipLayout();
  if(!inRect(p, r)) return false;
  if(!ASC.unlocked){
    v46Toast(tr(V47_TXT.lockedHeat));                           // 解锁条件提示（标题界面已绘制 toast）
    return true;
  }
  const aw = 30;
  let sel = clamp(ASC.sel|0, 0, V47_HEATMAX);
  if(p.x < r.x + aw) sel = clamp(sel - 1, 0, V47_HEATMAX);
  else if(p.x > r.x + r.w - aw) sel = clamp(sel + 1, 0, V47_HEATMAX);
  else return true;                                             // 点值框：吞掉，不改值
  if(sel !== (ASC.sel|0)){
    ASC.sel = sel;
    if(sel > 0) ASC.seenUnlock = 1;                             // 第一次调 Heat 后不再显示解锁提示
    v47AscSave();
    SFX.ui();
  }
  return true;
}
/* HUD 徽标：左面板右上角 H{n}（仅本局 Heat>0；每日/Heat 0 不绘制） */
function v47DrawHeatBadge(){
  const h = (typeof S !== 'undefined' && S) ? (S.heat|0) : 0;
  if(h <= 0) return;
  const uiS = OPT.ui || 1;
  txt('H' + h, 8 + Math.round(160*uiS) - 8, 29, 16, '#ff9a6a', 'right');
}

/* ---------- 成就面板 tab：成就 / 军械库 ---------- */
function v47PanelTabRects(L){
  const w = Math.min(96, (L.pw - 52 - 16) / 3), h = 24, y = L.py + 42;
  return [
    { key:'ach',    label: V46_TXT.ach,    x: L.px + 20, y: y, w: w, h: h },
    { key:'armory', label: V47_TXT.armory, x: L.px + 20 + w + 8, y: y, w: w, h: h },
    { key:'daily',  label: V48D_TXT.dailyTab, x: L.px + 20 + (w + 8) * 2, y: y, w: w, h: h }   // v48：每日（第三 tab）
  ];
}
function v47DrawPanelTabs(L, active){
  const T = ART.tok;
  for(const t of v47PanelTabRects(L)){
    const on = (t.key === active);
    const hv = !touchMode && inRect(mouse, t);
    uiPanel(t.x, t.y, t.w, t.h, { fill: on ? 'rgba(240,169,80,0.14)' : (hv ? 'rgba(42,52,60,0.95)' : 'rgba(20,24,28,0.90)'),
      main: on, accent: T.primary, border: on ? T.primary : (hv ? T.primaryHi : T.border), stripe: on ? undefined : 0 });
    cnFit(t.label, t.x + t.w/2, t.y + t.h/2 + 5, 13,
      on ? (T.primaryHi || '#FFDFA8') : (hv ? T.text : 'rgba(200,206,214,0.82)'), 'center', t.w - 10, on ? 'bold' : '');
  }
}
function v47ArmoryLayout(){
  const L = v46PanelLayout();
  const x0 = L.px + 20, y0 = L.py + 74, lw = L.pw - 40, lh = L.ph - 74 - 14;
  // v47.1：11 件。逻辑宽 630（640×360 视口）若守 W>=700 会退成 1 列 11 行（rowH≈28 三行字挤在一起）→
  //        改为按可用宽度选双列（lw>=420 中文 / lw>=500 英文：EN 描述更长，560×360 视口下保持单列）
  const cols = (lw >= (LANG === 'en' ? 500 : 420)) ? 2 : 1;
  const rows = Math.ceil(V47_SHOP.length / cols);
  const rowH = lh / rows;
  const colW = (lw - (cols - 1) * 12) / cols;
  const cells = [];
  for(let i=0;i<V47_SHOP.length;i++){
    const col = Math.floor(i / rows), row = i % rows;
    cells.push({ it: V47_SHOP[i], x: x0 + col * (colW + 12), y: y0 + row * rowH, w: colW, h: rowH });
  }
  return { x0:x0, y0:y0, lw:lw, lh:lh, cols:cols, rows:rows, rowH:rowH, colW:colW, cells:cells };
}
function v47DrawArmory(L){
  const T = ART.tok;
  const A = v47ArmoryLayout();
  for(const c of A.cells){
    const it = c.it, st = v47ItemState(it);
    const x = c.x, y = c.y, colW = c.w, rowH = c.h;
    if(x + colW > L.px + L.pw - 6 || y + rowH > L.py + L.ph - 2) v46PanelOverflow = true;
    ctx.fillStyle = st.owned ? 'rgba(255,214,158,0.075)' : 'rgba(14,18,24,0.55)';
    ctx.fillRect(x, y + 2, colW, rowH - 4);
    ctx.fillStyle = st.owned ? (T.accent || '#74CFC6') : (st.canBuy ? (T.primary || '#F0A950') : 'rgba(88,98,108,0.55)');
    ctx.fillRect(x, y + 2, 3, rowH - 4);
    const nameFs = clamp(Math.round(rowH * 0.30), 11, 17);
    const priceFs = clamp(Math.round(rowH * 0.26), 10, 15);
    const descFs = clamp(Math.round(rowH * 0.21), 9, 13);
    const condFs = clamp(Math.round(rowH * 0.19), 9, 11);
    const left = x + 16, rightX = x + colW - 10;
    const narrow = colW < 260;                 // 540 逻辑宽（560×360 视口）等窄格：省掉「解锁」小标签，把宽度让给描述/条件
    // 第一行：名称（左）+ 右侧状态（已拥有 accent / ◆ 价格：可买 primaryHi，不足或条件未满足 灰）
    let stat = '', statCol = 'rgba(140,148,160,0.62)';
    if(st.owned){ stat = '✓ ' + tr(V47_TXT.owned); statCol = T.accent || '#74CFC6'; }
    else { stat = '◆ ' + it.price; statCol = st.canBuy ? (T.primaryHi || '#FFDFA8') : 'rgba(140,148,160,0.62)'; }
    const statW = Math.min(colW * 0.42, 150);
    cnFit(stat, rightX, y + rowH * 0.38, priceFs, statCol, 'right', statW, 'bold');
    cnFit(tr(it.name), left, y + rowH * 0.38, nameFs, st.owned ? (T.primaryHi || '#FFDFA8') : 'rgba(228,224,216,0.92)', 'left', colW - 26 - statW - 8, st.owned ? 'bold' : '');
    // 第二行：描述（左）+ 「解锁」标签（右，仅可买且非窄格）
    const tag = (!st.owned && st.canBuy && !narrow) ? tr(V47_TXT.unlock) : '';
    const tagW = tag ? descFs * 2 + 6 : 0;
    if(tag) cnFit(tag, rightX, y + rowH * 0.70, descFs, T.accent || '#74CFC6', 'right', tagW, 'bold');
    cnFit(tr(it.desc), left, y + rowH * 0.70, descFs, st.owned ? 'rgba(228,224,216,0.86)' : 'rgba(176,182,190,0.78)', 'left', colW - 28 - (tag ? tagW + 8 : 0), '');
    // 第三行：条件未满足 → 条件原文单独一行（灰，小字；不挤占描述行，避免与长描述互相压字）
    if(st.cond) cnFit(tr(st.cond), left, y + rowH * 0.92, condFs, 'rgba(150,158,168,0.80)', 'left', colW - 28, '');
  }
}
function v47DrawArmoryMsg(L){
  if(!v47ArmoryMsg) return;
  const now = Date.now();
  if(now >= v47ArmoryMsgUntil){ v47ArmoryMsg = ''; return; }
  const left = v47ArmoryMsgUntil - now;
  ctx.save();
  ctx.globalAlpha = clamp(left / 500, 0, 1);
  cnFit(v47ArmoryMsg, L.px + L.pw/2, L.py + L.ph - 5, 11, ART.tok.accent || '#74CFC6', 'center', L.pw - 60, 'bold');
  ctx.restore();
}
function v47ClickArmory(p){
  const A = v47ArmoryLayout();
  for(const c of A.cells){
    if(inRect(p, c)){ SFX.ui(); v47MetaBuy(c.it.id); return true; }
  }
  return false;
}
