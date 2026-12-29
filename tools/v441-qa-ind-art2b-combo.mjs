// 饱和爆炸 + 多敌受损同屏：成对运行（withDmg / noDmg），验证既有烟前缀字节相同、call 相同、tri 仅 +2×dmgWritten、pAlp≤640，damage 只被截断不挤占。
import fs from 'node:fs';
import { openGame, step, shot, ROOT } from '../reports/v44/fx/tools/fx-harness.mjs';
const file='tmp/v441_muzzle_run/fx_damage_smoke_v1art2b.html'; const SHOTS='reports/v441/qa/ind_art2b_shots_damage_v1art';
const Q={auto:1,wave:7,ff:0,qlt:2,gl:1,zoom:1.4,tilt:33,yaw:0,seed:43,art:'rustforge'};
const SETUP=`(() => { enemies.length=0; spawnQ.length=0; spawnLater.length=0; bullets.length=0; parts.length=0; lights.length=0; mouse.down=false; P.vx=0;P.vy=0; try{dustT=9999;}catch(e){} const F=GL.fx; F.parts.length=0; F.dustT=999; try{updateEnemy=function(){};}catch(e){}
 window.__tick=(n)=>{ for(let i=0;i<n;i++){ P.vx=0;P.vy=0; try{dustT=9999;}catch(e){} window.__raf.step(1000/60); } };
 window.__hashF=(arr,nFloats)=>{ const u=new Uint8Array(arr.buffer,arr.byteOffset,Math.max(0,nFloats*4)); let h=2166136261; for(let i=0;i<u.length;i++){ h^=u[i]; h=Math.imul(h,16777619); } return (h>>>0).toString(16).padStart(8,'0'); };
 const en=[]; for(let i=0;i<24;i++){ const e=makeEnemy('heavy',P.x-330+(i%6)*120,P.y-190+Math.floor(i/6)*70,'none'); e.spawn=0;e.spd=0;e.cd=999;e.rateMul=0;e.ang=i*0.3; enemies.push(e); en.push(e); } window.__EN=en;
 window.__snap=()=>{ const f=F,ds=f.dmgSmoke,p=f.pAlp,ga=p.geometry.attributes,pa=f.pAdd,gpa=pa.geometry.attributes; const cb=f.counts.base|0,ca=f.counts.add|0,cd=f.counts.dmg|0,c=GL.renderer.info.render; return {calls:c.calls,tris:c.triangles,pAlp:p.count,base:cb,dmg:cd,add:ca,programs:GL.renderer.info.programs.length,textures:GL.renderer.info.memory.textures,geometries:GL.renderer.info.memory.geometries,glErr:GL.renderer.getContext().getError(),active:ds.active,written:ds.written,peak:ds.peak,overwritten:ds.overwritten,truncatedTail:ds.truncatedTail,suppressedNoBase:ds.suppressedNoBase,h:{mat:__hashF(p.instanceMatrix.array,cb*16),tint:__hashF(ga.aTint.array,cb*3),param:__hashF(ga.aParam.array,cb*2),smoke:__hashF(ga.aSmoke.array,cb*3),addMat:__hashF(pa.instanceMatrix.array,ca*16),addTint:__hashF(gpa.aTint.array,ca*3),addParam:__hashF(gpa.aParam.array,ca*2)}}; };
 return true; })()`;
async function run(withDmg){
 const g=await openGame({file,query:Q}); await step(g,130); await g.browser.ev(SETUP); await g.browser.ev('__tick(1)');
 if(withDmg) await g.browser.ev(`(() => { for(const e of __EN){ e.hp -= e.maxhp*0.25; } return true; })()`);
 await g.browser.ev(`(() => { __tick(24); for(let k=0;k<24;k++){ explode(P.x-360+(k%6)*130, P.y-260+Math.floor(k/6)*80, 1.0, '#ffb060'); } return true; })()`);
 const frames=[]; let best=null;
 for(let f=1;f<=70;f++){ await g.browser.ev('__tick(1)'); const s=JSON.parse(await g.browser.ev('JSON.stringify(__snap())')); frames.push({f,...s}); if(!best||s.base>best.base) best={f,...s}; if((f===12||f===30||f===52) && withDmg) await shot(g,`${SHOTS}/combo_explosion24_damage_f${f}.png`); }
 const errs=g.errors.slice(), warns=g.warns.slice(); await g.close(); return {frames,peakBase:best,errs,warns};
}
const A=await run(false), B=await run(true);
let callsHigher=0, callsLower=0, triMismatch=0, triExactlyDelta=0, prefixMismatch=0, maxPAlp=0, maxWritten=0, maxBase=0, maxActive=0, maxOverwritten=0, maxTrunc=0, pairs=[];
for(let i=0;i<Math.min(A.frames.length,B.frames.length);i++){ const a=A.frames[i],b=B.frames[i]; if(b.calls>a.calls) callsHigher++; if(b.calls<a.calls) callsLower++; if(b.tris===a.tris+2*b.written) triExactlyDelta++; else triMismatch++; if(b.base!==a.base||b.h.mat!==a.h.mat||b.h.tint!==a.h.tint||b.h.param!==a.h.param||b.h.smoke!==a.h.smoke) prefixMismatch++; maxPAlp=Math.max(maxPAlp,b.pAlp); maxWritten=Math.max(maxWritten,b.written); maxBase=Math.max(maxBase,b.base); maxActive=Math.max(maxActive,b.active); maxOverwritten=Math.max(maxOverwritten,b.overwritten); maxTrunc=Math.max(maxTrunc,b.truncatedTail); if(b.written>0 && pairs.length<6) pairs.push({f:i+1,base:b.base,dmg:b.written,pAlp:b.pAlp,callsA:a.calls,callsB:b.calls,trisA:a.tris,trisB:b.tris,active:b.active,overwritten:b.overwritten,truncatedTail:b.truncatedTail}); }
const out={schema:'tincan-v441-fx-damage-combo-v1',file,explosions:24,enemies:24,frames:70,summary:{callsHigher,callsLower,triMismatch,triExactlyDelta,prefixMismatch,maxPAlp,maxWritten,maxBase,maxActive,maxOverwritten,maxTrunc,peakBaseNoDmg:A.peakBase,peakBaseWithDmg:B.peakBase},pairs,sampleFrames:B.frames.filter(x=>[1,12,25,30,40,52,70].includes(x.f)),errorsA:A.errs,errorsB:B.errs,warnsA:A.warns,warnsB:B.warns};
fs.writeFileSync(`${ROOT}/reports/v441/qa/ind_art2b_damage_art2b_combo.json`,JSON.stringify(out,null,1));
console.log(JSON.stringify(out.summary));
console.log('pairs',JSON.stringify(pairs));
console.log('peakWith',JSON.stringify({f:B.peakBase.f,base:B.peakBase.base,dmg:B.peakBase.dmg,pAlp:B.peakBase.pAlp,calls:B.peakBase.calls,tris:B.peakBase.tris,active:B.peakBase.active,written:B.peakBase.written,overwritten:B.peakBase.overwritten,truncatedTail:B.peakBase.truncatedTail}));

