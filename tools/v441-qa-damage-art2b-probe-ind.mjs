// TINCAN v44.1 stretch② damage_smoke v1 探针（自测；不是独立签）
// 结果：reports/v441/fx/raw/damage_art2_probe.json + shots/damage_v1/*
import fs from 'node:fs';
import { openGame, step, shot, ROOT } from '../reports/v44/fx/tools/fx-harness.mjs';
const file = 'tmp/v441_muzzle_run/fx_damage_smoke_v1art2b.html';
const SHOTS = 'reports/v441/qa/damage_art2b_sentinel_shots';
fs.mkdirSync(`${ROOT}/${SHOTS}`, { recursive: true });
fs.mkdirSync(`${ROOT}/reports/v441/fx/raw`, { recursive: true });
const Q = (wave) => ({ auto: 1, wave, ff: 0, qlt: 2, gl: 1, zoom: 1.4, tilt: 33, yaw: 0, seed: 43, art: 'rustforge' });
const OUT = { schema: 'tincan-v441-fx-damage-probe-v1', file, generatedAt: new Date().toISOString(), sessions: {} };

// ---- 页面内诊断与受控夹具 ----
const SETUP = `(() => {
  enemies.length=0; spawnQ.length=0; spawnLater.length=0; bullets.length=0; parts.length=0; lights.length=0; mouse.down=false;
  P.vx=0; P.vy=0; try{ dustT=9999; }catch(e){} const F=GL.fx; F.parts.length=0; F.dustT=999;
  try{ updateEnemy=function(){}; }catch(e){}
  window.__base=(n)=>{ for(let i=parts.length-1;i>=0;i--){ if(parts[i]._dbgBase) parts.splice(i,1); } for(let i=0;i<n;i++){ parts.push({_dbgBase:true,t:'smoke',x:-950-i*2,y:-950,vx:0,vy:0,life:90,max:100,col:'#4a4258',size:5}); } F.parts.length=0; F.dustT=999; P.vx=0; P.vy=0; };
  window.__tick=(n)=>{ for(let i=0;i<n;i++){ for(let k=parts.length-1;k>=0;k--){ if(!parts[k]._dbgBase) parts.splice(k,1); } for(const p of parts){ if(p._dbgBase){ p.life=90; p.max=100; } } P.vx=0; P.vy=0; mouse.down=false; try{ dustT=9999; }catch(e){} F.dustT=999; F.parts.length=0; window.__raf.step(1000/60); } };
  window.__mkEnemy=(type,dx,dy,ang,affix)=>{ const e=makeEnemy(type,P.x+dx,P.y+dy,affix||'none'); e.spawn=0; e.spd=0; e.cd=999; e.rateMul=0; if(ang===null||ang===undefined){ e.ang=Math.atan2(P.y-(P.y+dy),P.x-(P.x+dx)); } else { e.ang=ang; } e.tang=e.ang; enemies.push(e); return e; };
  window.__clearEnemies=()=>{ enemies.length=0; };
  window.__hashF=(arr,nFloats)=>{ const u=new Uint8Array(arr.buffer,arr.byteOffset,Math.max(0,nFloats*4)); let h=2166136261; for(let i=0;i<u.length;i++){ h^=u[i]; h=Math.imul(h,16777619); } return (h>>>0).toString(16).padStart(8,'0'); };
  window.__resetDmg=()=>{ const ds=F.dmgSmoke; if(!ds) return false; for(const w of ds.pool){ w.active=false; w.owner=null; } ds.active=0; ds.written=0; ds.peak=0; ds.peakDrawn=0; ds.spawned=0; ds.overwritten=0; ds.expired=0; ds.suppressedNoBase=0; ds.suppressedFrames=0; ds.truncatedTail=0; ds.deferredOwnerCap=0; ds.obs=new WeakMap(); ds.frames=0; return true; };
  window.__snap=()=>{ const f=F, ds=f.dmgSmoke, p=f.pAlp, ga=p.geometry.attributes, pa=f.pAdd, gpa=pa.geometry.attributes; const cb=f.counts.base|0, cd=f.counts.dmg|0, ca=f.counts.add|0; const c=GL.renderer.info.render; let ownMax=0; for(let i=0;i<(ds?ds.pool.length:0);i++){ const w=ds.pool[i]; if(!w.active) continue; } if(ds){ const cnt=new Map(); for(let i=0;i<ds.pool.length;i++){ const w=ds.pool[i]; if(!w.active) continue; const n=(cnt.get(w.owner)||0)+1; cnt.set(w.owner,n); if(n>ownMax) ownMax=n; } } return { t:+S.t.toFixed(4), mode:S.mode, calls:c.calls, tris:c.triangles, pAlpCount:p?p.count:-1, pAddCount:pa?pa.count:-1, base:cb, dmg:cd, add:ca, programs:GL.renderer.info.programs.length, textures:GL.renderer.info.memory.textures, geometries:GL.renderer.info.memory.geometries, glErr:GL.renderer.getContext().getError(), dmgDiag: ds?{active:ds.active,peak:ds.peak,written:ds.written,peakDrawn:ds.peakDrawn,spawned:ds.spawned,overwritten:ds.overwritten,expired:ds.expired,suppressedNoBase:ds.suppressedNoBase,suppressedFrames:ds.suppressedFrames,truncatedTail:ds.truncatedTail,deferredOwnerCap:ds.deferredOwnerCap,ownMax}:null, h:{mat:__hashF(p.instanceMatrix.array,cb*16),tint:__hashF(ga.aTint.array,cb*3),param:__hashF(ga.aParam.array,cb*2),smoke:__hashF(ga.aSmoke.array,cb*3),addMat:__hashF(pa.instanceMatrix.array,ca*16),addTint:__hashF(gpa.aTint.array,ca*3),addParam:__hashF(gpa.aParam.array,ca*2)} }; };
  window.__collect=(n,opt)=>{ opt=opt||{}; const ds=F.dmgSmoke; const out=[]; for(let i=0;i<n;i++){ for(let k=parts.length-1;k>=0;k--){ if(!parts[k]._dbgBase) parts.splice(k,1); } for(const p of parts){ if(p._dbgBase){ p.life=90; p.max=100; } } P.vx=0; P.vy=0; mouse.down=false; try{ dustT=9999; }catch(e){} F.dustT=999; F.parts.length=0; if(opt.onFrame) opt.onFrame(i); window.__raf.step(1000/60); out.push({i:i+1,t:+S.t.toFixed(4),calls:GL.renderer.info.render.calls,tris:GL.renderer.info.render.triangles,pAlp:F.pAlp.count,base:F.counts.base,dmg:F.counts.dmg,active:ds.active,peak:ds.peak,written:ds.written,spawned:ds.spawned,expired:ds.expired,overwritten:ds.overwritten,suppressedNoBase:ds.suppressedNoBase,truncatedTail:ds.truncatedTail,deferredOwnerCap:ds.deferredOwnerCap}); } return out; };
  return true;
})()`;

