/* ============================================================
   v49 进化/合成（c 线：60-v49-evolve.js）
   - V49_EVOS 8 条配方：两条源线 taken 达到阈值 → 融合触发一次
   - 触发点唯一：17-upgrade-cards.js clickCard() 选卡后调用 v49EvoCheck()
   - 触发后：效果写入 P/S（clampStats）→ 两条源线 taken 封存到 max → S.evos.push
     → 去 pins + savePins → toast「进化！{n}」→ ring（不写 flashA）
   - 普通 Heat 0 局未触发进化时对局行为与 v48.1.0 逐位一致
   - 文案：V49E_TXT 中文原文 + EN_V49E 整串查表（EN 值不含汉字）
   ============================================================ */

/* v49 进化配方（顺序即判定顺序；8 条，16 条源线互不重复） */
const V49_EVOS = [
  { id:'barrage',     n:'弹幕风暴', d:'束流 Lv4 + 穿甲弹 Lv3：弹丸 +2 · 穿透 +2 · 散射再减半 · 弹速 +15%',
    a:'spread',  la:4, b:'pierce',   lb:3,
    f(){ P.shots+=2; P.spread*=0.5; P.pierce+=2; P.bspd*=1.15; } },
  { id:'phasewall',   n:'相位壁垒', d:'相位护盾 Lv3 + 相位校准 Lv2：无敌 +1.2s · 暴击 +10% · 每波回复 +1',
    a:'shield',  la:3, b:'phase',    lb:2,
    f(){ P.shield+=1.2; P.crit+=0.10; P.regen+=1; } },
  { id:'fortress',    n:'钢铁堡垒', d:'附加装甲 Lv4 + 战地维修 Lv3：生命上限 +3 并回满 · 每波回复 +1 · 无敌 +0.6s',
    a:'hp',      la:4, b:'regen',    lb:3,
    f(){ P.maxhp+=3; P.hp=P.maxhp; P.regen+=1; P.shield+=0.6; } },
  { id:'railgun',     n:'磁轨炮',   d:'长管炮 Lv5 + 磁轨加速 Lv2：弹速 ×1.25 · 穿透 +2 · 伤害 +2',
    a:'bspd',    la:5, b:'rail',     lb:2,
    f(){ P.bspd*=1.25; P.pierce+=2; P.dmg+=2; } },
  { id:'ricostorm',   n:'弹射风暴', d:'跳弹 Lv4 + 弹射强化 Lv2：反弹 +3 · 弹射强化生效 · 弹丸 +1',
    a:'bounce',  la:4, b:'ricochet', lb:2,
    f(){ P.bounces+=3; P.ricochet=1; P.shots+=1; } },
  { id:'apex',        n:'掠食者',   d:'掠夺 Lv3 + 以战养战 Lv2：每 2 次击杀回复 1 点生命 · 冲击波 +1 · 备用坦克 +1',
    a:'vamp',    la:3, b:'scav',     lb:2,
    f(){ P.vamp=2; P.splash+=1; S.lives+=1; } },
  { id:'scattercore', n:'霰射核心', d:'双联装 Lv5 + 枪口爆破 Lv3：弹丸 +2 · 枪口爆破 +1 · 射击间隔 ×0.90 · 散射 ×0.75',
    a:'shot',    la:5, b:'muzzle',   lb:3,
    f(){ P.shots+=2; P.muzzle+=1; P.rate*=0.90; P.spread*=0.75; } },
  { id:'cryocore',    n:'冰霜核心', d:'减速弹 Lv1 + 冲击波 Lv3：冲击波 +2 · 伤害 +1 · 暴击 +10% · 减速弹生效',
    a:'freeze',  la:1, b:'splash',   lb:3,
    f(){ P.splash+=2; P.dmg+=1; P.crit+=0.10; P.freeze=1; } }
];

/* v49 进化文案（中文原文 → 英文整串；并入共享 EN） */
const V49E_TXT = {
  evoToast: '进化！{n}',
  evolved: '已进化'
};

