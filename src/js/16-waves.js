/* ---------- 波次 ---------- */
function freeSpot(minDist, needLOS, depth){
  let best=null, bestD=-1;
  for(let gy=2;gy<GH-2;gy++) for(let gx=2;gx<GW-2;gx++){
    const t = tileIdx(gx,gy);
    if(t===BRICK||t===STEEL||t===WATER) continue;
    const px=gx*T+T/2, py=gy*T+T/2;
    const d = Math.hypot(px-P.x, py-P.y);
    if(d < minDist) continue;
    if(needLOS && !los(px,py,P.x,P.y)) continue;
    if(d > bestD){ bestD=d; best={x:px,y:py}; }
  }
  if(best) return best;
  if(needLOS && !depth) return freeSpot(minDist, false, 1);
  return {x: W/2, y: T*2.5};
}

/* 生成点：优先用指定边（突袭=同一侧、围城=四角轮转、狙击=远距离），
   该侧连续找不到时用 k>=35 逐次放开到四边随机，避免整波敌人挤在玩家身边 */
function spawnPoint(pref, far){
  const minD = far ? 300 : 190;
  for(let k=0;k<70;k++){
    const side = (pref==null || k>=35) ? rndi(0,4) : pref;
    let gx,gy;
    if(side===0){ gx=rndi(2,GW-2); gy=rndi(2,4); }
    else if(side===1){ gx=rndi(2,GW-2); gy=rndi(GH-5,GH-3); }
    else if(side===2){ gx=rndi(2,4);   gy=rndi(2,GH-2); }
    else { gx=rndi(GW-5,GW-3);         gy=rndi(2,GH-2); }
    const t=tileIdx(gx,gy);
    if(t===BRICK||t===STEEL||t===WATER) continue;
    const px=gx*T+T/2, py=gy*T+T/2;
    if(Math.hypot(px-P.x,py-P.y) < minD) continue;
    return {x:px,y:py};
  }
  return freeSpot(far?220:120);
}