async function openControlled(wave) { const g = await openGame({ file, query: Q(wave) }); await step(g, 130); await g.browser.ev(SETUP); return g; }
async function saveShot(g, name) { return await shot(g, `${SHOTS}/${name}.png`); }

// ============ A. guard / 尾部配额 / 既有字节不变 ============
{
  const g = await openControlled(7);
  const S = OUT.sessions.guard = { cases: [] };
  try {
    for (const N of [0, 1, 32, 576, 600, 640]) {
      const nE = N === 600 ? 18 : 1;
      const pre = await g.browser.ev(`(() => { __clearEnemies(); __base(${N}); __resetDmg(); window.__Hs=[]; for(let i=0;i<${nE};i++){ window.__Hs.push(__mkEnemy('heavy',-330+(i%6)*120,-180+Math.floor(i/6)*80,i*0.27)); } __tick(1); return {pAlp:GL.fx.pAlp.count,base:GL.fx.counts.base,dmg:GL.fx.counts.dmg,active:GL.fx.dmgSmoke.active,nE:${nE}}; })()`);
      const S0 = await g.browser.ev(`__snap()`);
      await g.browser.ev(`(() => { for(const e of window.__Hs){ e.hp -= e.maxhp*0.22; } __tick(${N === 600 ? 62 : 10}); return true; })()`);
      const S1 = await g.browser.ev(`__snap()`);
      const rec = { N, pre, baseOnly: S0, withDamage: S1, prefixIdentical: S0.h.mat===S1.h.mat && S0.h.tint===S1.h.tint && S0.h.param===S1.h.param && S0.h.smoke===S1.h.smoke, delta: { calls: S1.calls - S0.calls, tris: S1.tris - S0.tris, pAlp: S1.pAlpCount - S0.pAlpCount, written: S1.dmgDiag.written, supplied: S1.dmgDiag.suppressedNoBase, truncatedTail: S1.dmgDiag.truncatedTail } };
      S.cases.push(rec);
      console.log('guard N', N, 'pre', JSON.stringify(pre), 'S1', S1.calls, S1.tris, 'pAlp', S1.pAlpCount, 'dmg', JSON.stringify(S1.dmgDiag), 'prefixSame', rec.prefixIdentical, 'Δ', JSON.stringify(rec.delta));
      if ([0, 32, 600].includes(N)) await saveShot(g, `guard_base${N}`);
    }
    S.errors = g.errors.slice(); S.warns = g.warns.slice(); S.glErrs = S.cases.map((c) => c.withDamage.glErr);
  } catch (e) { S.error = String(e && e.stack || e); S.errors = g.errors.slice(); }
  await g.close();
}

