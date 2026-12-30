/* ============================================================
   v47 线路「波间事件（events）」：补给箱 + 祭坛（简化版）+ 精英悬赏（P1）
   ------------------------------------------------------------
   · 排期/类型 = 纯哈希 (runSeed, wave)：只用 evtHash，不调 grnd()/rnd()/_grnd/Math.random
   · 状态：S.runSeed / S.evt / S.pickMode / S.buff / S.bounty / S.bonusPicks（reset 清零、随 tincan.run 白名单入档）
   · 单入口 evtOnEnterBetween()（clickCard 收尾、mode='between' 之前）＋ 单结算 evtResolve(choiceId)
   · 额外抽卡复用既有 cards 循环（S.runPicks=1 / S.runPickShown=0），候选卡用独立流生成（主 grnd 不前进）
   · 文案：V47E_TXT（中）＋ EN_V47E（中→英，并入共享 EN 供 tr() 使用）；不动 V46_TXT / V46_ACH
   · 钩子：window.__v47 增量赋值（不整体覆盖；其它线可继续挂字段）
   ============================================================ */
const EVT_FIRST = 7, EVT_EVERY = 5;              // 到期波：7,12,17,22,27,…（10 的倍数永远不触发）
const EVT_TYPES = ['shrine', 'cache', 'elite'];  // evtTypeFor 权重 30 / 40 / 30（elite 自 v47.1 起实装）

/* v47 事件文案（中文；对应设计附录 A.2 的 evt.* 键） */
const V47E_TXT = {
  cacheTitle: '补给箱',
  cacheDesc: '空投箱还热着，只够拿一样。',
  cacheHeal: '抢修 · 回复 2 点生命',
  cacheHealFull: '抢修 · 已满血，改为 +100 分',
  cacheBuff: '整备强化 · 下一波 移速+12% 射速+10% 无敌+0.4s',
  cacheScore: '拆解换分 · +200 分',
  leave: '离开',
  shrineTitle: '祭坛',
  shrineDesc: '祭坛索取代价，也兑现承诺。只能选一次。',
  shrineBlood: '血祭 · 生命上限 −1 → 额外一次升级抽卡',
  shrineBloodLow: '血祭 · 生命上限不足（最低 2）',
  shrineGold: '财祭 · 扣 {n} 分 → 额外一次升级抽卡',
  shrineGoldLow: '财祭 · 分数不足（需 150）',
  shrineCraft: '血祭 · 生命上限 −1 → 精工三选一',
  eliteTitle: '精英悬赏',
  eliteDesc: '押 150 分：下一波出现精英重装。击杀返还 150 + 200 分并多得 1 次抽卡；未击杀押金不退。',
  eliteTake: '接单 · 押 150 分',
  eliteTakeLow: '接单 · 分数不足（需 150）',
  eliteSkip: '不接',
  eliteOk: '悬赏达成',
  eliteFail: '悬赏失败',
  eliteActive: '悬赏进行中：击杀精英重装',
  title: '{name}',
  pending: '事件待处理'
};
/* v47 事件英文（key=中文原文 → tr() 按中文查 EN）；只并入共享 EN，不改既有条目语义 */
const EN_V47E = {
  '补给箱': 'Supply Cache',
  '空投箱还热着，只够拿一样。': 'One crate, one pick.',
  '抢修 · 回复 2 点生命': 'Repair · Restore 2 HP',
  '抢修 · 已满血，改为 +100 分': 'Repair · Full HP: +100 pts instead',
  '整备强化 · 下一波 移速+12% 射速+10% 无敌+0.4s': 'Overclock · Next wave: +12% speed, +10% fire rate, +0.4s i-frames',
  '拆解换分 · +200 分': 'Scrap · +200 pts',
  '离开': 'Leave',
  '祭坛': 'Shrine',
  '祭坛索取代价，也兑现承诺。只能选一次。': 'It takes a price. Choose once.',
  '血祭 · 生命上限 −1 → 额外一次升级抽卡': 'Blood · Max HP −1 → one extra upgrade pick',
  '血祭 · 生命上限不足（最低 2）': 'Blood · Not enough max HP (min 2)',
  '财祭 · 扣 {n} 分 → 额外一次升级抽卡': 'Gold · −{n} pts → one extra upgrade pick',
  '财祭 · 分数不足（需 150）': 'Gold · Not enough score (need 150)',
  '血祭 · 生命上限 −1 → 精工三选一': 'Blood · Max HP −1 → pick 1 of 3 refined cards',
  '精英悬赏': 'Elite Bounty',
  '押 150 分：下一波出现精英重装。击杀返还 150 + 200 分并多得 1 次抽卡；未击杀押金不退。': 'Stake 150: next wave spawns an elite heavy. Kill it for +150 back, +200 pts and +1 bonus pick. Miss and the stake is gone.',
  '接单 · 押 150 分': 'Take the job · stake 150 pts',
  '接单 · 分数不足（需 150）': 'Take the job · Not enough score (need 150)',
  '不接': 'Pass',
  '悬赏达成': 'BOUNTY CLAIMED',
  '悬赏失败': 'BOUNTY FAILED',
  '悬赏进行中：击杀精英重装': 'Bounty active: kill the elite heavy',
  '{name}': '{name}',
  '事件待处理': 'Event pending'
};
Object.assign(EN, EN_V47E);

