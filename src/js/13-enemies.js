/* ---------- 敌人 ---------- */
function playerPower(){
  const critM = 1 + (P.crit||0);                       // 暴击：额外 1× 伤害 × 概率
  const elemM = (1 + (P.burn>0 ? 0.22 : 0)) * (1 + (P.freeze>0 ? 0.12 : 0)) * (1 + (P.ricochet>0 ? 0.10 : 0));
  // 散射越宽、弹丸越多，越难全部命中同一目标：按经验命中率估算有效弹丸数，避免多弹丸被 DDA 高估
  const sp = Math.max(0.004, P.spread || 0.09);
  const hitFrac = Math.max(0.15, Math.min(0.65, 0.55 * 0.09 / sp));
  const effShots = 1 + ((P.shots||1) - 1) * hitFrac;
  const dps = effShots * (P.dmg||1) * (1/Math.max(0.05,(P.rate||0.19)))
            * (1 + (P.pierce||0)*0.22) * (1 + (P.splash||0)*0.10) * critM * elemM;
  // 防御成长也让敌人稍微变强，避免“全堆血/护盾”成为明显更轻松的解
  const survM = 1 + Math.max(0, (P.maxhp||3) - 3) * 0.06 + (P.shield||0) * 0.06;
  return dps / 5.26 * survM;      // 1.0 = 开局
}
const AFFIX = ['shield','swift','split','burst'];
/* v47 接口契约：有效难度访问器 = 基础档 DIFF × Heat 累计修正（heatMods）；Heat 0 / 每日为恒等副本，与 v46.1 逐位等价。
   结果按 (基础档, Heat) 缓存：运行期零分配；只读合成，永不修改 DIFF 表与 OPT.diff。 */
const V47_DIFF_CACHE = {};
function diffNow(){
  const d = clamp(OPT.diff|0, 0, 2), h = heatOn(), key = d*100 + h;
  const hit = V47_DIFF_CACHE[key];
  if(hit) return hit;
  const b = DIFF[d], m = V47_HEAT_SUM[h];
  return (V47_DIFF_CACHE[key] = {
    n: b.n, cnt: b.cnt*m.cnt, spd: b.spd*m.spd, rate: b.rate*m.rateMul, hp: b.hp*m.hp, bullet: b.bullet*m.bullet,
    affixStart: b.affixStart + m.affixStart, affixMul: b.affixMul*m.affixMul, burstR: b.burstR,
    sniperCharge: b.sniperCharge*m.sniperCharge, bossCharge: b.bossCharge*m.bossCharge,
    phase2: Math.min(0.85, b.phase2 + m.phase2Add),
    dmgW2: Math.max(2, b.dmgW2 + m.dmgWShift), dmgW3: Math.max(6, b.dmgW3 + m.dmgWShift), dmgW4: b.dmgW4
  });
}
/* 高波次敌方子弹伤害：按难度阈值从 1 逐步升到 2/3/4 */
function enemyShotDmg(){
  const df = diffNow();
  const w = S.wave || 1;
  return 1 + (w >= df.dmgW2 ? 1 : 0) + (w >= df.dmgW3 ? 1 : 0) + (w >= df.dmgW4 ? 1 : 0);
}
/* BOSS 二阶段触发血量：简单 40% / 普通 50% / 困难 60% */
function bossPhase2Threshold(){
  return diffNow().phase2;
}
function rollAffix(type){
  const df = diffNow();
  if(type==='boss' || S.wave < df.affixStart) return '';
  const chance = Math.min(heatMods().affixCap, (0.04 + (S.wave - df.affixStart)*0.012) * df.affixMul);
  if(grnd() > chance) return '';
  return AFFIX[rndi(0,AFFIX.length)];
}