// ============ B. cadence / cap / shield / burn / death / saturation ============
{
  const g = await openControlled(7);
  const S = OUT.sessions.cadence = {};
  try {
    await g.browser.ev(`(() => { __base(8); __resetDmg(); window.__H=__mkEnemy('heavy',-204,-100,null); __tick(1); return true; })()`);
    const heavyCase = async (name, frac, frames) => {
      const r = JSON.parse(await g.browser.ev(`(() => { __resetDmg(); __H.hp=__H.maxhp; __tick(1); const before=__snap(); __H.hp -= __H.maxhp*${frac}; const fr=__collect(${frames}); const after=__snap(); let first=-1,last=-1; for(const x of fr){ if(x.spawned>0&&first<0) first=x.i; if(x.spawned>0) last=x.i; } return JSON.stringify({beforeCalls:before.calls,beforeTris:before.tris,beforePAlp:before.pAlpCount,afterCalls:after.calls,afterTris:after.tris,afterPAlp:after.pAlpCount,emitted:after.dmgDiag.spawned,peak:after.dmgDiag.peak,overwritten:after.dmgDiag.overwritten,deferred:after.dmgDiag.deferredOwnerCap,ownMax:after.dmgDiag.ownMax,expired:after.dmgDiag.expired,frames:${frames},firstEmit:first,lastEmit:last,activeEnd:after.dmgDiag.active,fr}); })()`));
      r.firstEmit = r.fr.find((x) => x.spawned > 0); r.activeSamples = r.fr.filter((_, i) => i % 6 === 0).map((x) => ({ i: x.i, active: x.active, peak: x.peak, spawned: x.spawned, written: x.written, calls: x.calls, tris: x.tris, pAlp: x.pAlp, base: x.base, dmg: x.dmg }));
      delete r.fr; S[name] = r; console.log('cadence', name, JSON.stringify({ emitted: r.emitted, peak: r.peak, ownMax: r.ownMax, overwritten: r.overwritten, deferred: r.deferred, expired: r.expired, first: r.firstEmit && r.firstEmit.i, last: r.lastEmit, activeEnd: r.activeEnd }));
    };
    await heavyCase('heavy_light_1pct', 0.01, 90);
    await heavyCase('heavy_medium_6pct', 0.06, 110);
    await heavyCase('heavy_strong_20pct', 0.20, 130);
    // boss p1
    const bossCase = async (name, phase2, frac, frames) => {
      const r = JSON.parse(await g.browser.ev(`(() => { __clearEnemies(); __base(8); __resetDmg(); window.__B=__mkEnemy('boss',188,-82,null); __B.phase2=${phase2 ? 'true' : 'false'}; __B.hp=__B.maxhp*0.85; __tick(1); __B.hp -= __B.maxhp*${frac}; const fr=__collect(${frames}); const after=__snap(); let first=-1,last=-1; for(const x of fr){ if(x.spawned>0&&first<0) first=x.i; if(x.spawned>0) last=x.i; } return JSON.stringify({after,emitted:after.dmgDiag.spawned,peak:after.dmgDiag.peak,ownMax:after.dmgDiag.ownMax,overwritten:after.dmgDiag.overwritten,deferred:after.dmgDiag.deferredOwnerCap,expired:after.dmgDiag.expired,frames:${frames},firstEmit:first,lastEmit:last,activeEnd:after.dmgDiag.active,fr}); })()`));
      S[name] = { emitted: r.emitted, peak: r.peak, ownMax: r.ownMax, overwritten: r.overwritten, deferred: r.deferred, expired: r.expired, frames: r.frames, firstEmit: r.firstEmit, lastEmit: r.lastEmit, activeEnd: r.activeEnd, beforeCalls: r.beforeCalls, beforeTris: r.beforeTris, beforePAlp: r.beforePAlp, afterCalls: r.afterCalls, afterTris: r.afterTris, afterPAlp: r.afterPAlp, activeSamples: r.fr.filter((_, i) => i % 6 === 0).map((x) => ({ i: x.i, active: x.active, peak: x.peak, spawned: x.spawned, written: x.written, calls: x.calls, tris: x.tris, pAlp: x.pAlp, base: x.base, dmg: x.dmg })) };
      console.log('cadence', name, JSON.stringify({ emitted: r.emitted, peak: r.peak, ownMax: r.ownMax, overwritten: r.overwritten, deferred: r.deferred, first: r.firstEmit, last: r.lastEmit, activeEnd: r.activeEnd }));
    };
    await bossCase('boss_p1_15pct', false, 0.15, 170);
    await bossCase('boss_p2_15pct', true, 0.15, 170);
    // boss phase2 entry must not burst; charge / phasePause / spawn skip; resume after charge
    S.phaseCharge = JSON.parse(await g.browser.ev(`(() => { __clearEnemies(); __base(8); __resetDmg(); window.__B=__mkEnemy('boss',188,-82,null); __B.hp=__B.maxhp*0.70; __B.phase2=false; __tick(1); __B.hp -= __B.maxhp*0.12; __tick(3); const a=__snap(); __B.phase2=true; const frEntry=__collect(14); const entry=__snap(); __B.charge=1; const frCharge=__collect(30); const charge=__snap(); __B.charge=0; __B.phasePause=1; const frPause=__collect(24); const pause=__snap(); __B.phasePause=0; const frResume=__collect(30); const resume=__snap(); return JSON.stringify({afterDamage:a.dmgDiag, entry:{spawnedDelta:entry.dmgDiag.spawned-a.dmgDiag.spawned,frames:frEntry.map(x=>x.spawned)}, charge:{spawnedDelta:charge.dmgDiag.spawned-entry.dmgDiag.spawned,active:charge.dmgDiag.active}, pause:{spawnedDelta:pause.dmgDiag.spawned-charge.dmgDiag.spawned,active:pause.dmgDiag.active}, resume:{spawnedDelta:resume.dmgDiag.spawned-pause.dmgDiag.spawned,active:resume.dmgDiag.active,peak:resume.dmgDiag.peak,ownMax:resume.dmgDiag.ownMax}}); })()`));
    console.log('phaseCharge', JSON.stringify(S.phaseCharge));
    // shield absorb: hitEnemy with shield -> hp unchanged -> no spawn
    S.shield = JSON.parse(await g.browser.ev(`(() => { __clearEnemies(); __base(8); __resetDmg(); window.__S=__mkEnemy('heavy',-204,-100,0,'shield'); __S.shieldA=__S.shieldMax; if(!(__S.shieldA>0)) __S.shieldA=5; const hp0=__S.hp; __tick(1); hitEnemy(__S,0.6,__S.x+Math.cos(__S.ang)*10,__S.y+Math.sin(__S.ang)*10); const hp1=__S.hp; __tick(30); const after=__snap(); return JSON.stringify({shieldMax:__S.shieldMax,shieldA:__S.shieldA,hp0,hp1,hpChanged:hp1!==hp0,emitted:after.dmgDiag.spawned,active:after.dmgDiag.active,diag:after.dmgDiag}); })()`));
    console.log('shield', JSON.stringify(S.shield));
    // burn tick: real updateEnemies burn path (updateEnemy frozen; burn handled in updateEnemies)
    S.burn = JSON.parse(await g.browser.ev(`(() => { __clearEnemies(); __base(8); __resetDmg(); window.__B2=__mkEnemy('boss',188,-82,null); __B2.hp=__B2.maxhp; __tick(1); const hp0=__B2.hp; __B2.burnT=1.15; __B2.burnTick=0.01; const fr=__collect(110); const after=__snap(); return JSON.stringify({hpDrop:+(hp0-__B2.hp).toFixed(2),emitted:after.dmgDiag.spawned,peak:after.dmgDiag.peak,ownMax:after.dmgDiag.ownMax,activeEnd:after.dmgDiag.active,diag:after.dmgDiag,samples:fr.filter((_,i)=>i%10===0).map(x=>({i:x.i,active:x.active,spawned:x.spawned,peak:x.peak}))}); })()`));
    console.log('burn', JSON.stringify(S.burn));
    // death fade <=0.12s
    S.death = JSON.parse(await g.browser.ev(`(() => { __clearEnemies(); __base(8); __resetDmg(); window.__H2=__mkEnemy('heavy',-204,-100,null); __tick(1); __H2.hp -= __H2.maxhp*0.22; __tick(24); const before=__snap(); __H2.hp=0; enemies.splice(enemies.indexOf(__H2),1); const fr=__collect(10); const after=__snap(); let zeroAt=-1; for(const x of fr){ if(x.active===0){ zeroAt=x.i; break; } } return JSON.stringify({before:{active:before.dmgDiag.active,written:before.dmgDiag.written,peak:before.dmgDiag.peak}, framesToZero:zeroAt, frames:fr.map(x=>({i:x.i,active:x.active,written:x.written,expired:x.expired})), emittedAfterDeath:fr[fr.length-1].spawned-before.dmgDiag.spawned}); })()`));
    console.log('death', JSON.stringify(S.death));
    // saturation 20 heavies + global 64 cap + overwrite; peak tri & prefix unchanged
    S.saturation = JSON.parse(await g.browser.ev(`(() => { __clearEnemies(); __base(8); __resetDmg(); const list=[]; for(let i=0;i<28;i++){ const e=__mkEnemy('heavy',-330+(i%5)*150, -190+Math.floor(i/5)*95, i*0.3); list.push(e); } __tick(1); const s0=__snap(); for(const e of list){ e.hp -= e.maxhp*0.25; } const fr=[]; for(let i=0;i<130;i++){ for(let k=parts.length-1;k>=0;k--){ if(!parts[k]._dbgBase) parts.splice(k,1); } for(const p of parts){ if(p._dbgBase){ p.life=90; p.max=100; } } P.vx=0;P.vy=0; mouse.down=false; try{ dustT=9999; }catch(e){} GL.fx.dustT=999; GL.fx.parts.length=0; window.__raf.step(1000/60); fr.push({i:i+1,calls:GL.renderer.info.render.calls,tris:GL.renderer.info.render.triangles,pAlp:GL.fx.pAlp.count,base:GL.fx.counts.base,dmg:GL.fx.counts.dmg,active:GL.fx.dmgSmoke.active,peak:GL.fx.dmgSmoke.peak,written:GL.fx.dmgSmoke.written,overwritten:GL.fx.dmgSmoke.overwritten,expired:GL.fx.dmgSmoke.expired}); } const s1=__snap(); const maxWritten=Math.max(...fr.map(x=>x.written)); const maxActive=Math.max(...fr.map(x=>x.active)); const maxPAlp=Math.max(...fr.map(x=>x.dmg+x.base)); return JSON.stringify({s0:{calls:s0.calls,tris:s0.tris,pAlp:s0.pAlpCount,dmg:s0.dmg},s1:{calls:s1.calls,tris:s1.tris,pAlp:s1.pAlpCount,dmg:s1.dmg,prefixIdentical:s0.h.mat===s1.h.mat&&s0.h.tint===s1.h.tint&&s0.h.param===s1.h.param&&s0.h.smoke===s1.h.smoke},maxActive,maxWritten,maxPAlp,peakDiag:s1.dmgDiag,samples:fr.filter((_,i)=>i%10===0||i===fr.length-1)}); })()`));
    console.log('saturation', JSON.stringify({maxActive:S.saturation.maxActive,maxWritten:S.saturation.maxWritten,maxPAlp:S.saturation.maxPAlp,peak:S.saturation.peakDiag,prefix:S.saturation.s1.prefixIdentical}));
    S.errors = g.errors.slice(); S.warns = g.warns.slice();
  } catch (e) { S.error = String(e && e.stack || e); S.errors = g.errors.slice(); }
  await g.close();
}