function nextWave(){
  evtBuffRevert();                   // v47 波间事件：上一波「整备强化」先回退（applied=true → 撤销）
  S.wave++;
  if(S.kind==='endless' && S.wave > V48_ENDLESS_WAVE_MAX){ S.wave = V48_ENDLESS_WAVE_MAX; v48EndlessFinish(); return; }   // v48 无尽：越界即封顶结算
  evtBuffApply();                    // v47 波间事件：本波到期的「整备强化」生效（applied 防重复/防叠）
  S.noKillT = 0; S.stall = 0; S.waveT = 0;
  S.theme = Math.floor((S.wave-1)/5) % THEMES.length;
  const wt = v48WaveTypeFor(S.wave);            // v48：drop_ops 把突袭波换成空降（普通局 === waveTypeFor）
  S.waveType = wt;
  genMap();
  {
    const cx=(P.x/T)|0, cy=(P.y/T)|0;
    for(let y=cy-2;y<=cy+2;y++) for(let x=cx-2;x<=cx+2;x++){
      if(x>0&&y>0&&x<GW-1&&y<GH-1) setTile(x,y,0);
    }
  }
  bullets=[];
  bossZones=[];
  spawnQ=[];
  const WT = WAVE_TYPES[wt];
  const hm = heatMods();                        // v47：本局 Heat 累计修正（Heat 0 全为恒等元）
  const wm = WT.boss ? hm.fortressCnt : WT.mult;   // v47 H10：要塞波随从系数 0.60→0.80（Heat 0 时 0.60 === WT.mult）
  let n = Math.round((3 + Math.ceil(S.wave*0.95)) * wm * diffNow().cnt);
  if(S.wave <= 3) n -= 1;                       // 前期保底
  // 后期压力：波次数上限从 18 逐步放宽到 26，避免高波次被 18 只上限锁死；v47 H2：每 2 点 Heat 上限 +1
  let maxN = (S.wave >= 30 ? 26 : (S.wave >= 20 ? 22 : 18)) + hm.maxNAdd;
  if(WT.boss && v48Mod('no_boss_tide')){ n = Math.round(n*1.5); maxN += 4; }   // v48 无主之潮：要塞波不要 BOSS（常规构成 ×1.5，上限 +4；照设计稿 n=Math.round(n*1.5)）
  if(S.kind==='endless' && v48EndlessL(S.wave) > 0){ maxN = Math.min(30, maxN + 4); n += v48EndlessCntAdd(S.wave); }   // v48 无尽深潜：数量/上限
  n = clamp(n, 2, maxN);
  const rushSide = rndi(0,4);
  const types = ['grunt','fast','sniper','heavy'];
  for(let i=0;i<n;i++){
    let r = grnd(), acc = 0, type = 'grunt';
    for(let j=0;j<4;j++){ acc += WT.mix[j]; if(r <= acc){ type = types[j]; break; } }
    let side = null;
    if(WT.side) side = rushSide;
    else if(WT.corners) side = i % 4;
    spawnQ.push({ type:type, t: 0.9 + i*0.5 + rnd(0,0.35), side:side, far:!!WT.far });
  }
  const baseN = spawnQ.length;                  // v47：只标注本波常规敌人（BOSS push 之前抓取，不干扰后续追加条目）
  if(wt === 'drop') for(const q of spawnQ) q.drop = true;   // v48 空降潮：入场走场内空位（仅 drop 波）
  if(WT.boss && !v48Mod('no_boss_tide')) spawnQ.push({ type:'boss', t:1.4, side:rushSide });
  v47AnnotateSpawnQ(spawnQ, baseN);             // v47 H3/H9：精英保底（确定性轮换）+ H9 BOSS 护卫（Heat 0 直接返回）
  v48AnnotateSpawnQ(spawnQ, baseN);             // v48 elite_watch：每 6 个常规敌人 1 个词缀（不耗 grnd；无词缀直接返回）
  // v47.1 精英悬赏：目标波多来 1 台带护盾的精英重装（armed → active；retryWave 重开同波时 active 也再次压入）
  if(S.bounty && S.bounty.wave === S.wave && (S.bounty.state === 'armed' || S.bounty.state === 'active')){
    spawnQ.push({ type:'heavy', affix:'shield', elite:true, t:2.2 });
    S.bounty.state = 'active';
  }

  padRoot(PENTA[(S.wave-1) % PENTA.length]);
  if(P.regen>0) P.hp = Math.min(P.maxhp, P.hp + P.regen);
  if(P.hullPassive===1 && P.hp===1 && P.maxhp>1) P.hp=2;   // v47 车体·炉心 余温：每波开始若生命为 1 则回 1 点
  S.banner = 'WAVE ' + S.wave + '  ' + tr(WT.n) + ' · ' + tr(THEMES[S.theme].n);
  S.bannerT = 1.5;
  S.mode='play';
  if(v48Mod('tight_draft')) S.v48Reroll = { w: S.wave, n: 0 };   // v48 紧缩草案：每波重置「换一批」计数
  if(S.wave>1) SFX.wave();
  saveRun();
  v46CheckAch();                     // v46 成就：到达波次 / 得分 / 卡牌
}

function checkWave(){
  if(S.mode!=='play') return;
  if(spawnQ.length===0 && enemies.length===0){
    if(S.kind==='endless' && S.wave >= V48_ENDLESS_WAVE_MAX){ v48EndlessFinish(); return; }   // v48 无尽 200 波封顶
    if(S.kind==='bossrush') S.brReward = 2;    // v48 Boss Rush：清场（含随从）→ 过波奖励草稿
    // v47.1 精英悬赏：本波清空但精英未击杀 → 悬赏失败（押金不退，不额外给抽卡）
    if(S.bounty && S.bounty.state === 'active'){
      S.bounty.state = 'failed';
      S.banner = tr(V47E_TXT.eliteFail); S.bannerT = 1.3;
    }
    S.mode='cards';
    v46AchUnlock('first_clear');     // v46 成就：首次清波
    // 每 10 波是「要塞」BOSS 波，通关后奖励 3 次选卡；普通波 1 次
    S.runPicks = (S.kind==='bossrush') ? 1 : (picksForWave(S.wave) + (S.bonusPicks || 0));   // v47.1：击杀悬赏精英的额外抽卡并入本波；v48 连战每次清场固定 1 次三选一
    S.bonusPicks = 0;
    S.runPickShown = 0;
    cards = pickCards();
    if(v48Mod('iron_skin')) S.score += 150;    // v48 薄甲：每清一波 +150 分
    SFX.clear();
    if(heatMods().regen && S.wave % 3 === 0 && P.hp < P.maxhp) P.hp++;   // v47 H7 焦土：取消每 3 波清波回血
    tutOnCardsEntered();
    saveRun();
  }
}
