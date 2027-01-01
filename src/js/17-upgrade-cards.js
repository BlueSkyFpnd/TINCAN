/* ---------- 升级卡 ---------- */
const UPGS = [
  // 火力
  {id:'shot',   n:'双联装',   d:'每次 +1 弹丸',              max:13, f(){ P.shots++; }},
  {id:'rate',   n:'速装填',   d:'射速 +18%',                 max:13, f(){ P.rate*=0.85; }},
  {id:'bspd',   n:'长管炮',   d:'弹速 +22%',                 max:13, f(){ P.bspd*=1.22; }},
  {id:'dmg',    n:'重型弹丸', d:'伤害 +1 · 射速 -12%',        max:13, f(){ P.dmg++; P.rate*=1.12; }},
  {id:'crit',   n:'瞄准核心', d:'15% 概率双倍伤害',           max:13, f(){ P.crit+=0.15; }},
  {id:'pierce', n:'穿甲弹',   d:'穿透 1 个敌人',              max:13, f(){ P.pierce++; }},
  {id:'bounce', n:'跳弹',     d:'反弹次数 +1',                max:13, f(){ P.bounces++; }},
  {id:'ricochet',n:'弹射强化',d:'反弹后速度 +18%',            max:13, f(){ P.ricochet=1; }},
  {id:'muzzle', n:'枪口爆破', d:'开火时炸开近身敌人',          max:13, f(){ P.muzzle++; }},
  {id:'spread', n:'束流',     d:'弹道收紧 · 散射减半',         max:13, f(){ P.spread*=0.5; }},
  // 机动
  {id:'spd',    n:'涡轮',     d:'移速 +12%',                  max:13, f(){ P.spd*=1.12; }},
  // 生存
  {id:'hp',     n:'附加装甲', d:'生命上限 +1 并回满',          max:13, f(){ P.maxhp++; P.hp=P.maxhp; }},
  {id:'shield', n:'相位护盾', d:'受伤后无敌时间 +0.6s',        max:13, f(){ P.shield+=0.6; }},
  {id:'regen',  n:'战地维修', d:'每波开始回复 1 点生命',        max:13, f(){ P.regen++; }},
  {id:'vamp',   n:'掠夺',     d:'每 6 次击杀回复 1 点生命',     max:13, f(){ P.vamp = P.vamp? Math.max(3, P.vamp-2) : 6; }},
  {id:'life',   n:'备用坦克', d:'复活次数 +1',                max:13, f(){ S.lives++; }},
  // 特殊
  {id:'splash', n:'冲击波',   d:'击杀时范围爆炸（等级越高伤害越高）', max:13, f(){ P.splash++; }},
  {id:'freeze', n:'减速弹',   d:'命中使敌人减速 1.5 秒',        max:13, f(){ P.freeze=1; }},
  // v47 军械库解锁卡（未拥有不进抽卡池：v47CardAllowed；效果只叠加现有 P 字段）
  {id:'glass',  n:'玻璃大炮', d:'伤害+2 · 生命上限-1',           max:3, f(){ P.dmg+=2; P.maxhp=Math.max(1,P.maxhp-1); if(P.hp>P.maxhp) P.hp=P.maxhp; }},
  {id:'rail',   n:'磁轨加速', d:'弹速+35% · 穿透+1 · 射速-10%',  max:3, f(){ P.bspd*=1.35; P.pierce+=1; P.rate*=1.10; }},
  // v47.1 军械库二期解锁卡（同样只在 owned 后经 v47CardAllowed 进入卡池）
  {id:'scav',   n:'以战养战', d:'每 5 次击杀回复 1 生命（等级越高越易）', max:4, f(){ P.vamp = P.vamp ? Math.max(2, P.vamp-1) : 5; }},
  {id:'phase',  n:'相位校准', d:'受伤无敌+0.8s · 暴击+10%',        max:3, f(){ P.shield+=0.8; P.crit+=0.10; }}
];
const CARD_GAP = 16;

/* 13 级叠加后的极端值保护 */
function clampStats(){
  P.rate   = Math.max(0.06, P.rate);
  P.shots  = Math.min(7, P.shots);
  P.spd    = Math.min(430, P.spd);
  P.bspd   = Math.min(2600, P.bspd);
  P.crit   = Math.min(0.85, P.crit);
  P.spread = Math.max(0.004, P.spread);
  P.pierce = Math.min(9, P.pierce);
  P.bounces= Math.min(14, P.bounces);
  P.dmg    = Math.min(24, P.dmg);
  P.splash = Math.min(6, P.splash);
  P.muzzle = Math.min(4, P.muzzle);
}
function pickCards(){
  const pool = UPGS.filter(u => (taken[u.id]||0) < u.max && v47CardAllowed(u.id));   // v47：未拥有的军械库卡不进池
  const want = v47CardCount();                                                        // v47 H5：清波选卡 5→4（Heat 0 / 每日恒 5）
  const out=[];
  const p2 = pool.slice();
  // 清理已满级/不存在的锁定，再把锁定卡按顺序塞进候选
  const before = S.pins.length;
  S.pins = S.pins.filter(id => pool.some(u => u.id === id));
  if(S.pins.length !== before) savePins();
  for(const id of S.pins){
    if(out.length >= want) break;
    const pi = p2.findIndex(u => u.id === id);
    if(pi >= 0) out.push(p2.splice(pi,1)[0]);
  }
  while(out.length<want && p2.length){
    out.push(p2.splice(rndi(0,p2.length),1)[0]);
  }
  let fi = rndi(0,2);
  while(out.length<want){ out.push(FILL_CARDS[fi++ % 2]); }
  return out;
}
const CARD_N = 5;                       // v47：保留为基础常量；实际张数走 v47CardCount()（heatMods().cards）
function cardSize(){
  const cn = v47CardCount();
  const w = Math.min(186, Math.floor((W - CARD_GAP*(cn-1) - 56)/cn));
  const h = Math.round(H*0.28);
  return { w:w, h:h };
}
function cardRect(i){
  const cs = cardSize();
  const cn = v47CardCount();
  const total = cn*cs.w + (cn-1)*CARD_GAP;
  const x0 = (W-total)/2;
  return { x:x0 + i*(cs.w+CARD_GAP), y:Math.round(H*0.355), w:cs.w, h:cs.h };
}
function lockRect(i){
  const r = cardRect(i);
  return { x: r.x + r.w - 30, y: r.y + 8, w: 22, h: 22 };
}