// ============ C. visual: furnace detailed + 4 other themes + live ============
const brief = async (g) => JSON.parse(await g.browser.ev(`(() => { const f=GL.fx,ds=f.dmgSmoke,c=GL.renderer.info.render; return JSON.stringify({t:+S.t.toFixed(3),theme:S.theme|0,calls:c.calls,tris:c.triangles,pAlp:f.pAlp.count,pAdd:f.pAdd.count,base:f.counts.base,dmg:f.counts.dmg,active:ds.active,written:ds.written,spawned:ds.spawned,peak:ds.peak,overwritten:ds.overwritten,suppressedNoBase:ds.suppressedNoBase,truncatedTail:ds.truncatedTail,deferredOwnerCap:ds.deferredOwnerCap,wscr:ds.pool.filter(w=>w.active).map(w=>{const s=glProjectDevice(w.x,w.y,w.z); return {x:+s.x.toFixed(1),y:+s.y.toFixed(1),a0:+w.a0.toFixed(3)};}),ho:window.__H?glProjectDevice(__H.x,__H.y,glTankTopZ(__H.size||1,false)):null,bo:window.__B?glProjectDevice(__B.x,__B.y,glTankTopZ(__B.size||1,true)):null}); })()`));
const stage = async (g, opt) => {
  await g.browser.ev(`(() => { __clearEnemies(); __base(8); __resetDmg(); window.__H=__mkEnemy('heavy',-204,-100,null); window.__B=__mkEnemy('boss',188,-82,null); __B.phase2=${opt.phase2 ? 'true' : 'false'}; __H.hp=__H.maxhp; __B.hp=__B.maxhp*${opt.bossStartPct ?? 0.85}; __tick(1); ${opt.heavyFrac ? `__H.hp -= __H.maxhp*${opt.heavyFrac};` : ''} ${opt.bossFrac ? `__B.hp -= __B.maxhp*${opt.bossFrac};` : ''} return true; })()`);
  const shots = {}; const maxF = Math.max(0, ...(opt.shots || [0]));
  for (let f = 1; f <= maxF; f++) {
    await g.browser.ev(`__tick(1)`);
    if ((opt.shots || []).includes(f)) {
      await saveShot(g, `${opt.tag}_f${f}`); shots[f] = await brief(g);
      if ((opt.offs || []).includes(f)) {
        await g.browser.ev(`(() => { GL.fx.dmgSmoke.ready=false; return true; })()`);
        await g.browser.ev(`__tick(1)`);
        await saveShot(g, `${opt.tag}_f${f}_off`);
        await g.browser.ev(`(() => { GL.fx.dmgSmoke.ready=true; return true; })()`);
      }
    }
  }
  return { tag: opt.tag, shots };
};
{
  const g = await openControlled(7); const S = OUT.sessions.visual = { furnace: {}, themes: {} };
  try {
    await g.browser.ev(`(() => { __clearEnemies(); __base(8); __resetDmg(); window.__H=__mkEnemy('heavy',-204,-100,null); window.__B=__mkEnemy('boss',188,-82,null); __tick(1); return true; })()`);
    await saveShot(g, 'furnace_idle'); S.furnace.idle = await brief(g);
    S.furnace.heavyLight = await stage(g, { tag: 'furnace_heavy_light', heavyFrac: 0.012, shots: [6, 16, 30], offs: [16,30] });
    S.furnace.heavyMedium = await stage(g, { tag: 'furnace_heavy_medium', heavyFrac: 0.06, shots: [6, 18, 36], offs: [18,36] });
    S.furnace.heavyStrong = await stage(g, { tag: 'furnace_heavy_strong', heavyFrac: 0.20, shots: [6, 18, 36, 60], offs: [18,36] });
    S.furnace.bossP1 = await stage(g, { tag: 'furnace_boss_p1', phase2: false, bossFrac: 0.15, shots: [8, 20, 40, 64], offs: [20,40] });
    S.furnace.bossP2 = await stage(g, { tag: 'furnace_boss_p2', phase2: true, bossFrac: 0.15, bossStartPct: 0.85, shots: [8, 20, 36, 56], offs: [20,36] });
    S.furnace.phase2Entry = JSON.parse(await g.browser.ev(`(() => { __clearEnemies(); __base(8); __resetDmg(); window.__H=__mkEnemy('heavy',-204,-100,null); window.__B=__mkEnemy('boss',188,-82,null); __B.hp=__B.maxhp*0.70; __B.phase2=false; __tick(1); __B.hp -= __B.maxhp*0.12; __tick(2); const a=__snap(); __B.phase2=true; __tick(12); const b=__snap(); return JSON.stringify({before:a.dmgDiag,after:b.dmgDiag}); })()`));
    await g.browser.ev(`(() => { __clearEnemies(); __base(8); __resetDmg(); window.__H=__mkEnemy('heavy',-204,-100,null); window.__B=__mkEnemy('boss',188,-82,null); __tick(1); __H.hp -= __H.maxhp*0.22; __tick(22); return true; })()`);
    await saveShot(g, 'furnace_heavy_death_before'); S.furnace.deathBefore = await brief(g);
    await g.browser.ev(`(() => { __H.hp=0; enemies.splice(enemies.indexOf(__H),1); __tick(3); return true; })()`); await saveShot(g, 'furnace_heavy_death_f3'); S.furnace.deathF3 = await brief(g);
    await g.browser.ev(`__tick(4)`); await saveShot(g, 'furnace_heavy_death_f7'); S.furnace.deathF7 = await brief(g);
    await g.browser.ev(`(() => { __clearEnemies(); __base(8); __resetDmg(); window.__B=__mkEnemy('boss',188,-82,null); __B.hp=__B.maxhp*0.85; __tick(1); __B.hp -= __B.maxhp*0.12; __tick(4); window.__chargeBefore=__snap().dmgDiag.spawned; __B.charge=1; __tick(24); return true; })()`);
    await saveShot(g, 'furnace_boss_charge_skip'); S.furnace.chargeSkip = { ...(await brief(g)), spawnedDelta: await g.browser.ev(`(() => GL.fx.dmgSmoke.spawned - window.__chargeBefore)()`) };
    S.furnace.errors = g.errors.slice(); S.furnace.warns = g.warns.slice();
  } catch (e) { S.furnace.error = String(e && e.stack || e); S.furnace.errors = g.errors.slice(); }
  await g.close();
  for (const [label, wave, phase2] of [['wilderness', 2, false], ['swamp', 12, false], ['ruins', 17, true], ['sandstone', 25, true]]) {
    const g2 = await openControlled(wave);
    const T = S.themes[label] = {};
    try {
      T.stage = await stage(g2, { tag: `${label}_heavy_boss`, phase2, heavyFrac: 0.12, bossFrac: 0.15, shots: [8, 18, 34] });
      T.theme = await g2.browser.ev(`S.theme|0`); T.errors = g2.errors.slice(); T.warns = g2.warns.slice();
    } catch (e) { T.error = String(e && e.stack || e); T.errors = g2.errors.slice(); }
    await g2.close();
    console.log('theme', label, JSON.stringify((T.stage && T.stage.shots && T.stage.shots[34]) || T.error));
  }
}
// ============ D. live demo natural combat ============
{
  const g = await openGame({ file, query: { wave: 7, ff: 0, qlt: 2, gl: 1, zoom: 1.4, tilt: 33, yaw: 0, seed: 43, art: 'rustforge', demo: 1 } });
  const S = OUT.sessions.live = { frames: [] };
  try {
    await step(g, 130);
    let maxActive = 0, maxWritten = 0, maxSpawned = 0, maxPeak = 0, peakCalls = -1, peakTris = -1, shots = 0, multiShot = false, hitFrames = 0;
    for (let f = 1; f <= 320; f++) {
      await step(g, 1);
      const st = JSON.parse(await g.browser.ev(`(() => { const f=GL.fx,ds=f.dmgSmoke,c=GL.renderer.info.render; return JSON.stringify({t:+S.t.toFixed(3),mode:S.mode,calls:c.calls,tris:c.triangles,pAlp:f.pAlp.count,base:f.counts.base,dmg:f.counts.dmg,active:ds.active,written:ds.written,spawned:ds.spawned,peak:ds.peak,overwritten:ds.overwritten,suppressedNoBase:ds.suppressedNoBase,enemies:enemies.length,partsAlpha:f.parts.filter(p=>!p.add).length}); })()`));
      S.frames.push({ f, ...st });
      if (st.active > 0 || st.spawned > 0) hitFrames++;
      if (st.active > maxActive) maxActive = st.active;
      if (st.written > maxWritten) maxWritten = st.written;
      if (st.spawned > maxSpawned) maxSpawned = st.spawned;
      if (st.peak > maxPeak) maxPeak = st.peak;
      if (st.calls > peakCalls) { peakCalls = st.calls; peakTris = st.tris; }
      if (st.written > 0 && st.active > 0 && shots < 3) { await saveShot(g, `live_damage_f${f}`); shots++; }
      if (st.active >= 2 && st.written >= 2 && !multiShot) { await saveShot(g, `live_damage_multi_f${f}`); multiShot = true; }
    }
    S.summary = { framesRun: S.frames.length, maxActive, maxWritten, maxSpawned, maxPeak, peakCalls, peakTris, shots, multiShot, hitFrames, last: S.frames[S.frames.length - 1] };
    S.errors = g.errors.slice(); S.warns = g.warns.slice(0, 5);
    console.log('live', JSON.stringify(S.summary));
  } catch (e) { S.error = String(e && e.stack || e); S.errors = g.errors.slice(); }
  await g.close();
}

fs.writeFileSync(`${ROOT}/reports/v441/qa/damage_art2b_sentinel_probe.json`, JSON.stringify(OUT, null, 1));
console.log('wrote damage_art2_probe.json');