/* EN 整串查表（key 与 V49_EVOS / V49E_TXT 原文逐字一致；值不含汉字） */
const EN_V49E = {
  '进化！{n}': 'Evolution! {n}',
  '已进化': 'Evolved',
  '弹幕风暴': 'Barrage Storm',
  '相位壁垒': 'Phase Bulwark',
  '钢铁堡垒': 'Iron Citadel',
  '磁轨炮': 'Railgun',
  '弹射风暴': 'Ricochet Storm',
  '掠食者': 'Apex Predator',
  '霰射核心': 'Scatter Core',
  '冰霜核心': 'Cryo Core',
  '束流 Lv4 + 穿甲弹 Lv3：弹丸 +2 · 穿透 +2 · 散射再减半 · 弹速 +15%':
    'Streamline Lv4 + AP Rounds Lv3: +2 Projectiles · +2 Pierce · Spread halved again · +15% Bullet Speed',
  '相位护盾 Lv3 + 相位校准 Lv2：无敌 +1.2s · 暴击 +10% · 每波回复 +1':
    'Phase Shield Lv3 + Phase Tune Lv2: +1.2s invulnerability · +10% Crit · Heal 1 each wave',
  '附加装甲 Lv4 + 战地维修 Lv3：生命上限 +3 并回满 · 每波回复 +1 · 无敌 +0.6s':
    'Extra Armor Lv4 + Field Repair Lv3: +3 Max HP and heal to full · Heal 1 each wave · +0.6s invulnerability',
  '长管炮 Lv5 + 磁轨加速 Lv2：弹速 ×1.25 · 穿透 +2 · 伤害 +2':
    'Long Barrel Lv5 + Rail Feed Lv2: Bullet Speed ×1.25 · +2 Pierce · +2 Damage',
  '跳弹 Lv4 + 弹射强化 Lv2：反弹 +3 · 弹射强化生效 · 弹丸 +1':
    'Ricochet Lv4 + Bounce Boost Lv2: +3 Bounces · Bounce Boost active · +1 Projectile',
  '掠夺 Lv3 + 以战养战 Lv2：每 2 次击杀回复 1 点生命 · 冲击波 +1 · 备用坦克 +1':
    'Scavenge Lv3 + Scavenger Lv2: Heal 1 HP every 2 kills · +1 Shockwave · +1 Spare Tank',
  '双联装 Lv5 + 枪口爆破 Lv3：弹丸 +2 · 枪口爆破 +1 · 射击间隔 ×0.90 · 散射 ×0.75':
    'Twin Link Lv5 + Muzzle Blast Lv3: +2 Projectiles · +1 Muzzle Blast · ×0.90 Fire Interval · ×0.75 Spread',
  '减速弹 Lv1 + 冲击波 Lv3：冲击波 +2 · 伤害 +1 · 暴击 +10% · 减速弹生效':
    'Slow Rounds Lv1 + Shockwave Lv3: +2 Shockwave · +1 Damage · +10% Crit · Slow Rounds active'
};
Object.assign(EN, EN_V49E);

/* 文案格式化：tr(中文原文) 后做 {k} 替换（缺键保留原占位） */
function v49eTxt(key, o){
  let s = tr(V49E_TXT[key] == null ? key : V49E_TXT[key]);
  if(o && typeof s === 'string'){
    s = s.replace(/\{(\w+)\}/g, function(m, k){
      return (o[k] === undefined || o[k] === null) ? m : String(o[k]);
    });
  }
  return s;
}

/* 进化名（已按当前语言查表；未知 id 原样返回） */
function v49EvoName(id){
  const e = V49_EVOS.find(function(x){ return x.id === id; });
  return tr(e ? e.n : id);
}

/* 选卡屏「已进化」列表行（仅在有进化时由 27-card-draft.js 调用） */
function v49EvoHeader(r0){
  cnFit(tr(V49E_TXT.evolved) + ' ✦ ' + (S.evos||[]).map(function(id){ return tr((V49_EVOS.find(function(e){ return e.id === id; })||{}).n || id); }).join(' · '),
    W/2, r0.y - 12, 13, (ART.tok.primaryHi || '#FFDFA8'), 'center', W - 80, 'bold');
}

/* 进化列表（只读；供 UI / QA） */
function v49EvoList(){
  return V49_EVOS.map(function(e){
    return { id:e.id, n:tr(e.n), d:tr(e.d), a:e.a, la:e.la, b:e.b, lb:e.lb };
  });
}

/* 进化判定：达成 → 应用 → 源线满级封存 → 记入 S.evos → 去 pin → toast → ring；返回本次新触发 id 数组（幂等） */
function v49EvoCheck(){
  const fired = [];
  if(!Array.isArray(S.evos)) S.evos = [];
  for(const e of V49_EVOS){
    if(S.evos.indexOf(e.id) >= 0) continue;                                 // 已触发：跳过（幂等）
    if((taken[e.a]||0) < e.la || (taken[e.b]||0) < e.lb) continue;         // 配方未达成
    e.f();                                                                  // ① 一次性效果
    clampStats();
    const ua = UPGS.find(function(u){ return u.id === e.a; });
    const ub = UPGS.find(function(u){ return u.id === e.b; });
    if(ua) taken[e.a] = ua.max;                                             // ② 两条源线满级封存 → pickCards 不再给出
    if(ub) taken[e.b] = ub.max;
    S.evos.push(e.id);                                                      // ③ 记入本局进化
    const pinN = S.pins.length;                                             // ④ 去锁定
    if(pinN){ S.pins = S.pins.filter(function(id){ return id !== e.a && id !== e.b; }); if(S.pins.length !== pinN) savePins(); }
    v46Toast(v49eTxt('evoToast', { n: tr(e.n) }));                          // ⑤ 提示
    ring(P.x, P.y, '#ffe9a8', 4, 52, 0.4);                                  // ⑥ 与 clickCard 同款光环（不写 flashA）
    fired.push(e.id);
  }
  return fired;
}

/* QA 钩子（固定导出名，CONTRACT §1.2） */
window.__v49Evo = Object.assign(window.__v49Evo || {}, {
  list: v49EvoList,
  check: v49EvoCheck,
  state: function(){
    return {
      evos: (S.evos||[]).slice(),
      taken: Object.assign({}, taken),
      stats: {
        shots:P.shots, spread:+P.spread.toFixed(5), pierce:P.pierce, bspd:+P.bspd.toFixed(2),
        dmg:P.dmg, crit:+P.crit.toFixed(3), bounces:P.bounces, ricochet:P.ricochet,
        shield:+P.shield.toFixed(3), regen:P.regen, maxhp:P.maxhp, hp:P.hp,
        vamp:P.vamp, splash:P.splash, muzzle:P.muzzle, freeze:P.freeze,
        rate:+P.rate.toFixed(5), lives:S.lives
      }
    };
  }
});
