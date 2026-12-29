// Stretch① muzzle 探针（对 v2e 基线与 muzzle v1 同口径）：受控玩家单枚 f1..f4、贴脚+explode、多敌+BOSS、暗/亮主题、预算矩阵/饱和/live fire。
// 用法：node reports/v441/fx/tools/fx-muzzle-probe.mjs --file=tmp/v441_muzzle_run/fx_muzzle_v1.html --tag=v1
import fs from 'node:fs';
import path from 'node:path';
import { openGame, step, shot, ROOT } from '../reports/v44/fx/tools/fx-harness.mjs';
const args = {}; for (const a of process.argv.slice(2)) { if (!a.startsWith('--')) continue; const s = a.slice(2); const i = s.indexOf('='); if (i >= 0) args[s.slice(0, i)] = s.slice(i + 1); else args[s] = true; }
const file = args.file || 'tmp/v441_muzzle_run/fx_muzzle_v1.html';
const tag = args.tag || 'v1';
const Q = { auto: 1, wave: 7, ff: 0, qlt: 2, gl: 1, zoom: 1.4, tilt: 33, yaw: 0, seed: 43, art: 'rustforge' };
const OUT = { schema: 'tincan-v441-fx-muzzle-probe-v1', generatedAt: new Date().toISOString(), file, tag, viewport: { w: 2560, h: 1600, dpr: 1 }, sessions: {} };
const SHOTS = `reports/v441/qa/muzzle_shots_${tag}`; fs.mkdirSync(path.join(ROOT, SHOTS), { recursive: true });
const ST = `(() => { try { const F=GL&&GL.fx; if(!F) return {error:'no FX'}; const R=GL.renderer.info.render; const M=F.muzzles||[]; const act=M.filter(m=>m.until>S.t).length; return { t:+S.t.toFixed(4), mode:S.mode, wave:S.wave, theme:S.theme, calls:R.calls, tris:R.triangles, active:act, peak:F.muzzlePeak??null, spawns:F.muzzleSpawns??null, overwritten:F.muzzleOverwritten??null, meshCount:F.muzzleMesh?F.muzzleMesh.count:null, meshVisible:F.muzzleMesh?F.muzzleMesh.visible:null, instanced:!!F.muzzleMesh, textures:GL.renderer.info.memory.textures, geometries:GL.renderer.info.memory.geometries, programs:GL.renderer.info.programs?GL.renderer.info.programs.length:null, glErr:GL.renderer.getContext().getError(), fxPartsAdd:F.parts.filter(p=>p.add).length, fxPartsAlpha:F.parts.filter(p=>!p.add).length, glowLights:(typeof lights!=='undefined')?lights.length:-1 }; } catch(e){ return {error:String(e)}; } })()`;
const CLEAR = `(() => { try{ enemies.length=0; spawnQ.length=0; spawnLater.length=0; bullets.length=0; parts.length=0; lights.length=0; mouse.down=false; const _d=makeEnemy('grunt', P.x+330, P.y-260, 'none'); _d.spawn=0; _d.spd=0; _d.cd=99; _d.rateMul=0; enemies.push(_d); }catch(e){} return true; })()`;
const snap = async (g, name, cropName = null) => { const st = await g.browser.ev(ST); let s = null; if (name) { s = await shot(g, `${SHOTS}/${name}.png`); } return { st, shot: s }; };
const timedStep = async (g) => await g.browser.ev(`(() => { const t0=performance.now(); window.__raf.step(1000/60); return +(performance.now()-t0).toFixed(2); })()`);

