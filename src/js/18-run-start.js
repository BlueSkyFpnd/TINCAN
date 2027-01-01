/* ---------- 开局 / 重来 ---------- */
function baseStats(){
  const LH = PARTS.hull[OPT.load.hull]     || PARTS.hull[0];
  const LT = PARTS.turret[OPT.load.turret] || PARTS.turret[0];
  const LA = PARTS.ammo[OPT.load.ammo]     || PARTS.ammo[0];
  const LR = PARTS.armor[OPT.load.armor]   || PARTS.armor[0];
  const LK = PARTS.track[OPT.load.track]   || PARTS.track[0];
  const LG = PARTS.gadget[OPT.load.gadget] || PARTS.gadget[0];
  const LE = PARTS.engine[OPT.load.engine] || PARTS.engine[0];
  P.maxhp = Math.max(1, 3 + LH.hp + LR.hp + LK.hp + (LG.hp||0) + (LE.hp||0));
  P.hp = P.maxhp;
  P.spd   = 164 * LH.spd * LK.spd * (LG.spd||1) * (LE.spd||1);
  P.rate  = 0.19 * LT.rate * (LA.rateMul||1) * (LG.rate||1) * (LE.rate||1);
  P.bspd  = 600 * LT.bspd * (LA.bspdMul||1);
  P.shots = LT.shots + (LG.shots||0);   // v47.1 附件·双联炮座：弹丸 +1
  P.pierce= LT.pierce + (LA.pierce||0);
  P.bounces = 1 + LA.bounce + (LG.bounce||0);
  P.splash  = LA.splash;
  P.dmg     = LA.dmg;
  P.burn    = LA.burn || 0;
  P.spread  = LT.spread;
  P.blife   = LT.blife;
  P.shield  = LR.shield;
  P.regen   = LR.regen;
  P.thorns  = LR.thorns || 0;
  P.ram     = LK.ram || 0;
  P.bumper  = LG.bumper || 0;
  P.sideGun = LG.sideGun || 0;
  P.drone   = LG.drone || 0; P.droneT = 32;
  P.waterSpd = LK.water ? 1 : 0.6;
  P.crit=0; P.vamp=0; P.ricochet=0; P.freeze=0; P.muzzle=0;
  P.hullPassive = LH.passive || 0;   // v47 车体被动（炉心=1：余温；v47.1 掠影=2：滑步；棱镜=3：折光）
  P.dashCdMul = (LH.passive === 2) ? 0.75 : 1;          // v47.1 掠影：冲刺冷却 -25%（HUD 冷却条分母同用）
  if(LH.passive === 3) P.shield += 0.5;                 // v47.1 棱镜：折光 受伤后无敌时间 +0.5s（须在 P.shield = LR.shield 之后）
  P.cd=0; P.inv=1.6; P.flash=0; P.vx=0; P.vy=0; P.dashCd=0; P.dashT=0; P.fireKick=0;
  S.lives = Math.max(1, 3 + (LG.life||0) - heatMods().livesPenalty);   // v47 H7：开局复活次数 -1（下限 1）
  S.kills = 0;
  clampStats();
}
function reset(){
  clearRunSave();
  tutorialStep = -1;
  TUT.active = false; TUT.replay = false; TUT.step = 0;
  hintNow = null; hintQ.length = 0;
  bullets=[]; enemies=[]; parts=[]; spawnQ=[]; cards=[]; pops=[]; ghosts=[]; lights=[]; spawnLater=[]; bossZones=[];
  for(const k in taken) delete taken[k];
  baseStats();
  S.score=0; S.combo=0; S.comboT=0; S.t=0; S.wave=0; S.noKillT=0;
  S.runPicks=0; S.runPickShown=0;
  S.runSeed=0; S.evt=null; S.pickMode=null; S.buff=null; S.bounty=null; S.bonusPicks=0;   // v47 波间事件：新局不残留上一局事件/临时增益
  hitstop=0; shakeMag=0; flashA=0;
  P.x=W/2; P.y=H-2.6*T; P.ang=-Math.PI/2; P.tang=-Math.PI/2;
  camX=0; camY=0; computeView();
  S.kind='normal'; S.mods=[]; S.dailyReplay=false; S.brStage=0; S.brT=0; S.brReward=0; S.brDown=0; S.v48Reroll=null;   // v48：模式身份/词缀/连战计时清零
  S.evos = [];   // v49 进化：新局清空本局已触发进化
  S.endlessClear=0; S._v48Cleared=0; S.rushRank=''; S.rushClear=0; S._rushDone=0;   // v48 内部结算标记
}
/* 从指定波次开局：按波次补发起步升级，避免高波次裸奔
   v46：第二个参数 daily=true 表示每日挑战（固定第 1 波 / 普通难度 / 日期种子） */