/* ---------- v47 事件：确定性骨架（纯函数，无状态） ---------- */
function evtHash(seed, w, salt){                     // 32-bit 混合；不碰 grnd
  let h = (seed >>> 0) ^ Math.imul(w | 0, 0x9E3779B1) ^ ((salt | 0) >>> 0);
  h ^= h >>> 16; h = Math.imul(h, 0x85EBCA6B); h ^= h >>> 13; h = Math.imul(h, 0xC2B2AE35); h ^= h >>> 16;
  return h >>> 0;
}
function evtWave(w){ return w >= EVT_FIRST && ((w - EVT_FIRST) % EVT_EVERY === 0); }
function evtTypeFor(seed, w){                        // 设计 B.2.1：同 (seed,w) 恒定；相邻两次不重复
  if(!evtWave(w)) return null;
  const r = evtHash(seed, w, 1) % 100;
  let t = r < 30 ? 'shrine' : (r < 70 ? 'cache' : 'elite');
  if(evtWave(w - EVT_EVERY) && evtTypeFor(seed, w - EVT_EVERY) === t)   // 去重：连续两次不重复
    t = EVT_TYPES[(EVT_TYPES.indexOf(t) + 1) % 3];
  return t;
}
/* 实发类型：v47.1 起精英悬赏已实装，evtOfferType 不再降级 —— 直接返回 evtTypeFor 的真实类型；
   保留该函数名以兼容既有 QA 钩子 / 旧调用点。 */
function evtOfferType(seed, w){
  if(evtWave(w) && v48Mod('bounty_rush')) return 'elite';   // v48 悬赏潮：所有事件波必为精英悬赏
  return evtTypeFor(seed, w);
}
function evtMeta(type){
  if(type === 'cache') return { title: V47E_TXT.cacheTitle, desc: V47E_TXT.cacheDesc };
  if(type === 'shrine') return { title: V47E_TXT.shrineTitle, desc: V47E_TXT.shrineDesc };
  if(type === 'elite') return { title: V47E_TXT.eliteTitle, desc: V47E_TXT.eliteDesc };
  return null;
}
function evtSubtitleTag(type){
  const m = evtMeta(type);
  if(!m) return '';
  return LANG === 'en' ? ('  ·  ' + tr(m.title) + ' (' + tr(V47E_TXT.pending) + ')')
                       : ('  ·  ' + m.title + '（' + V47E_TXT.pending + '）');
}
function evtTxt(s, n){
  const out = tr(s);
  return (n === undefined) ? out : out.replace('{n}', String(n));
}
function evtOptSplit(s){                              // '主文案 · 副文案' → {label, sub}（中英同一分隔符 ' · '）
  s = String(s);
  const i = s.indexOf(' · ');
  if(i < 0) return { label:s, sub:'' };
  return { label:s.slice(0, i), sub:s.slice(i + 3) };
}
function evtGoldCost(score){ return clamp(Math.floor(score * 0.12), 150, 500); }
function evtOptions(evt){
  if(evt === undefined) evt = S.evt;
  const out = [];
  if(!evt || evt.state !== 'offer') return out;
  if(evt.type === 'cache'){
    const full = P.hp >= P.maxhp;
    const a = evtOptSplit(evtTxt(full ? V47E_TXT.cacheHealFull : V47E_TXT.cacheHeal));
    out.push({ action:'heal',  label:a.label, sub:a.sub, disabled:false, reason:'' });
    const b = evtOptSplit(evtTxt(V47E_TXT.cacheBuff));
    out.push({ action:'buff',  label:b.label, sub:b.sub, disabled:false, reason:'' });
    const c = evtOptSplit(evtTxt(V47E_TXT.cacheScore));
    out.push({ action:'score', label:c.label, sub:c.sub, disabled:false, reason:'' });
    out.push({ action:'leave', label:evtTxt(V47E_TXT.leave), sub:'', disabled:false, reason:'' });
  } else if(evt.type === 'shrine'){
    const lowHp = P.maxhp <= 2;
    const bl = evtOptSplit(evtTxt(lowHp ? V47E_TXT.shrineBloodLow : V47E_TXT.shrineBlood));
    out.push({ action:'blood', label:bl.label, sub:bl.sub, disabled:lowHp, reason:lowHp ? bl.sub : '' });
    const lowGold = S.score < 150;
    const gl = lowGold ? evtOptSplit(evtTxt(V47E_TXT.shrineGoldLow)) : evtOptSplit(evtTxt(V47E_TXT.shrineGold, evtGoldCost(S.score)));
    out.push({ action:'gold',  label:gl.label, sub:gl.sub, disabled:lowGold, reason:lowGold ? gl.sub : '' });
    out.push({ action:'leave', label:evtTxt(V47E_TXT.leave), sub:'', disabled:false, reason:'' });
  } else if(evt.type === 'elite'){
    const low = S.score < 150;
    const tk = low ? evtOptSplit(evtTxt(V47E_TXT.eliteTakeLow)) : evtOptSplit(evtTxt(V47E_TXT.eliteTake));
    out.push({ action:'take', label:tk.label, sub:tk.sub, disabled:low, reason:low ? tk.sub : '' });
    out.push({ action:'skip', label:evtTxt(V47E_TXT.eliteSkip), sub:'', disabled:false, reason:'' });
  }
  return out;
}

