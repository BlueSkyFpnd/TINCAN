// v44.1 integration visual evidence pack: controlled per-theme/per-feature screenshots + tread warm/first-visible.
// All runs are read-only on the frozen staged copies. Writes only reports/v441/integration/visual_pack_v1/.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
import { openGame, step, shot, ROOT } from '../reports/v44/fx/tools/fx-harness.mjs';
const OUT='reports/v441/integration/visual_pack_v1'; fs.mkdirSync(path.join(ROOT,OUT),{recursive:true});
const sha=(p)=>crypto.createHash('sha256').update(fs.readFileSync(path.resolve(ROOT,p))).digest('hex').toUpperCase();
const INTEGRATED='tmp/v441_muzzle_run/int_v441_v1.html', INTEGRATED_SHA='196C6B6400EA5D61109233030105656E2220BA3887A6629744FA763486CF5A6D';
if(sha(INTEGRATED)!==INTEGRATED_SHA) throw new Error('staged integrated hash mismatch');
const THEMES=[{wave:7,name:'furnace',label:'暗炉',ablate:true},{wave:25,name:'sandstone',label:'亮砂',ablate:true},{wave:12,name:'swamp',label:'泥沼',ablate:false},{wave:17,name:'ruins',label:'废墟',ablate:false},{wave:27,name:'wilds',label:'荒野',ablate:false}];
const STATES={
 all_off:{muzzle:false,damage:false,dash:false,tread:false},
 muzzle_only:{muzzle:true,damage:false,dash:false,tread:false},
 damage_only:{muzzle:false,damage:true,dash:false,tread:false},
 dash_only:{muzzle:false,damage:false,dash:true,tread:false},
 tread_only:{muzzle:false,damage:false,dash:false,tread:true},
 all_on:{muzzle:true,damage:true,dash:true,tread:true},
};
const Q=(wave)=>({auto:1,wave,ff:0,qlt:2,gl:1,zoom:1.4,tilt:33,yaw:0,seed:43,art:'rustforge'});
function setupSrc(flags){return `(() => {
  const FLAGS=${JSON.stringify(flags)};
  enemies.length=0; spawnQ.length=0; spawnLater.length=0; bullets.length=0; parts.length=0; lights.length=0; mouse.down=false; P.vx=0;P.vy=0; try{dustT=9999;}catch(e){}
  const F=GL.fx; if(F.parts)F.parts.length=0; F.dustT=999; try{updateEnemy=function(){};}catch(e){}
  if(F.muzzles){ for(const m of F.muzzles){ m.until=-1; } }
  if(F.dashSmoke){ const D=F.dashSmoke; for(const w of D.pool){w.active=false;w.owner=null;} D.active=0;D.written=0;D.peak=0;D.spawned=0;D.overwritten=0;D.frames=0;D.obs=new WeakMap();D.nextId=1;D.suppressedNoBase=0;D.suppressedFrames=0;D.truncatedTail=0;D.deferredOwnerCap=0;D.peakDrawn=0;D.ready=FLAGS.dash; }
  if(F.dmgSmoke){ const ds=F.dmgSmoke; for(const w of ds.pool){w.active=false;w.owner=null;} ds.active=0;ds.written=0;ds.peak=0;ds.spawned=0;ds.overwritten=0;ds.expired=0;ds.frames=0;ds.obs=new WeakMap();ds.nextId=1;ds.parents=0;ds.truncatedTail=0;ds.peakDrawn=0;ds.deferredOwnerCap=0;ds.ready=FLAGS.damage; }
  if(F.treadDecal){ const D=F.treadDecal; for(const p of D.pool){p.active=false;} D.active=0;D.written=0;D.peak=0;D.spawnedPairs=0;D.overwrittenPairs=0;D.expiredPairs=0;D.ready=FLAGS.tread;D.suppressed={water:0,wall:0,oob:0,invalid:0};D.skipped={noDisp:0,dt:0,speed:0,teleport:0};D.observer={has:false,lastX:0,lastY:0,lastTread:0,acc:0};D.frames=0;D.mesh.count=0;D.mesh.visible=false; }
  P.vx=0; P.vy=0; P.tread=0; P.hp=Math.max(P.hp||1,5); if(S && S.mode==='play' && paused) paused=false;
  window.__FS=[]; for(let i=0;i<4;i++){ const e=makeEnemy('fast',P.x-90+i*55,P.y-80-i*8,'none'); e.spawn=0; e.spd=172; e.vx=172; e.vy=0; e.ang=0; e.cd=999; e.rateMul=0; enemies.push(e); __FS.push(e); }
  window.__H=makeEnemy('heavy',P.x+40,P.y-120,'none'); __H.spawn=0; __H.cd=999; __H.rateMul=0; __H.spd=0; enemies.push(__H);
  window.__rows=[]; window.__ticks=(n)=>{ for(let i=0;i<n;i++){ const dt=1/60; P.vx=192; P.x+=3.2; P.tread=(P.tread||0)+8; for(const e of __FS){ e.x+=172*dt; e.vx=172; e.vy=0; } if(i===10){ __H.hp=__H.maxhp*0.58; } if(i===12){ if(FLAGS.muzzle){ try{muzzleSmoke(P.x,P.y,0,1);}catch(e){} } try{explode(P.x+55,P.y+20,1.0,'#e9c94c');}catch(e){} } window.__raf.step(dt*1000);
    const F=GL.fx,c=GL.renderer.info.render,T=F.trail; const r={i,calls:c.calls,tris:c.triangles,programs:GL.renderer.info.programs.length,textures:GL.renderer.info.memory.textures,geometries:GL.renderer.info.memory.geometries,counts:F.counts||null,muzzlesActive:F.muzzles?F.muzzles.filter(m=>m.until>S.t).length:0,muzzleSpawns:F.muzzleSpawns??null,trail:T?{active:T.active,count:T.mesh.count,visible:T.mesh.visible}:null,dmg:F.dmgSmoke?{ready:F.dmgSmoke.ready,written:F.dmgSmoke.written,active:F.dmgSmoke.active}:null,dash:F.dashSmoke?{ready:F.dashSmoke.ready,written:F.dashSmoke.written,active:F.dashSmoke.active}:null,tread:F.treadDecal?{ready:F.treadDecal.ready,written:F.treadDecal.written,active:F.treadDecal.active,count:F.treadDecal.mesh.count,visible:F.treadDecal.mesh.visible,triDrawn:F.treadTriDrawn??null}:null,P:{x:+P.x.toFixed(3),y:+P.y.toFixed(3),tread:+P.tread.toFixed(3)},t:+S.t.toFixed(4)}; __rows.push(r); } }; return JSON.stringify({themeFlag:typeof THEME!=='undefined'?THEME:null,ver:VER}); })()`;}