function startGame(wave, daily, opts){
  paused=false; settingsFromMenu=false;
  S._newBest = false;   // P1b-5 UI：新纪录标记（只在结算页显示一次）
  goFullscreen();
  if(daily){
    if(!S.isDaily) S._dailyPrevDiff = OPT.diff|0;     // 记住玩家原难度，离开每日时恢复
    S.isDaily = true;
    S.dailyDate = (opts && typeof opts.date === 'string' && /^\d{8}$/.test(opts.date)) ? opts.date : v46DateStr();   // v48：第 3 参可指定日期（回放）
    S.dailySeed = (parseInt(S.dailyDate, 10) || 0) >>> 0;
    OPT.diff = 1;                                     // 每日挑战固定「普通」难度
    grndSeed(S.dailySeed);                            // 固定当日种子，接管游戏随机流
    wave = 1;
    v46Panel = null;
  } else if(S.isDaily){
    v46ExitDaily();                                   // 从每日局切到普通局：恢复难度/随机流
  }
  // v47：本局 Heat 快照（每日/演示/未解锁恒 0）。必须在 reset() 之前赋值：baseStats 要读 livesPenalty
  S.heat = (daily || demo || !ASC.unlocked) ? 0 : clamp(ASC.sel|0, 0, V47_HEATMAX);
  reset();
  // v48 每日 2.0：模式身份 + 回放标记 + 每日词缀（普通局 S.mods=[] / kind='normal' 零副作用）
  S.kind = S.isDaily ? 'daily' : 'normal';
  S.dailyReplay = S.isDaily ? (S.dailyDate !== v46DateStr()) : false;
  S.mods = S.isDaily ? [v48DailyAffix(S.dailyDate)] : [];
  // v47 波间事件：本局事件种子（每日=当日种；?seed=N=N；否则开局取一次随机。不消耗 grnd）
  S.runSeed = S.isDaily ? (S.dailySeed >>> 0) : (URLSeed != null ? (URLSeed >>> 0) : (((Date.now() ^ Math.floor(Math.random()*0xFFFFFFFF)) >>> 0) || 1));
  S._runId = v46Session + '-' + (++v46RunSeq); S._runRecorded = false; S._usedRevive = false; S.runCards = 0;   // v46：单局唯一 id（跨刷新不碰撞）
  if(S.heat > 0 && !ASC.seenUnlock){ ASC.seenUnlock = 1; v47AscSave(); }   // v47：开过 Heat 局后不再显示解锁提示
  S.startWave = wave;
  S.wave = wave - 1;
  if(wave <= 3){
    // 前期保底：固定给速装填 + 1 点生命上限
    P.rate *= 0.85; P.maxhp += 1; P.hp = P.maxhp;
    taken['rate'] = 1; taken['hp'] = 1;
    clampStats();
  }
  const bonus = Math.min(10, Math.floor((wave-1)/3));
  const pool = UPGS.filter(u => u.id!=='life' && u.id!=='hp' && v47CardAllowed(u.id));   // v47：未拥有的军械库卡不参与起步补发
  for(let i=0;i<bonus;i++){
    const u = pool[rndi(0,pool.length)];
    if((taken[u.id]||0) < u.max){ u.f(); taken[u.id]=(taken[u.id]||0)+1; }
  }
  clampStats();
  if(typeof v48ApplyStartMods === 'function') v48ApplyStartMods();   // v48 词缀：在前期保底/起步补发之后、nextWave() 之前（空词缀直接 return）
  nextWave();
  if(!OPT.tutorialDone && !demo && !REPLAY_TUT && !S.isDaily && wave === 1) beginTutorialV2(false);
}
/* 死亡后原地续关：留在当前波，不退回第 1 波 */
function retryWave(resetLives){
  paused=false;
  bullets=[]; enemies=[]; parts=[]; spawnQ=[]; pops=[];
  P.hp=P.maxhp; P.inv=3.2; P.flash=0; P.vx=0; P.vy=0;
  if(resetLives){ S.lives=2; S._usedRevive = true; }   // 仅结算续关重置；暂停「重开本波」保留当前复活次数
  S.combo=0; S.comboT=0;
  hitstop=0; flashA=0.4;
  S.wave = Math.max(0, S.wave-1);
  nextWave();
}

function jumpTo(n){
  if(S.kind!=='normal') return false;   // v48：周常/无尽/连战/每日禁止跳波（点击 / 芯片 / 任何调用路径都不改波次）
  if(S.isDaily) return false;        // v46.1：每日挑战禁止跳波（点击 / 芯片 / 任何调用路径都不改波次）
  n = Math.max(1, Math.min(99, n|0));
  bullets=[]; enemies=[]; parts=[]; pops=[]; cards=[]; spawnQ=[];
  P.hp = P.maxhp; P.inv = 2.6; P.flash = 0; P.vx=0; P.vy=0;
  S.wave = n - 1;
  S.evt = null;                       // v47 波间事件：跳波清掉未结算事件，不追杀（临时增益由 nextWave 开头回退/丢弃）
  S.bounty = null;                    // v47.1 精英悬赏：普通模式跳波作废悬赏（押金不退，防「接单→跳波→白拿」）
  S.banner = 'WAVE ' + n; S.bannerT = 1.2;
  nextWave();
  return true;
}
