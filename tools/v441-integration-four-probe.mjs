// v44.1 integration: controlled same-timeline ON/OFF probe of the four stretch FX.
// QA fixture only: reads staged copies of the frozen snapshots; does not modify candidate or gameplay source.
// It clears visual pools in memory, drives real player displacement for trail/tread, moves render-only fast
// enemies through the real dash emitter, drops a real heavy's hp for F422, and calls the real muzzleSmoke/explode
// hooks on one chosen frame. Baseline = published v44.0.1 entry (no stretch). Integrated = both snapshots.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { openGame, step, shot, ROOT } from '../reports/v44/fx/tools/fx-harness.mjs';
const Q = { auto:1, wave:7, ff:0, qlt:2, gl:1, zoom:1.4, tilt:33, yaw:0, seed:43, art:'rustforge' };
const OUT = 'reports/v441/integration';
const shaFile = (p) => crypto.createHash('sha256').update(fs.readFileSync(path.resolve(ROOT,p))).digest('hex').toUpperCase();
const CASES = {
  integrated: { file:'tmp/v441_muzzle_run/int_v441_v1.html', expectBytes:790615, expectSha:'196C6B6400EA5D61109233030105656E2220BA3887A6629744FA763486CF5A6D' },
  base_v4401: { file:'tmp/v441_muzzle_run/int_base_v4401.html', expectBytes:755828, expectSha:'92B6A96B75E3AB5D1DD0BD78A8B5D59A6547F3AD53CE4210C390A17F597C7BEF' },
};
const SETUP = `(() => {
  enemies.length=0; spawnQ.length=0; spawnLater.length=0; bullets.length=0; parts.length=0; lights.length=0; mouse.down=false; P.vx=0;P.vy=0; try{dustT=9999;}catch(e){}
  const F=GL.fx; if(F.parts)F.parts.length=0; F.dustT=999; try{updateEnemy=function(){};}catch(e){}
  if(F.dashSmoke){ const D=F.dashSmoke; D.ready=true; for(const w of D.pool){w.active=false;w.owner=null;} D.active=0;D.written=0;D.peak=0;D.spawned=0;D.overwritten=0;D.frames=0;D.obs=new WeakMap();D.nextId=1;D.suppressedNoBase=0;D.suppressedFrames=0;D.truncatedTail=0;D.deferredOwnerCap=0;D.peakDrawn=0; }
  if(F.dmgSmoke){ const ds=F.dmgSmoke; ds.ready=true; for(const w of ds.pool){w.active=false;w.owner=null;} ds.active=0;ds.written=0;ds.peak=0;ds.spawned=0;ds.overwritten=0;ds.expired=0;ds.frames=0;ds.obs=new WeakMap();ds.nextId=1;ds.parents=0;ds.truncatedTail=0;ds.peakDrawn=0;ds.deferredOwnerCap=0; }
  if(F.treadDecal){ const D=F.treadDecal; for(const p of D.pool){p.active=false;} D.active=0;D.written=0;D.peak=0;D.spawnedPairs=0;D.overwrittenPairs=0;D.expiredPairs=0;D.suppressed={water:0,wall:0,oob:0,invalid:0};D.skipped={noDisp:0,dt:0,speed:0,teleport:0};D.observer={has:false,lastX:0,lastY:0,lastTread:0,acc:0};D.frames=0;D.mesh.count=0;D.mesh.visible=false; }
  P.x=150; P.y=75; P.vx=0; P.vy=0; P.tread=0; P.hp=Math.max(P.hp||1,5); if(S && S.mode==='play' && paused) paused=false;
  window.__FS=[]; for(let i=0;i<3;i++){ const e=makeEnemy('fast',P.x+160+i*55,P.y+12+i*4,'none'); e.spawn=0; e.spd=172; e.vx=172; e.vy=0; e.ang=0; e.cd=999; e.rateMul=0; enemies.push(e); __FS.push(e); }
  window.__H=makeEnemy('heavy',P.x+180,P.y+70,'none'); __H.spawn=0; __H.cd=999; __H.rateMul=0; __H.spd=0; enemies.push(__H);
  window.__rows=[]; window.__ticks=(n)=>{ for(let i=0;i<n;i++){ const dt=1/60; P.vx=192; P.x+=3.2; P.tread=(P.tread||0)+8; for(const e of __FS){ e.x+=172*dt; e.vx=172; e.vy=0; } if(i===10){ __H.hp=__H.maxhp*0.58; } if(i===12){ try{muzzleSmoke(P.x,P.y,0,1);}catch(e){} try{explode(P.x+55,P.y+20,1.0,'#e9c94c');}catch(e){} } window.__raf.step(dt*1000);
    const F=GL.fx,c=GL.renderer.info.render,T=F.trail; const r={i,calls:c.calls,tris:c.triangles,programs:GL.renderer.info.programs.length,textures:GL.renderer.info.memory.textures,geometries:GL.renderer.info.memory.geometries,counts:F.counts||null,muzzlesActive:F.muzzles?F.muzzles.filter(m=>m.until>S.t).length:0,muzzleActive:F.muzzleActive??null,muzzleSpawns:F.muzzleSpawns??null,trail:T?{active:T.active,count:T.mesh.count,visible:T.mesh.visible}:null,dmg:F.dmgSmoke?{written:F.dmgSmoke.written,active:F.dmgSmoke.active,peak:F.dmgSmoke.peak}:null,dash:F.dashSmoke?{written:F.dashSmoke.written,active:F.dashSmoke.active,peak:F.dashSmoke.peak}:null,tread:F.treadDecal?{written:F.treadDecal.written,active:F.treadDecal.active,count:F.treadDecal.mesh.count,visible:F.treadDecal.mesh.visible,triDrawn:F.treadTriDrawn??null}:null,P:{x:+P.x.toFixed(3),y:+P.y.toFixed(3),tread:+P.tread.toFixed(3),vx:+P.vx.toFixed(3)},t:+S.t.toFixed(4)}; __rows.push(r); } }; return true; })()`;
