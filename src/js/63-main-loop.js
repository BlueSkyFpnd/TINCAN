/* ---------- 循环 ---------- */
let last=0;
function frame(t){
  requestAnimationFrame(frame);
  if(!last){ last=t; return; }
  let dt=(t-last)/1000; last=t;
  if(!(dt>0)) dt=0;          // 时间回拨保护
  if(dt>0.1) dt=0.1;
  if(typeof v491CamTick === 'function') v491CamTick(dt);   // v49.1：自由视角（Q/E/R/T 连续操控 + 首用提示 + 收尾 refreshView）
  updateCamDamping(dt);
  musicUpdate(dt);
  /* v49.1.1：看板底面展示模式冻结对局（不推进 update，不记成绩）；镜头阻尼/绘制继续 */
  if(!(typeof v491ShowcaseActive === 'function' && v491ShowcaseActive())) update(dt);
  draw();
}
fit();
rebuildFilters();
v492BootCompat = false;   // v49.2：启动兼容结束——此后视觉随机全部走私有的 _grndVis，不推进玩法随机流
requestAnimationFrame(frame);

/* 调试/分享用：?auto=1 直接开局，?auto=1&wave=12 从第 12 波开始 */
try{
  const q = new URLSearchParams(location.search);
  if(q.get('auto') || q.get('demo') || q.get('perf')){
    OPT.tutorialDone = true;
    if(OPT.tutorial) OPT.tutorial.done = true;
  }
  /* ?gl=1 / ?renderer=gl 启用 Three.js WebGL 渲染；?gl=0 强制 Canvas2D */
  {
    const glq = q.get('gl') || q.get('renderer');
    if(glq === '1' || glq === 'gl' || glq === 'webgl' || glq === '3d'){ if(!enableGL()) RENDER_GL = false; }
    else if(glq === '0' || glq === '2d'){ disableGL(); }
    else if(OPT.gl === false){ disableGL(); }
    else { if(!enableGL()) RENDER_GL = false; }   // v39 起默认优先 WebGL，失败/被关闭时回退 Canvas2D
  }
  if(q.get('tut')){
    OPT.tutorial = tutNew(false, false);
    OPT.tutorialDone = false;
    TUT.active = false; TUT.replay = false; TUT.step = 0; REPLAY_TUT = false;
  }
  {
    const ql = q.get('qlt');
    if(ql !== null && ql !== '' && !isNaN(+ql)) OPT.perf = Math.max(0, Math.min(2, Math.round(+ql)));
  }
  /* v47：?unlock=asc|meta|all、?heat=N —— 仅本次加载的内存覆盖（V47_MEM_ONLY：不写盘） */
  {
    const uq = q.get('unlock');
    if(uq === 'asc' || uq === 'meta' || uq === 'all') V47_MEM_ONLY = true;
    if(uq === 'asc' || uq === 'all') ASC.unlocked = 1;
    if(uq === 'meta' || uq === 'all'){ for(const it of V47_SHOP) META.owned[it.id] = 1; }
    const hq = q.get('heat');
    if(hq !== null && hq !== '' && isFinite(+hq)){
      V47_MEM_ONLY = true;
      const hv = Math.max(0, Math.min(V47_HEATMAX, Math.floor(+hq)));
      if(hv > 0){ ASC.unlocked = 1; ASC.sel = hv; }
      else if(ASC.unlocked) ASC.sel = 0;
    }
  }
  if(q.get('demo')){
    demo = true;
    const wv = parseInt(q.get('wave')||'1', 10) || 1;
    S.sel = wv;
    startGame(wv);
  } else if(q.get('auto')){
    const wv = parseInt(q.get('wave')||'1', 10) || 1;
    S.sel = wv;
    startGame(wv);
  }
  /* ?tilt=度 / ?yaw=度 覆盖视角（调试/截图用） */
  {
    const tq = parseFloat(q.get('tilt'));
    if(!isNaN(tq)){ OPT.tilt = camNormTilt(tq); applyTilt(OPT.tilt); fit(); }
    const yq = parseFloat(q.get('yaw'));
    if(!isNaN(yq)){ OPT.yaw = yq; applyYaw(yq); fit(); }
  }
  /* ?ff=N 快进 N 帧（调试/截图用，1 帧 = 1/60 秒） */
  if(S.mode==='play'){
    const ff = Math.min(1500, parseInt(q.get('ff')||'0', 10) || 0);
    for(let i=0;i<ff;i++){ update(1/60); if(S.mode!=='play') break; }
  }
  /* ?perf=N 渲染 N 帧并报告平均耗时（调试用） */
  if(q.get('perf')){
    const n = Math.min(600, parseInt(q.get('perf'), 10) || 200);
    startGame(parseInt(q.get('wave')||'1', 10) || 1);
    for(let i=0;i<60;i++) update(1/60);
    let walls = 0;
    for(let i=0;i<grid.length;i++){ const v=grid[i]; if(v===BRICK||v===STEEL) walls++; }
    const t0 = performance.now();
    for(let i=0;i<n;i++){ update(1/60); draw(); }
    const ms = (performance.now() - t0) / n;
    document.title = 'PERF n='+n+' avg='+ms.toFixed(2)+'ms ~'+(1000/ms).toFixed(0)+'fps grid='+GW+'x'+GH+' walls='+walls;
  }
}catch(e){}
document.addEventListener('visibilitychange', ()=>{
  last = 0;
  if(document.hidden){
    if(tutorialStep >= 0 || TUT.active){
      // 教程/教练持有界面时不让失焦抢成暂停菜单；普通战斗仍照旧自动暂停。
      resumeTutorialOnReturn = true;
    } else if(S.mode==='play' && !paused){ paused = true; }
    saveRun();
  } else if(resumeTutorialOnReturn){
    resumeTutorialOnReturn = false;
  }
});
window.addEventListener('pagehide', ()=>{ saveRun(); });
window.addEventListener('beforeunload', ()=>{ saveRun(); });

/* 装到桌面后从图标启动 = 全屏、无地址栏 */
try{
  if('serviceWorker' in navigator && location.protocol !== 'file:'){
    navigator.serviceWorker.register('sw.js').catch(()=>{});
  }
}catch(e){}
