/* ---------- 主更新 ---------- */
function update(dt){
  pollGamepad();   // v47.2：每帧轮询手柄（无手柄时安全清空；不消耗 RNG、不改键鼠/触屏状态）
  if(PORTRAIT) return;
  if(paused){ engineLevel(0); padLevel(0.007); return; }
  if(tutorialStep >= 0){ engineLevel(0); padLevel(0.007); return; }
  hintTick(dt);
  if(S.mode==='cards' && (!cards || cards.length===0)) cards = pickCards();
  padLevel(S.mode==='play' ? 0.022 : 0.011);
  S.t += dt;
  if(S.kind==='bossrush' && S.mode==='play') S.brT += dt;   // v48 连战计时：真实 dt（hitstop 前，慢放不扣时）
  if(S.kind==='endless' && S.score > 999999999) S.score = 999999999;   // v48 无尽：分数硬顶
  saveT -= dt;
  if(saveT <= 0){ saveRun(); saveT = 2.0; }
  if(S.comboT>0){ S.comboT-=dt; if(S.comboT<=0) S.combo=0; }
  if(S.bannerT>0) S.bannerT-=dt;
  // 横幅入场动画计时
  if(S.bannerT > lastBannerT + 0.001) bannerAge = 0;
  else if(S.bannerT > 0) bannerAge += dt;
  lastBannerT = S.bannerT;
  // 选卡入场动画计时（换一批/进入选卡都会重置）
  if(S.mode==='cards' && cards && cards.length){
    const ck = cards.map(c => c.id || '').join(',');
    if(ck !== lastCardKey){ lastCardKey = ck; cardAge = 0; }
    cardAge += dt;
  } else { lastCardKey = ''; cardAge = 0; }
  for(let i=pops.length-1;i>=0;i--){ pops[i].life-=dt; pops[i].y-=52*dt; if(pops[i].life<=0) pops.splice(i,1); }

  if(hitstop>0){ hitstop-=dt; dt*=0.08; }

  shakeMag *= Math.exp(-dt*9);
  sx = rnd(-1,1)*shakeMag; sy = rnd(-1,1)*shakeMag;
  if(flashA>0) flashA -= dt*2.2;
  if(chroma>0) chroma -= dt*3;

  if(demo) demoUpdate(dt);
  if(S.mode==='play'){
    updatePlayer(dt);
    flowT -= dt;
    if(flowDirty || flowT <= 0 || !flowDirX || flowDirX.length !== GW*GH){
      buildFlowField(); flowDirty=false; flowT=0.3;
    }
    updateEnemies(dt);
    stepBullets(dt);
    updateBossZones(dt);
    for(let i=spawnQ.length-1;i>=0;i--){
      spawnQ[i].t -= dt;
      if(spawnQ[i].t<=0){
        const q=spawnQ[i];
        const p=q.drop ? v48DropSpot() : spawnPoint(q.side, q.far);   // v48 空降潮：场内空位落点（普通局同原路径）
        const en = makeEnemy(q.type, p.x, p.y, q.affix);   // v47：透传 spawnQ 词缀（H3/H9 精英保底、H9 BOSS 护卫；不传才 rollAffix）
        if(q.elite){                                       // v47.1 精英悬赏：精英重装（HP×1.6、得分×2，护盾由 affix='shield' 自动生成）
          en.elite = true; en.hp *= 1.6; en.maxhp = en.hp; en.score *= 2;
          ring(en.x, en.y, (ART.tok && ART.tok.enemyAlert) || '#FF4D5E', 12, 90, 0.5);   // 悬赏警报色入场环
        }
        if(q.add) en.add = true;                           // v47.1 荒野：头狼唤群跟班（计入存活上限 4，随 enemies 入档）
        enemies.push(en);
        tryHintForEnemy(en);
        spawnQ.splice(i,1);
      }
    }
    S.waveT = (S.waveT||0) + dt;
    if(S.waveT > 80 && (enemies.length > 0 || spawnQ.length > 0)){
      if(S.bounty && S.bounty.state === 'active') S.bounty.state = 'failed';   // v47.1：超时强制清场不算击杀（先置 failed 再逐个 killEnemy）
      for(const e of enemies.slice()){ explode(e.x, e.y, 1.3, '#ffb060'); killEnemy(e); }
      spawnQ.length = 0;
      S.waveT = 0; S.stall = 0;
      S.banner = 'CLEARED'; S.bannerT = 1.1;
    }
    // 卡关保护：长时间没有任何击杀，就把敌人重新投放到能打到的地方
    S.noKillT = (S.noKillT||0) + dt;
    if(S.noKillT > 18 && enemies.length > 0){
      S.noKillT = 0;
      S.stall = (S.stall||0) + 1;
      if(S.stall >= 3){
        // 连续三次都清不掉，直接肃清，避免无限拖局
        if(S.bounty && S.bounty.state === 'active') S.bounty.state = 'failed';   // v47.1：卡关强制清场不算击杀
        for(const e of enemies.slice()){
          explode(e.x, e.y, 1.2, '#ffb060');
          killEnemy(e);
        }
        S.stall = 0;
        S.banner = 'CLEARED'; S.bannerT = 1.0;
      } else {
        for(const e of enemies){
          const p2 = freeSpot(150, true);
          ring(e.x,e.y,'#b473e6',6,50,0.35);
          e.x = p2.x; e.y = p2.y; e.vx = 0; e.vy = 0; e.spawn = 0.4;
          e.stuck = 0; e.thinkT = 0;
        }
      }
    }
    checkWave();
  }
  computeView(dt);
  if(spawnLater.length){
    for(const q of spawnLater){
      const en = makeEnemy(q.type, q.x, q.y, q.affix);
      en.spawn = 0.25; en.hp = Math.max(1, en.hp*0.42); en.maxhp = en.hp;
      en.size = 0.65;
      enemies.push(en);
    }
    spawnLater.length = 0;
  }
  updateParts(dt);
  updateLights(dt);
  for(let i=ghosts.length-1;i>=0;i--){ ghosts[i].life -= dt; if(ghosts[i].life<=0) ghosts.splice(i,1); }
  if(S.mode!=='play') engineLevel(0);
}