/* ---------- v47 事件：面板几何（between 坐标系；只画按钮，不新建网格/贴图/离屏画布） ---------- */
function evtPanelGeom(n){
  const w = Math.min(680, W - 56), x = (W - w) / 2;
  const py = Math.round(H * 0.235);
  const gap = 10, headH = 62, padB = 12;
  const maxBottom = Math.round(H * 0.775) - 8;        // 不压到底栏（设置/主界面 在 H*0.775）
  let bh = clamp(Math.round(H * 0.07), 42, 54);
  const avail = maxBottom - (py + headH) - padB;
  const need = n * bh + Math.max(0, n - 1) * gap;
  if(n && need > avail) bh = Math.max(26, Math.floor((avail - (n - 1) * gap) / n));   // 小屏：让位给可点性
  const ph = Math.max(headH + padB, Math.min(maxBottom - py, headH + n * bh + Math.max(0, n - 1) * gap + padB));
  return { x:x, y:py, w:w, h:ph, headH:headH, gap:gap, bh:bh, btnX:x + 16, btnW:w - 32, btnY0:py + headH };
}
function evtLayoutBtns(evt){
  const opts = evtOptions(evt);
  const G = evtPanelGeom(opts.length);
  const arr = [];
  for(let i = 0; i < opts.length; i++){
    const o = opts[i];
    arr.push({ id:'evt' + i, idx:i, action:o.action, x:G.btnX, y:G.btnY0 + i * (G.bh + G.gap), w:G.btnW, h:G.bh,
               label:o.label, sub:o.sub, disabled:!!o.disabled, reason:o.reason || '' });
  }
  return arr;
}
function evtDrawPanel(L){
  const E = L.evt, T = ART.tok, meta = evtMeta(E ? E.type : null);
  if(!meta) return;
  const G = evtPanelGeom(L.evtBtns.length);
  uiPanel(G.x, G.y, G.w, G.h, { fill:'rgba(14,18,22,0.94)', main:true, accent:T.primary || '#F0A950', border:T.primary || '#F0A950' });
  cnFit(tr(meta.title), G.x + 22, G.y + 29, 21, T.primaryHi || '#FFDFA8', 'left', G.w - 44, 'bold');
  cnFit(tr(meta.desc), G.x + 22, G.y + 51, 14, 'rgba(240,236,226,0.86)', 'left', G.w - 44);
  for(const b of L.evtBtns){
    const hover = !touchMode && !b.disabled && inRect(mouse, b);
    uiPanel(b.x, b.y, b.w, b.h, {
      fill: b.disabled ? 'rgba(16,19,23,0.72)' : (hover ? 'rgba(42,52,60,0.96)' : 'rgba(20,24,28,0.94)'),
      border: b.disabled ? 'rgba(86,94,102,0.7)' : (hover ? (T.primaryHi || '#FFDFA8') : (T.border || '#3A4A52')),
      stripe: b.disabled ? 0 : undefined
    });
    ctx.save();
    if(b.disabled) ctx.globalAlpha = 0.58;
    const colL = b.disabled ? 'rgba(206,204,200,0.85)' : (T.primaryHi || '#FFDFA8');
    const colS = b.disabled ? 'rgba(186,184,180,0.85)' : 'rgba(240,236,226,0.90)';
    if(b.h >= 36){
      const fsL = b.h >= 44 ? 16 : 14, fsS = b.h >= 44 ? 13 : 11;
      if(b.sub){
        cnFit(b.label, b.x + 16, b.y + Math.round(b.h * 0.42), fsL, colL, 'left', b.w - 32, 'bold');
        cnFit(b.sub,  b.x + 16, b.y + Math.round(b.h * 0.80), fsS, colS, 'left', b.w - 32);
      } else {
        cnFit(b.label, b.x + 16, b.y + Math.round(b.h * 0.60), fsL, colL, 'left', b.w - 32, 'bold');
      }
    } else {
      const one = b.sub ? (b.label + ' · ' + b.sub) : b.label;      // 极窄高度（小屏横屏）：单行合并，保证可点可读
      cnFit(one, b.x + b.w / 2, b.y + Math.round(b.h * 0.5 + 4), 12, colL, 'center', b.w - 16, 'bold');
    }
    ctx.restore();
  }
}

