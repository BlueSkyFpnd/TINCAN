import fs from 'node:fs';
import { openGame, step, shot, ROOT } from '../reports/v44/fx/tools/fx-harness.mjs';
const file='tmp/v441_muzzle_run/fx_dash_tail_v1.html'; const Q={auto:1,wave:7,ff:0,qlt:2,gl:1,zoom:1.4,tilt:33,yaw:0,seed:43,art:'rustforge'};
async function run(disableDash, tag){
 const g=await openGame({file,query:Q}); let st=null, err=[];
 try{
  await step(g,130);
  await g.browser.ev(`(() => { enemies.length=0; spawnQ.length=0; spawnLater.length=0; bullets.length=0; parts.length=0; lights.length=0; mouse.down=false; P.vx=0;P.vy=0; try{dustT=9999;}catch(e){} const F=GL.fx; F.parts.length=0; F.dustT=999; try{updateEnemy=function(){};}catch(e){}
   if(${disableDash}){ if(F.dashSmoke){ F.dashSmoke.ready=false; for(const w of F.dashSmoke.pool){ w.active=false; w.owner=null; } F.dashSmoke.active=0; F.dashSmoke.written=0; } }
   window.__FS=[]; for(let i=0;i<4;i++){ const e=makeEnemy('fast',P.x-90+i*55,P.y-80-i*8,'none'); e.spawn=0; e.spd=172; e.vx=172; e.vy=0; e.ang=0; e.cd=999; e.rateMul=0; enemies.push(e); __FS.push(e); }
   window.__tickDash=(n,moveP)=>{ for(let i=0;i<n;i++){ const dt=1/60; if(moveP){ P.x += 3.2; P.vx=192; } for(const e of __FS){ e.x += 172*dt; e.vx=172; e.vy=0; } window.__raf.step(dt*1000); } };
   return true; })()`);
  await g.browser.ev('__tickDash(26,true)');
  await shot(g,`reports/v441/qa/dash_sentinel_onoff/${tag}.png`);
  st=JSON.parse(await g.browser.ev(`(()=>{const F=GL.fx,T=F.trail,D=F.dashSmoke,c=GL.renderer.info.render; return JSON.stringify({calls:c.calls,tris:c.triangles,programs:GL.renderer.info.programs.length,textures:GL.renderer.info.memory.textures,geometries:GL.renderer.info.memory.geometries,trailCount:T.mesh.count,trailVisible:T.mesh.visible,trailActive:T.active,dash:D?{ready:D.ready,active:D.active,written:D.written,peak:D.peak,spawned:D.spawned,overwritten:D.overwritten,suppressedNoBase:D.suppressedNoBase,suppressedFrames:D.suppressedFrames,truncatedTail:D.truncatedTail,deferred:D.deferredOwnerCap,skippedTeleport:D.skippedTeleport}:null});})()`));
  err=g.errors.slice(); var warns=g.warns.slice();
 }catch(e){ st={error:String(e&&e.stack||e)}; } await g.close(); return {st,err,warns};
}
fs.mkdirSync(`${ROOT}/reports/v441/fx/shots/dash_onoff`,{recursive:true});
const on=await run(false,'on'); const off=await run(true,'off'); const out={file,on,off};
fs.writeFileSync(`${ROOT}/reports/v441/qa/dash_sentinel_onoff.json`,JSON.stringify(out,null,1)); console.log(JSON.stringify(out).slice(0,1200));

