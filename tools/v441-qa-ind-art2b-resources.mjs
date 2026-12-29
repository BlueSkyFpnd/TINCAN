// 全效组合资源对照：muzzle v1 baseline vs damage v1(noDmg/withDmg) 同 seed/同步骤；
// 触发真实开火(muzzle/pAdd/trail/casings) + 贴脚爆炸(ring/fire/pAlp) + 24×explode + 24heavy受损，比较 programs/textures/geometries/calls。
import fs from 'node:fs';
import { openGame, step, ROOT } from '../reports/v44/fx/tools/fx-harness.mjs';
const Q={auto:1,wave:7,ff:0,qlt:2,gl:1,zoom:1.4,tilt:33,yaw:0,seed:43,art:'rustforge'};
const SETUP=`(() => { enemies.length=0; spawnQ.length=0; spawnLater.length=0; bullets.length=0; parts.length=0; lights.length=0; mouse.down=false; P.vx=0;P.vy=0; try{dustT=9999;}catch(e){} const F=GL.fx; F.parts.length=0; F.dustT=999; try{updateEnemy=function(){};}catch(e){}
 window.__tick=(n)=>{ for(let i=0;i<n;i++){ P.vx=0;P.vy=0; try{dustT=9999;}catch(e){} window.__raf.step(1000/60); } };
 const en=[]; for(let i=0;i<24;i++){ const e=makeEnemy('heavy',P.x-330+(i%6)*120,P.y-190+Math.floor(i/6)*70,'none'); e.spawn=0;e.spd=0;e.cd=999;e.rateMul=0;e.ang=i*0.3; enemies.push(e); en.push(e); } window.__EN=en;
 window.__snap=()=>{ const f=F,c=GL.renderer.info.render; const ds=f.dmgSmoke; return JSON.stringify({calls:c.calls,tris:c.triangles,programs:GL.renderer.info.programs.length,textures:GL.renderer.info.memory.textures,geometries:GL.renderer.info.memory.geometries,pAlp:f.pAlp.count,pAdd:f.pAdd.count,alive:enemies.length,rings:typeof parts!=='undefined'?parts.filter(p=>p.t==='ring').length:-1,parts:typeof parts!=='undefined'?parts.length:-1,dmg:ds?ds.written:0,active:ds?ds.active:0,glErr:GL.renderer.getContext().getError()}); };
 return true; })()`;
async function run(label,file,withDmg){
 const g=await openGame({file,query:Q}); const rows=[]; let errs=[], pre=null;
 try{
  await step(g,130); await g.browser.ev(SETUP);
  // real firing to compile casings/trail/muzzle/pAdd; then stop
  await g.browser.ev(`(() => { mouse.down=true; __tick(8); mouse.down=false; bullets.length=0; __tick(4); return true; })()`);
  // controlled muzzle trigger to ensure its program active
  await g.browser.ev(`(() => { glFxOnMuzzle(P.x,P.y,P.tang,1); __tick(2); return true; })()`);
  pre = JSON.parse(await g.browser.ev('__snap()'));
  if(withDmg) await g.browser.ev(`(() => { for(const e of __EN){ e.hp -= e.maxhp*0.25; } return true; })()`);
  await g.browser.ev(`(() => { __tick(4); for(let k=0;k<24;k++){ explode(P.x-360+(k%6)*130, P.y-260+Math.floor(k/6)*80, 1.0, '#ffb060'); } return true; })()`);
  for(let f=1;f<=16;f++){ await g.browser.ev('__tick(1)'); const s=JSON.parse(await g.browser.ev('__snap()')); rows.push({f,...s}); }
  errs=g.errors.slice();
 }catch(e){ errs=[String(e&&e.stack||e)]; }
 await g.close(); return {label,file,pre,rows,errs};
}
const base=await run('baseline_muzzle_v1','tmp/v441_muzzle_run/fx_muzzle_v1.html',false);
const noD=await run('damage_v1_noDmg','tmp/v441_muzzle_run/fx_damage_smoke_v1art2b.html',false);
const withD=await run('damage_v1_withDmg','tmp/v441_muzzle_run/fx_damage_smoke_v1art2b.html',true);
let diffBaseNoD=[],diffBaseWith=[],maxRes={programs:0,textures:0,geometries:0};
for(let i=0;i<16;i++){ const a=base.rows[i],b=noD.rows[i],c=withD.rows[i]; for(const k of ['programs','textures','geometries','calls','tris','alive','rings','parts','pAlp','pAdd']){ if(a[k]!==b[k]) diffBaseNoD.push({f:i+1,k,a:a[k],b:b[k]}); if(a[k]!==c[k]&&k!=='tris'&&k!=='pAlp'&&k!=='dmg'&&k!=='active') diffBaseWith.push({f:i+1,k,a:a[k],c:c[k]}); } maxRes.programs=Math.max(maxRes.programs,a.programs); maxRes.textures=Math.max(maxRes.textures,a.textures); maxRes.geometries=Math.max(maxRes.geometries,a.geometries); }
const out={schema:'tincan-v441-fx-damage-resources-v1',generatedAt:new Date().toISOString(),runs:{base:{label:base.label,pre:base.pre,rows:base.rows,errs:base.errs},noD:{label:noD.label,pre:noD.pre,rows:noD.rows,errs:noD.errs},withD:{label:withD.label,pre:withD.pre,rows:withD.rows,errs:withD.errs}},summary:{frames:16,maxResourcesBase:maxRes,diffBaseVsNoD:diffBaseNoD,diffBaseVsWithD_excludingExpectedDamageTriPAlp:diffBaseWith,withDmaxDmg:Math.max(...withD.rows.map(x=>x.dmg)),withDmaxActive:Math.max(...withD.rows.map(x=>x.active)),withDmaxTriDelta:Math.max(...withD.rows.map((x,i)=>x.tris-base.rows[i].tris)),basePeakProg:Math.max(...base.rows.map(x=>x.programs)),basePeakTex:Math.max(...base.rows.map(x=>x.textures)),basePeakGeo:Math.max(...base.rows.map(x=>x.geometries))}};
fs.writeFileSync(`${ROOT}/reports/v441/qa/ind_art2b_damage_art2b_resources.json`,JSON.stringify(out,null,1));
console.log('pre base',JSON.stringify(base.pre),'noD',JSON.stringify(noD.pre),'withD',JSON.stringify(withD.pre));
console.log('summary',JSON.stringify(out.summary));
console.log('sample f1 base',JSON.stringify(base.rows[0]),'withD',JSON.stringify(withD.rows[0]));