/* ---------- v47 事件：单入口（clickCard 置 mode='between' 之前调用） ---------- */
function evtOnEnterBetween(){
  if(S.kind==='bossrush') return;                        // v48 连战：关闭波间事件
  if(S.evt && typeof S.evt === 'object' && S.evt.wave === S.wave){
    if(S.evt.state === 'picked') S.evt = null;     // 额外抽卡已抽完回到 between：清掉事件，回普通整备（不再 offer）
    return;                                        // 本波已给过/已处理：不重摇
  }
  if(TUT.active || tutorialStep >= 0 || REPLAY_TUT) return;   // 教学/回放：跳过事件
  if(!evtWave(S.wave)) return;
  if(!S.runSeed) return;                           // 旧档（无 runSeed）/ 无事件种子：不补发
  S.evt = { type: evtOfferType(S.runSeed, S.wave), wave: S.wave, state: 'offer' };
}

/* ---------- v47 事件：单结算 ---------- */
function evtResolve(choiceId){
  const E = S.evt;
  if(!E || typeof E !== 'object' || E.state !== 'offer' || E.wave !== S.wave) return false;
  const opts = evtOptions(E);
  let o = null;
  if(typeof choiceId === 'number') o = opts[choiceId] || null;
  else if(typeof choiceId === 'string'){
    if(/^evt\d+$/.test(choiceId)) o = opts[+choiceId.slice(3)] || null;
    else for(const x of opts){ if(x.action === choiceId){ o = x; break; } }
  }
  if(!o || o.disabled) return false;               // 禁用项/未知选项：无任何效果
  let ok = false;
  if(E.type === 'cache') ok = evtResolveCache(o.action);
  else if(E.type === 'shrine') ok = evtResolveShrine(o.action, E);
  else if(E.type === 'elite') ok = evtResolveElite(o.action, E);
  if(ok) saveRun();                                // 结算后立即入档（每日局在 saveRun 内直接 return，不写 tincan.run）
  return ok;
}
/* 精英悬赏：押 150 分 → 下一波多来 1 台带护盾的精英重装；击杀在 killEnemy 结算，失败在 checkWave / 强制清场结算 */
function evtResolveElite(action, E){
  if(action === 'take'){
    if(S.score < 150) return false;                // 分数不足：无任何效果
    S.score -= 150;
    S.bounty = { wave: S.wave + 1, state: 'armed' };
    S.evt = null;
  } else if(action === 'skip'){
    S.evt = null;                                  // 不接：无代价
  } else return false;
  return true;
}
function evtResolveCache(action){
  if(action === 'heal'){
    if(P.hp >= P.maxhp) S.score += 100;            // 满血：改为 +100 分
    else P.hp = Math.min(P.maxhp, P.hp + 2);       // 回复 min(2, maxhp-hp) 点生命
    S.evt = null;
  } else if(action === 'buff'){
    S.buff = { wave: S.wave + 1, spd: 1.12, rate: 0.90, shield: 0.4, applied: false };
    S.evt = null;
  } else if(action === 'score'){
    S.score += 200;
    S.evt = null;
  } else if(action === 'leave'){
    S.evt = null;
  } else return false;
  return true;
}
function evtResolveShrine(action, E){
  if(action === 'leave'){ S.evt = null; return true; }
  if(action === 'blood'){
    if(P.maxhp <= 2) return false;                 // 下限：生命上限不低于 2
    P.maxhp -= 1;
    P.hp = Math.max(1, Math.min(P.hp, P.maxhp));   // hp 始终 clamp 到 [1, maxhp]
  } else if(action === 'gold'){
    if(S.score < 150) return false;
    S.score -= evtGoldCost(S.score);               // clamp(floor(score*0.12), 150, 500)
  } else return false;
  // 奖励（v1 简化）：立刻额外一次常规五选一 —— 复用 S.runPicks / S.runPickShown 循环（抽完 clickCard 自动回 between）
  E.state = 'picked'; E.rerolls = 0;
  S.runPicks = (typeof v48Mod === 'function' && v48Mod('altar_plus')) ? 2 : 1; S.runPickShown = 0; S.pickMode = null;
  cards = evtPickCardsIso(0);
  S.mode = 'cards';
  return true;
}
/* 事件额外抽卡的候选卡：复用 pickCards()，但临时切到独立哈希流（绝不推进主 grnd） */
function evtPickCardsIso(rerolls){
  const keep = _grnd;
  _grnd = grndMake(evtHash(S.runSeed, S.wave, 3 + (rerolls | 0) * 2));
  try{ return pickCards(); }
  finally{ _grnd = keep; }
}