function rerollRect(){
  const r0 = cardRect(0);
  const w = Math.min(230, W-120), h = 46;
  return { x:(W-w)/2, y: r0.y + r0.h + 28, w:w, h:h };
}

/* 选卡入场动画的位移；绘制与点击热区共用，避免动画期间点到尚未到位的卡 */
function cardAnim(i){
  // P1b-5 U3：入场 0.24s 上滑 28px easeOutCubic，逐张错峰 0.042s（5 张总时长 0.408s ≤ 0.42s）；hover 上浮 4px（见 cardClickDy）
  const kin = clamp((cardAge - i*0.042)/0.24, 0, 1);
  const ease = 1 - Math.pow(1 - kin, 3);
  const bob = Math.sin(S.t*2.4 + i*1.3)*1.4;
  return { ease:ease, shift:(1-ease)*28 + bob*ease };
}
function cardClickDy(i, p){
  const a = cardAnim(i), r = cardRect(i);
  const hover = !touchMode && inRect(p, {x:r.x, y:r.y+a.shift, w:r.w, h:r.h});
  return a.shift + (hover ? -4 : 0);   // hover 上浮 4px（绘制与热区同源）
}

function clickCard(p){
  if(TUT.active && tutCardsClick(p)) return;
  for(let i=0;i<cards.length;i++){
    const dy = cardClickDy(i, p), lr = lockRect(i);
    if(inRect(p, {x:lr.x, y:lr.y+dy, w:lr.w, h:lr.h})){
      const c = cards[i];
      togglePin(c.id || '');
      SFX.ui();
      return;
    }
  }
  if(inRect(p, rerollRect())){
    // v47 波间事件：事件额外抽卡的「换一批」也走独立流，主 grnd 不被推进
    if(S.evt && S.evt.state === 'picked' && S.evt.wave === S.wave){ S.evt.rerolls = (S.evt.rerolls||0) + 1; cards = evtPickCardsIso(S.evt.rerolls); }
    else {
      if(v48Mod('tight_draft')){       // v48 紧缩草案：常规选卡每波「换一批」最多 2 次（事件额外抽卡不受限）
        const rr = (S.v48Reroll && S.v48Reroll.w === S.wave) ? S.v48Reroll : (S.v48Reroll = { w: S.wave, n: 0 });
        if((rr.n|0) >= 2){ v46Toast(tr(V48M_TXT.rerollLimit)); SFX.ui(); return; }
        rr.n = (rr.n|0) + 1;
      }
      cards = pickCards();
    }
    saveRun();
    SFX.ui();
    return;
  }
  for(let i=0;i<cards.length;i++){
    const r = cardRect(i), dy = cardClickDy(i, p);
    if(inRect(p, {x:r.x, y:r.y+dy, w:r.w, h:r.h})){
      const c=cards[i];
      c.f();
      clampStats();
      taken[c.id]=(taken[c.id]||0)+1;
      SFX.pick();
      ring(P.x,P.y,'#ffe9a8',4,52,0.4);
      cards=[];
      if(c.max && taken[c.id] >= c.max){
        S.pins = S.pins.filter(id => id !== c.id);
        savePins();
      }
      if(typeof v49EvoCheck === 'function') v49EvoCheck();   // v49 进化：选卡后判定配方（未达成时零动作）
      S.runPickShown = (S.runPickShown||0) + 1;
      S.runCards = (S.runCards||0) + 1;                 // v46 成就：单局收集升级卡
      if(S.runCards >= 5) v46AchUnlock('cards_5');
      if(S.runPickShown < (S.runPicks || 1)){
        cards = pickCards();        // BOSS 奖励：继续选下一项
        saveRun();
        return;
      }
      if(S.kind==='bossrush' && S.brReward===1){ S.brReward=0; S.mode='play'; return; }   // v48 连战：开局草稿选完 → 回战斗（不调 nextWave）
      if(S.kind==='bossrush' && S.brReward===2){                                          // v48 连战：清场奖励选完 → 下一关/通关
        if(S.brStage >= 4){ v48RushFinish(); }
        else {
          S.brStage++; P.hp=P.maxhp; S.lives=Math.min(3,S.lives+1); S.brReward=0; S.brDown=0;
          S.wave = BR_WAVES[S.brStage]-1; nextWave();
        }
        return;
      }
      evtOnEnterBetween();         // v47 波间事件：选完最后一张 → 进入 between 前判定是否给出事件（确定性，不动 grnd）
      S.mode='between';
      tutOnFirstPickDone(S.wave);
      saveRun();
      return;
    }
  }
}