function makeEnemy(type, x, y, affix){
  const t = ET[type];
  const sz = t.size||1;
  const pw = playerPower();
  const df = diffNow();
  // 玩家强度自适应：pw 是开局=1 的 DPS 倍率；取 ^0.92 略微压低极端成长，但不设低上限
  const pwF = Math.pow(Math.max(pw, 1), 0.92);
  const mul = type==='boss' ? 1 : clamp(0.88 + (pwF-1)*0.62 + S.wave*0.003, 0.85, 1200);
  let hp = type==='boss' ? (26 + S.wave*2.5) * (0.95 + (pwF-1)*0.55) : t.hp * mul;
  hp *= df.hp || 1;
  if(type==='boss') hp *= heatMods().bossHp;   // v47 H8：BOSS 生命 ×1.10（Heat 0 为 ×1，逐位不变）
  hp *= v48EndlessHpMul();                     // v48 无尽深潜：生命 ×1.06^L（非无尽/浅层 ×1，逐位不变）
  let spd = t.spd * (1 + Math.min(S.wave, 45)*0.02) * df.spd;
  spd *= v48EndlessSpdMul();                   // v48 无尽深潜：移速 ×1.01^L
  const af = (affix !== undefined) ? affix : rollAffix(type);
  if(af==='swift')  spd *= 1.22;
  // v47 主题 BOSS 变体（未启用/未实现的主题 → BV=null → e.variant=-1 走现行巨像，数值不动）
  const BV = (type === 'boss') ? v47BossVariantForTheme(S.theme) : null;
  if(BV){ hp *= BV.hpMul; spd *= BV.spdMul; }
  hp = Math.round(hp*10)/10;
  const shieldMax = af === 'shield' ? Math.round((1.2 + S.wave*0.12)*10)/10 : 0;
  const e = {
    type:type, x:x, y:y, vx:0, vy:0, ang:rnd(0,TAU), tang:0,
    hp:hp, maxhp:hp, spd:spd, size:sz,
    rateMul: df.rate * (1 - Math.min(0.22, Math.max(0, S.wave-12)*0.006)) * v48EndlessRateMul(), affix: af,   // v48 无尽深潜：开火间隔 ×(1−0.01L)
    col:t.col, col2:t.col2, dark:t.dark, cd:rnd(0.6,1.8), flash:0, fireKick:0, spawn:0.85,
    thinkT:0, dirx:0, diry:0, stuck:0, score:t.score, slowT:0, charge:0,
    burnT:0, burnTick:0, ramCd:0,
    // 词缀/阶段状态
    shieldMax: shieldMax, shieldA: shieldMax, shieldRegenT: 0, trailT: 0,
    phase2: false, phasePause: 0, bossAtk: 0, sideCd: 1.6, phase2T: 0
  };
  if(type === 'boss'){
    e.variant = BV ? BV.id : -1;
    if(BV) v47BossInit(e, BV);
  }
  return e;
}
function hitEnemy(e, dmg, hx, hy){
  // v47.1 泥沼·泥沼潜鳄：下潜期间不可选中（子弹/溅射/枪口/反伤/撞击/burn 全部不结算、不进入 explode）；出水瞬间 e.sub=0 恢复
  if(e.type === 'boss' && e.sub > 0) return;
  if(e.type==='heavy'){
    const a = Math.atan2(hy-e.y, hx-e.x);
    const diff = Math.abs(((a - e.ang + Math.PI*3) % TAU) - Math.PI);
    if(diff < 1.05){ dmg *= 0.35; spark(hx,hy,3,'#9fb0d0',0.7); }
  }
  // v47 废墟·残垣炮垒：P1 正面重甲（正面 ×0.65 / 侧后 ×1.25 / 其余 ×1.0；以自身中心为原点的溅射/反伤/枪口/撞击按中性 ×1.0）；P2 剥落全部 ×1.0
  if(e.type==='boss' && e.variant==='ruins' && !e.phase2 && !(hx === e.x && hy === e.y)){
    const BR = v47BossById('ruins');
    const a = Math.atan2(hy-e.y, hx-e.x);
    const diff = Math.abs(((a - e.ang + Math.PI*3) % TAU) - Math.PI);
    if(diff <= 1.05) dmg *= BR.armorFront;
    else if(diff >= 2.10) dmg *= BR.armorRear;
  }
  // shield 词缀：先扣可再生的护盾层，护盾破裂后溢出伤害才打到本体
  if(e.shieldA > 0){
    const absorb = Math.min(e.shieldA, dmg);
    e.shieldA -= absorb; dmg -= absorb;
    e.shieldRegenT = 5.0;
    spark(hx, hy, 5, '#8fd0ff', 1.0);
    if(e.shieldA <= 0.001){
      e.shieldA = 0;
      ring(e.x, e.y, '#8fd0ff', 6, 50, 0.3);
      SFX.ping();
    }
    if(dmg <= 0.001){
      e.flash = 0.05;
      shake(1.2);
      return;
    }
  }
  e.hp -= dmg; e.flash = 0.10;
  if(P.freeze>0) e.slowT = 1.5;
  if(P.burn>0) e.burnT = 2.2;
  spark(hx,hy,6,e.col2,1.1);
  if(e.hp<=0){ killEnemy(e); }
  else { shake(2); hitstop=0.022; SFX.hit(); }
}
function killEnemy(e){
  const i=enemies.indexOf(e);
  if(i<0) return;
  enemies.splice(i,1);
  if(e.affix==='split' && (e.size||1) < 1.2){
    for(let k=0;k<2;k++){
      const a = rnd(0, TAU), rr = rnd(10, 20);
      spawnLater.push({type: e.type==='heavy'?'grunt':e.type, x: e.x+Math.cos(a)*rr, y: e.y+Math.sin(a)*rr, affix:''});
    }
  }
  if(e.affix==='burst'){
    ring(e.x,e.y,'#ff8a5a',6,90,0.35);
    addLight(e.x,e.y,70,0.25,0);
    const br = 58 * ((diffNow() && diffNow().burstR) || 1);
    if(Math.hypot(P.x-e.x, P.y-e.y) < br && P.inv<=0) hurtPlayer();
  }
  explode(e.x,e.y, e.size||1, e.col);
  SFX.kill();
  S.combo++; S.comboT=2.0; S.kills++; S.noKillT = 0; S.stall = 0;
  musicKick(0.16);
  if(S.combo>1) SFX.combo(S.combo);
  if(P.vamp>0 && S.kills % P.vamp === 0 && P.hp < P.maxhp) P.hp++;
  const gain = Math.round(e.score * (1 + (S.combo-1)*0.25));
  S.score += gain;
  if(S.kind==='endless' && S.score > 999999999) S.score = 999999999;   // v48 无尽：分数硬顶
  // v47.1 精英悬赏：击杀悬赏目标 → 押金返还 150 + 奖励 200（+350），并记 1 次额外抽卡（checkWave 发放）
  if(e.elite && S.bounty && S.bounty.state==='active'){
    S.bounty.state='killed';
    S.score += 350;
    S.bonusPicks = (S.bonusPicks || 0) + 1;
    S.banner = tr(V47E_TXT.eliteOk); S.bannerT = 1.3; SFX.clear();
  }
  if(e.type==='boss'){ v46AchUnlock('boss_first'); if(bossZones.length) bossZones.length = 0; v47OnBossKilled(e); }   // v46 成就：首次击败 BOSS；v47：清地面区 + Heat 解锁/印记/新成就/徽章
  v46KillsAdd(1);                                   // v46 成就：累计击杀
  if(S.score >= 5000) v46AchUnlock('score_5000');   // v46 成就：单局得分
  pops.push({x:e.x,y:e.y-14,txt:'+'+gain,life:0.8,max:13.8,col:e.col2});
  shake(4.5); hitstop=0.05;
  if(P.splash>0){
    const R = 52 + P.splash*20;
    const splashDmg = Math.max(1, (P.dmg||1) * 0.6 + (P.splash||0) * 0.5);
    for(const o of enemies.slice()){
      if(Math.hypot(o.x-e.x,o.y-e.y) < R){ hitEnemy(o, splashDmg, o.x, o.y); }
    }
    ring(e.x,e.y,'#ffcf8a',8,R,0.35);
  }
  if(enemies.length===0 && spawnQ.length===0){ hitstop=0.18; flashA=0.30; }
}