/* ---------- v47 事件：整备强化（只作用于紧接着的下一波；nextWave 开头回退 / 生效） ---------- */
function evtBuffRevert(){
  const b = S.buff;
  if(!b || typeof b !== 'object') return;
  if(b.applied){                                   // 上一波已生效 → 除法精确回退
    P.spd /= b.spd; P.rate /= b.rate; P.shield -= b.shield;
    b.applied = false;
  }
}
function evtBuffApply(){
  const b = S.buff;
  if(!b || typeof b !== 'object') return;
  if(b.wave !== S.wave){ S.buff = null; return; }  // 跳波/过期：直接丢弃（回退已在上一步完成）
  if(!b.applied){                                  // applied=true → 本波已生效并已写入 P，不重复相乘（retryWave/读档安全）
    P.spd *= b.spd; P.rate *= b.rate; P.shield += b.shield;
    b.applied = true;
  }
}

/* v47 事件线测试/调试钩子（增量赋值到 window.__v47，不覆盖其它线已挂字段） */
window.__v47 = window.__v47 || {};
Object.assign(window.__v47, {
  evtFirst: EVT_FIRST, evtEvery: EVT_EVERY, evtTypes: EVT_TYPES.slice(0),
  evtHash: evtHash, evtWave: evtWave, evtTypeFor: evtTypeFor, evtOfferType: evtOfferType,
  evtOnEnterBetween: evtOnEnterBetween, evtResolve: evtResolve, evtOptions: evtOptions, evtGoldCost: evtGoldCost,
  evtPanelGeom: evtPanelGeom,
  evtState: function(){ return { runSeed:S.runSeed>>>0, evt:S.evt ? JSON.parse(JSON.stringify(S.evt)) : null,
    buff:S.buff ? JSON.parse(JSON.stringify(S.buff)) : null, pickMode:S.pickMode||null,
    bounty:S.bounty ? JSON.parse(JSON.stringify(S.bounty)) : null, bonusPicks:S.bonusPicks||0,
    runPicks:S.runPicks||0, runPickShown:S.runPickShown||0 }; },
  evtBtns: function(){ const L = betweenLayout(); return (L.evtBtns || []).map(function(b){ return { id:b.id, idx:b.idx, action:b.action, label:b.label, sub:b.sub, disabled:!!b.disabled, reason:b.reason||'', x:b.x, y:b.y, w:b.w, h:b.h }; }); },
  evtLayout: function(){ const L = betweenLayout(); return { btns:L.btns.map(function(b){ return { id:b.id, x:b.x, y:b.y, w:b.w, h:b.h }; }), chips:L.chips.length, evtBtns:(L.evtBtns || []).length, evt:!!L.evt }; },
  eliteSpawnQ: function(){ return spawnQ.map(function(q){ return { type:q.type, affix:q.affix||'', t:q.t, elite:!!q.elite }; }); },
  eliteEnemies: function(){ return enemies.filter(function(e){ return !!e.elite; }).map(function(e){ return { type:e.type, affix:e.affix||'', elite:true, hp:e.hp, maxhp:e.maxhp, score:e.score, shieldMax:e.shieldMax||0, shieldA:e.shieldA||0 }; }); },
  evtTxt: V47E_TXT, evtEn: EN_V47E
});