async function run(name) {
  const c = CASES[name]; const bytes = fs.statSync(path.resolve(ROOT,c.file)).size; const sha = shaFile(c.file);
  if (bytes !== c.expectBytes || sha !== c.expectSha) throw new Error('staged hash mismatch ' + name + ' ' + bytes + ' ' + sha);
  const g = await openGame({file:c.file,query:Q});
  try {
    await step(g,130); await g.browser.ev(SETUP); await g.browser.ev('__ticks(18)');
    const rows = JSON.parse(await g.browser.ev('JSON.stringify(window.__rows)'));
    return {file:c.file,bytes,sha256:sha,query:Q,rows,errors:g.errors.slice(),warns:g.warns.slice()};
  } finally { await g.close(); }
}
// One extra short integrated run stops on the trigger frame so the screenshot includes the live muzzle.
async function snapIntegrated() {
  const c=CASES.integrated; const g=await openGame({file:c.file,query:Q});
  try { await step(g,130); await g.browser.ev(SETUP); await g.browser.ev('__ticks(13)'); const last=JSON.parse(await g.browser.ev('JSON.stringify(window.__rows[12])')); await shot(g,'reports/v441/integration/four_active_i12_integrated.png'); return {row:last,errors:g.errors.slice(),warns:g.warns.slice()}; } finally { await g.close(); }
}
const outputs={schema:'tincan-v441-four-stretch-same-frame-probe-v1',generatedAt:new Date().toISOString(),note:'QA controlled fixture, not natural wave; frame indices are zero-based ticks after reset. Baseline is published v44.0.1 entry. Values read from GL.renderer.info.render immediately after window.__raf.step(1000/60).',cases:{}};
for (const name of ['base_v4401','integrated']) outputs.cases[name]=await run(name);
fs.mkdirSync(path.join(ROOT,OUT),{recursive:true}); fs.writeFileSync(path.join(ROOT,OUT,'four_stretch_probe_raw.json'),JSON.stringify(outputs,null,1));
try { outputs.photo=await snapIntegrated(); fs.appendFileSync(path.join(ROOT,OUT,'four_stretch_probe_raw.json'),'\n'); } catch(e) { outputs.photoError=String(e&&e.stack||e); }
// Re-write including photo metadata.
fs.writeFileSync(path.join(ROOT,OUT,'four_stretch_probe_raw.json'),JSON.stringify(outputs,null,1));
const B=outputs.cases.base_v4401.rows, I=outputs.cases.integrated.rows, del=[];
for(let i=0;i<I.length;i++){const a=I[i],b=B[i]; const allFour=!!(a.muzzlesActive>0 && a.dmg && a.dmg.written>0 && a.dmg.active>0 && a.dash && a.dash.written>0 && a.dash.active>0 && a.tread && a.tread.written>0 && a.tread.active>0 && a.tread.visible); del.push({i,allFourActive:allFour,deltaCalls:a.calls-b.calls,deltaTris:a.tris-b.tris,deltaPrograms:a.programs-b.programs,deltaTextures:a.textures-b.textures,deltaGeometries:a.geometries-b.geometries,integrated:{calls:a.calls,tris:a.tris,muzzlesActive:a.muzzlesActive,dmgWritten:a.dmg&&a.dmg.written,dashWritten:a.dash&&a.dash.written,treadWritten:a.tread&&a.tread.written,trailCount:a.trail&&a.trail.count},base:{calls:b.calls,tris:b.tris,muzzlesActive:b.muzzlesActive,trailCount:b.trail&&b.trail.count}}); }
const all=del.filter(x=>x.allFourActive);
outputs.summary={allFourActiveFrames:all.map(x=>x.i),selected:all.length?all[Math.floor(all.length/2)]:null,minTriDeltaAllFour:all.length?Math.min(...all.map(x=>x.deltaTris)):null,maxTriDeltaAllFour:all.length?Math.max(...all.map(x=>x.deltaTris)):null,maxCallDeltaAllFour:all.length?Math.max(...all.map(x=>x.deltaCalls)):null,errorsIntegrated:outputs.cases.integrated.errors.length+warnCount(outputs.cases.integrated.warns),errorsBase:outputs.cases.base_v4401.errors.length+outputs.cases.base_v4401.warns.length};
function warnCount(x){return x.length;}
outputs.perFrameDelta=del;
fs.writeFileSync(path.join(ROOT,OUT,'four_stretch_probe_raw.json'),JSON.stringify(outputs,null,1));
console.log(JSON.stringify(outputs.summary,null,1)); console.log(del.filter(x=>x.allFourActive).map(x=>JSON.stringify(x)).join('\n'));