// ---- A. furnace controlled: solo player f1..f4, onplayer+explode, multi(4 enemies+boss), budget ----
{
  const g = await openGame({ file, query: Q });
  const S = OUT.sessions.furnace = {};
  try {
    await step(g, 130);
    await g.browser.ev(CLEAR);
    S.idle0 = await snap(g, 'furnace_idle');
    S.playerInfo = await g.browser.ev(`(() => ({ P:{x:+P.x.toFixed(1),y:+P.y.toFixed(1),tang:+P.tang.toFixed(3)}, scr: glProjectDevice(P.x, P.y, 14) }))()`);
    S.idleStepMs = await timedStep(g);
    S.preTriggerState = await g.browser.ev(ST);
    // single player muzzle (render-only trigger, same as actual muzzleSmoke→glFxOnMuzzle)
    await g.browser.ev(`(() => { glFxOnMuzzle(P.x, P.y, P.tang, 1); return true; })()`);
    S.solo = []; S.soloStepMs = [];
    for (let f = 1; f <= 4; f++) { const ms = await timedStep(g); S.soloStepMs.push(ms); S.solo.push(await snap(g, `player_f${f}`)); }
    await step(g, 4); S.afterSolo = await g.browser.ev(ST);
    // multi: 4 regular enemies + boss
    S.multiSpots = await g.browser.ev(`(() => { const set=[[P.x-365,P.y-100,1],[P.x+280,P.y-70,1],[P.x-204,P.y-100,1],[P.x+188,P.y-82,1]]; const out=[]; for(const a of set){ const ang=Math.atan2(P.y-a[1], P.x-a[0]); glFxOnMuzzle(a[0],a[1],ang,a[2]); const ex=a[0]+Math.cos(ang)*26*a[2], ey=a[1]+Math.sin(ang)*26*a[2]; out.push({x:a[0],y:a[1],size:a[2],kind:'regular',scr:glProjectDevice(ex,ey,14.2)}); } const bx=P.x-180, by=P.y-80, bang=0, bsz=1.7; glFxOnMuzzle(bx,by,bang,bsz); out.push({x:bx,y:by,size:bsz,kind:'boss',scr:glProjectDevice(bx+Math.cos(bang)*26*bsz,by+Math.sin(bang)*26*bsz,14.2)}); return out; })()`);
    S.multi = [];
    S.multiStepMs = [];
    for (let f = 1; f <= 3; f++) { const ms = await timedStep(g); S.multiStepMs.push(ms); S.multi.push(await snap(g, `multi_f${f}`)); }
    await step(g, 8); await g.browser.ev(CLEAR); await step(g, 1);
    // budget matrix: idle / N=1,2,4,8 / saturation16
    S.budget = {};
    S.budget.idle = (await snap(g, null)).st;
    const posFor = (i) => { const dx=[-360,340,-280,380,0,220,-220,300][i%8], dy=[-300,-280,-150,-130,-360,-220,-250,-80][i%8]; return [P.x+dx,P.y+dy]; };
    for (const N of [1,2,4,8]) {
      await g.browser.ev(CLEAR); await step(g, 1);
      await g.browser.ev(`(() => { const N=${N}; for(let i=0;i<N;i++){ let x=P.x,y=P.y,a=P.tang; if(i>0||N>1){ const dx=[-360,340,-280,380,0,220,-220,300][i%8], dy=[-300,-280,-150,-130,-360,-220,-250,-80][i%8]; x=P.x+dx; y=P.y+dy; a=Math.atan2(P.y-y,P.x-x); if(i>0 && N<=8){ const sz=(i===7?1.7:1); glFxOnMuzzle(x,y,a,sz); continue; } } glFxOnMuzzle(x,y,a,1); } return true; })()`);
      await step(g, 1); const st = (await snap(g, null)).st; S.budget['N' + N] = st;
      await step(g, 8);
    }
    await g.browser.ev(CLEAR); await step(g, 1);
    await g.browser.ev(`(() => { for(let i=0;i<16;i++){ const dx=[-360,340,-280,380,0,220,-220,300][i%8], dy=[-300,-280,-150,-130,-360,-220,-250,-80][i%8]; const x=P.x+dx,y=P.y+dy; glFxOnMuzzle(x,y,Math.atan2(P.y-y,P.x-x),(i%5===0?1.7:1)); } return true; })()`);
    await step(g, 1); S.budget.saturation16 = (await snap(g, 'saturation16')).st;
    await step(g, 8); await g.browser.ev(CLEAR); await step(g, 1);
    // combo: explosion + 8 muzzles
    await g.browser.ev(`(() => { explode(P.x+100,P.y-140,1.3,'#ffb060'); for(let i=0;i<8;i++){ const dx=[-360,340,-280,380,0,220,-220,300][i%8], dy=[-300,-280,-150,-130,-360,-220,-250,-80][i%8]; const x=P.x+dx,y=P.y+dy; glFxOnMuzzle(x,y,Math.atan2(P.y-y,P.x-x),(i===7?1.7:1)); } return true; })()`);
    await step(g, 1); S.budget.comboExpl8 = (await snap(g, 'combo_expl8')).st;
    await step(g, 10); await g.browser.ev(CLEAR); await step(g, 1);
    // real firing 24 frames (mouse down), include casings / pAdd flash / pAlp muzzle smoke
    await g.browser.ev(`(() => { mouse.down=true; return true; })()`);
    const fireFrames = []; let peak = { calls: -1, tris: -1, frame: -1 };
    for (let f = 1; f <= 24; f++) { await step(g, 1); const st = await g.browser.ev(ST); fireFrames.push(st); if (st.calls > peak.calls) peak = { calls: st.calls, tris: st.tris, frame: f, active: st.active }; if (f === 2) await shot(g, `${SHOTS}/realfire_f2.png`); if (f === 3) await shot(g, `${SHOTS}/realfire_f3.png`); }
    await g.browser.ev(`(() => { mouse.down=false; return true; })()`);
    S.realFire = { peak, frames: fireFrames, last: fireFrames[fireFrames.length - 1] };
    S.errors = g.errors.slice(); S.warns = g.warns.slice(0, 5);
  } catch (e) { S.error = String(e && e.stack || e); S.errors = g.errors.slice(); }
  await g.close();
}
// ---- B. dark swamp (wave12) & bright sandstone (wave25) player muzzle f1/f2 ----
// ---- A2. fresh furnace page: on-player + explode (avoid earlier FX.parts residue) ----
{
  const g = await openGame({ file, query: Q });
  const S = OUT.sessions.onplayer = {};
  try {
    await step(g, 130); await g.browser.ev(CLEAR); await step(g, 1);
    S.idle = (await g.browser.ev(ST));
    await g.browser.ev(`(() => { explode(P.x, P.y, 1.15, '#ffb060'); glFxOnMuzzle(P.x, P.y, P.tang, 1); return true; })()`);
    S.frames = [];
    for (let f = 1; f <= 3; f++) { await step(g, 1); S.frames.push(await snap(g, `onplayer_f${f}`)); }
    S.errors = g.errors.slice(); S.warns = g.warns.slice(0, 5);
  } catch (e) { S.error = String(e && e.stack || e); S.errors = g.errors.slice(); }
  await g.close();
}
for (const [name, wave] of [['swamp', 12], ['sandstone', 25]]) {
  const g = await openGame({ file, query: { ...Q, wave } });
  const S = OUT.sessions[name] = {};
  try {
    await step(g, 130); await g.browser.ev(CLEAR); await step(g, 1);
    S.before = await g.browser.ev(ST);
    S.playerInfo = await g.browser.ev(`(() => ({ P:{x:+P.x.toFixed(1),y:+P.y.toFixed(1),tang:+P.tang.toFixed(3)}, scr: glProjectDevice(P.x, P.y, 14) }))()`);
    await g.browser.ev(`(() => { glFxOnMuzzle(P.x, P.y, P.tang, 1); return true; })()`);
    S.frames = [];
    for (let f = 1; f <= 3; f++) { await step(g, 1); S.frames.push(await snap(g, `${name}_f${f}`)); }
    S.errors = g.errors.slice(); S.warns = g.warns.slice(0, 5);
  } catch (e) { S.error = String(e && e.stack || e); S.errors = g.errors.slice(); }
  await g.close();
}
// ---- C. live demo (AI 自然移动/开火/敌群) ----
{
  const g = await openGame({ file, query: { wave: 7, ff: 0, qlt: 2, gl: 1, zoom: 1.4, tilt: 33, yaw: 0, seed: 43, art: 'rustforge', demo: 1 } });
  const S = OUT.sessions.live = { frames: [] };
  try {
    await step(g, 130);
    let peakCalls = -1, peakTris = -1, maxActive = 0, shots = 0, multiShot = false;
    for (let f = 1; f <= 300; f++) {
      await step(g, 1);
      const st = await g.browser.ev(ST);
      const en = await g.browser.ev(`(() => ({enemies: enemies.length, bullets: bullets.length, trailActive: GL.fx&&GL.fx.trail?GL.fx.trail.active:0, casingsActive: GL.fx&&GL.fx.casings?GL.fx.casings.active:0}))()`);
      const rec = { f, t: st.t, calls: st.calls, tris: st.tris, active: st.active, mode: st.mode, ...en };
      S.frames.push(rec);
      if (st.calls > peakCalls) { peakCalls = st.calls; peakTris = st.tris; }
      if (st.active > maxActive) maxActive = st.active;
      if (st.active > 0 && shots < 2) { await shot(g, `${SHOTS}/live_fire_f${f}.png`); shots++; }
      if (st.active >= 2 && !multiShot) { await shot(g, `${SHOTS}/live_multi_f${f}.png`); multiShot = true; }
      if (f >= 240 && multiShot && shots >= 2) break;
    }
    S.summary = { peakCalls, peakTris, maxActive, shots, multiShot, framesRun: S.frames.length, last: S.frames[S.frames.length - 1] };
    S.errors = g.errors.slice(); S.warns = g.warns.slice(0, 5);
  } catch (e) { S.error = String(e && e.stack || e); S.errors = g.errors.slice(); }
  await g.close();
}
fs.writeFileSync(path.join(ROOT, `reports/v441/qa/muzzle_sentinel_probe_${tag}.json`), JSON.stringify(OUT, null, 1));
console.log('wrote', `reports/v441/qa/muzzle_sentinel_probe_${tag}.json`);
function sumSolo(S) { return S.solo ? S.solo.map((x) => x.st && `${x.st.t}:calls=${x.st.calls},tris=${x.st.tris},active=${x.st.active},mesh=${x.st.meshCount},inst=${x.st.instanced}`) : []; }
console.log('idle', JSON.stringify(OUT.sessions.furnace.idle0 && OUT.sessions.furnace.idle0.st));
console.log('solo', sumSolo(OUT.sessions.furnace));
console.log('onplayer', JSON.stringify((OUT.sessions.onplayer.frames || []).map((x) => x.st && { t: x.st.t, calls: x.st.calls, tris: x.st.tris, active: x.st.active })));
console.log('multi', JSON.stringify((OUT.sessions.furnace.multi || []).map((x) => x.st && { t: x.st.t, calls: x.st.calls, tris: x.st.tris, active: x.st.active })));
console.log('budget', JSON.stringify(OUT.sessions.furnace.budget));
console.log('realfire', JSON.stringify(OUT.sessions.furnace.realFire && OUT.sessions.furnace.realFire.peak));
console.log('themes', JSON.stringify(Object.fromEntries(['swamp', 'sandstone'].map((n) => [n, { before: OUT.sessions[n].before, frames: (OUT.sessions[n].frames || []).map((x) => x.st && { t: x.st.t, theme: x.st.theme, calls: x.st.calls, tris: x.st.tris, active: x.st.active }) }]))));
console.log('errors', JSON.stringify({ furnace: OUT.sessions.furnace.errors, swamp: OUT.sessions.swamp.errors, sandstone: OUT.sessions.sandstone.errors }));
console.log('live', JSON.stringify(OUT.sessions.live.summary), 'errors', JSON.stringify(OUT.sessions.live.errors));