const pack={schema:'tincan-v441-integration-visual-pack-v1',generatedAt:new Date().toISOString(),candidate:{path:INTEGRATED,bytes:790615,sha256:INTEGRATED_SHA},note:'QA-controlled scene/seed, not natural waves. Each ON state uses a fresh browser session on the integrated snapshot; only the selected FX is enabled in memory. all_off disables all four stretch effects via ready=false / skipping the muzzle hook. Crop box is in full-frame pixels.',themes:{}};
async function captureState(theme,state,flags){
 const g=await openGame({file:INTEGRATED,query:Q(theme.wave)}); try{ await step(g,130); await g.browser.ev(setupSrc(flags)); await g.browser.ev('__ticks(13)'); const rows=JSON.parse(await g.browser.ev('JSON.stringify(window.__rows)')); const r=rows[12]; const base=`${OUT}/full/${theme.name}_${state}.png`; await shot(g,base); return {state,flags,kind:'ablated_or_full',screenshot:base,row:r,rows,errors:g.errors.slice(),warns:g.warns.slice()}; } finally { await g.close(); }
}
for(const th of THEMES){ const list=th.ablate?Object.keys(STATES):['all_on']; const rec={wave:th.wave,name:th.name,label:th.label,query:Q(th.wave),states:{}}; for(const st of list){ process.stderr.write(`capture ${th.name} ${st}\n`); const r=await captureState(th,st,STATES[st]); rec.states[st]=r; } pack.themes[th.name]=rec; }
// Reference: published v44.0.1 entry under the same controlled fixture (dark furnace & bright sandstone), no stretch.
for(const th of THEMES.filter(x=>x.ablate)){
 const g=await openGame({file:'tmp/v441_muzzle_run/int_base_v4401.html',query:Q(th.wave)}); try{ await step(g,130); await g.browser.ev(setupSrc(STATES.all_off)); await g.browser.ev('__ticks(13)'); const rows=JSON.parse(await g.browser.ev('JSON.stringify(window.__rows)')); const r=rows[12]; const base=`${OUT}/full/${th.name}_published_v4401.png`; await shot(g,base); pack.themes[th.name].states.published_v4401={state:'published_v4401',kind:'published_reference',screenshot:base,row:r,rows,errors:g.errors.slice(),warns:g.warns.slice()}; } finally { await g.close(); }
}
fs.writeFileSync(path.join(ROOT,OUT,'capture_raw.json'),JSON.stringify(pack,null,1));
console.log('captured',Object.fromEntries(Object.entries(pack.themes).map(([k,v])=>[k,Object.keys(v.states)])));
for(const [tn,tr] of Object.entries(pack.themes)){for(const [sn,s] of Object.entries(tr.states)){const r=s.row;console.log(tn,sn,'i'+r.i,'calls/tris',r.calls+'/'+r.tris,'p/t/g',r.programs+'/'+r.textures+'/'+r.geometries,'muz',r.muzzlesActive,'dmg',r.dmg?r.dmg.written+'/'+r.dmg.active:'-','dash',r.dash?r.dash.written+'/'+r.dash.active:'-','tread',r.tread?r.tread.written+'/'+r.tread.active:'-','errs',s.errors.length,s.warns.length);}}
