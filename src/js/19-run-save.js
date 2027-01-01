/* ---------- 断点续玩存档（localStorage: tincan.run） ---------- */
const RUN_KEY = 'tincan.run';
let savedRun = null, saveT = 1.5;
const FILL_CARDS = [
  {id:'_score', n:'战利品', d:'+150 分',      f(){ S.score += 150; }},
  {id:'_heal',  n:'维修包', d:'生命立刻回满', f(){ P.hp = P.maxhp; }}
];
function cardFromId(id){
  if(!id) return null;
  if(id[0] === '_'){ const c = FILL_CARDS.find(x => x.id === id); return c ? Object.assign({}, c) : null; }
  return UPGS.find(u => u.id === id) || null;
}
function readRunSave(){
  try{
    const raw = load(RUN_KEY);
    if(!raw) return null;
    const d = JSON.parse(raw);
    if(!d || (d.v !== 1 && d.v !== 2)) return null;
    if(!d.S || !d.P) return null;
    if(d.mode !== 'play' && d.mode !== 'cards' && d.mode !== 'between') return null;
    return d;
  }catch(e){ return null; }
}
function clearRunSave(){
  if(v48NoRunSave()) return;         // v48：周常/Boss Rush 不触碰普通续玩档
  if(S.isDaily) return;              // v46：每日挑战不触碰普通续玩档（tincan.run / savedRun）
  savedRun = null;
  try{ localStorage.removeItem(RUN_KEY); }catch(e){}
}
function saveRun(){
  if(v48NoRunSave()) return;         // v48：周常/Boss Rush 不写 tincan.run（无尽照写）
  if(S.isDaily) return;              // v46：每日挑战不写 tincan.run（刷新即重开当日）
  if(REPLAY_TUT) return;
  if(!(S.mode === 'play' || S.mode === 'cards' || S.mode === 'between')) return;
  try{
    const d = {
      v:2, ts:Date.now(), mode:S.mode, tut:(TUT.active ? TUT.step : -1),
      tutState:{version:TUT_VERSION, active:!!TUT.active, step:(TUT.active ? TUT.step : TUT_STEP_DONE), replay:false},
      S:{ wave:S.wave, score:S.score, lives:S.lives, sel:S.sel, startWave:S.startWave, theme:S.theme,
          waveType:S.waveType, kills:S.kills, noKillT:S.noKillT, stall:S.stall, waveT:S.waveT,
          runPicks:S.runPicks, runPickShown:S.runPickShown, combo:S.combo, comboT:S.comboT,
          usedRevive:!!S._usedRevive, heat:(S.heat|0),
          runSeed:S.runSeed>>>0, evt:S.evt ? JSON.parse(JSON.stringify(S.evt)) : null, pickMode:S.pickMode||null,
          buff:S.buff ? JSON.parse(JSON.stringify(S.buff)) : null, bounty:S.bounty ? JSON.parse(JSON.stringify(S.bounty)) : null, bonusPicks:S.bonusPicks||0,
          kind:S.kind||'normal', mods:(S.mods||[]).slice(), v48Reroll:S.v48Reroll ? { w:S.v48Reroll.w|0, n:S.v48Reroll.n|0 } : null,
          evos:(S.evos||[]).slice() },   // v46.1：复活标记随续玩档持久化（旧档缺字段按 false）；v47：事件/临时增益（旧档缺字段=无事件）；v48：模式身份/词缀；v49：已触发进化
      P:Object.assign({}, P),
      taken:Object.assign({}, taken),
      enemies: JSON.parse(JSON.stringify(enemies)),
      spawnQ: JSON.parse(JSON.stringify(spawnQ)),
      spawnLater: JSON.parse(JSON.stringify(spawnLater)),
      bullets: JSON.parse(JSON.stringify(bullets.slice(-80))),
      bossZones: JSON.parse(JSON.stringify(bossZones.slice(0,6))),   // v47：地面区入档（≤6 条纯数据；旧档缺省→[]）
      decals: JSON.parse(JSON.stringify(decals.slice(-30))),
      cards: (S.mode === 'cards' && Array.isArray(cards)) ? cards.map(c => c.id || '') : []
    };
    store(RUN_KEY, JSON.stringify(d));
    savedRun = d;
  }catch(e){}
}
function restoreRun(){
  const d = savedRun || readRunSave();
  if(!d) return false;
  try{
    reset();                    // 清掉当前状态（reset 内部会清存档）
    const s0 = d.S || {};
    for(const k of ['wave','score','lives','sel','startWave','theme','waveType','kills','noKillT','stall','waveT','runPicks','runPickShown','combo','comboT',
                    'heat','runSeed','evt','pickMode','buff','bounty','bonusPicks','kind','mods','v48Reroll','evos']){   // v47：事件相关字段（旧档缺省 → 保持 reset 后的 0/null）；v48：kind/mods/v48Reroll（旧档缺省 → 'normal'/[]/null）；v49：evos（旧档缺省 → []）
      if(k in s0) S[k] = s0[k];
    }
    // v49 进化：存档 evos 清洗（非数组 → []；只保留 V49_EVOS 已知 id，去脏值与重复）
    if(!Array.isArray(S.evos)) S.evos = [];
    S.evos = S.evos.filter(function(id, i, arr){ return arr.indexOf(id) === i && V49_EVOS.some(function(e){ return e.id === id; }); });
    if(S.kind !== 'endless') S.kind = 'normal';   // v48：周常/连战不写续玩档；旧档缺省/异常 kind 一律按标准局
    if(!Array.isArray(S.mods)) S.mods = [];
    S._usedRevive = !!s0.usedRevive;   // v46.1：恢复复活标记（旧档无 usedRevive 字段 → false）
    S.heat = clamp(s0.heat|0, 0, V47_HEATMAX);   // v47：旧档无 heat → 0（显式赋值，不继承上一局残留）
    // v47.1：悬赏字段兜底（旧档缺省保持 null/0；损坏/未知状态按无悬赏处理，避免卡死结算）
    if(!S.bounty || typeof S.bounty !== 'object' || !isFinite(S.bounty.wave) || ['armed','active','killed','failed'].indexOf(S.bounty.state) < 0) S.bounty = null;
    S.bonusPicks = Math.max(0, S.bonusPicks | 0);
    if(d.P){
      for(const k in d.P){
        if(Object.prototype.hasOwnProperty.call(P, k)) P[k] = d.P[k];
      }
    }
    for(const k in taken) delete taken[k];
    if(d.taken) for(const k in d.taken) taken[k] = d.taken[k];
    enemies = (d.enemies || []).map(e => Object.assign({}, e));
    spawnQ = (d.spawnQ || []).map(e => Object.assign({}, e));
    spawnLater = (d.spawnLater || []).map(e => Object.assign({}, e));
    bullets = (d.bullets || []).map(e => Object.assign({}, e));
    bossZones = (Array.isArray(d.bossZones) ? d.bossZones : []).filter(z => z && typeof z === 'object' && isFinite(z.x) && isFinite(z.y) && isFinite(z.dur) && z.dur > 0).slice(0, 6).map(z => ({
      x:+z.x, y:+z.y, r:+(z.r || 46), t:+(z.t || 0), dur:+z.dur, kind:(z.kind === 'rubble' ? 'rubble' : (z.kind === 'emerge' ? 'emerge' : 'vent')), dmg:+(z.dmg === undefined ? 1 : z.dmg), ringN:(z.ringN | 0)
    }));
    decals = (d.decals || []).map(e => Object.assign({}, e));
    parts=[]; pops=[]; ghosts=[]; lights=[]; cards=[];
    if(d.mode === 'cards'){
      cards = (d.cards || []).map(cardFromId).filter(Boolean);
      if(!cards.length) cards = pickCards();
    }
    S.mode = d.mode;
    S.banner = (d.mode === 'play') ? '已恢复进度' : '';
    S.bannerT = (d.mode === 'play') ? 1.3 : 0;
    paused=false; settingsFromMenu=false; hitstop=0; shakeMag=0; flashA=0;
    flowDirty=true; flowT=0; saveT=2.0;
    computeView(0);
    // v2：恢复版本化引导阶段；v1：旧页号 0..2 只说明“旧引导没走完”，在新流程从 step0 开始。
    if(!OPT.tutorialDone && !REPLAY_TUT){
      if(d.v === 2 && d.tutState && d.tutState.version === TUT_VERSION){
        if(d.tutState.active){
          TUT.active = true; TUT.replay = false;
          TUT.step = Math.max(0, Math.min(2, d.tutState.step | 0));
          OPT.tutorial.step = TUT.step;
          saveOpt();
        }
      } else {
        const oldTut = (typeof d.tut === 'number') ? d.tut : -1;
        if(oldTut >= 0 || (typeof d.tut !== 'number' && d.mode === 'play' && (S.wave || 0) <= 1)){
          TUT.active = true; TUT.replay = false; TUT.step = 0;
          OPT.tutorial.step = 0;
          saveOpt();
        }
      }
    }
    return true;
  }catch(e){ return false; }
}
savedRun = readRunSave();

let bannerAge = 0, lastBannerT = 0, cardAge = 0, lastCardKey = '';
