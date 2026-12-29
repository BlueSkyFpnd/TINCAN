import fs from 'node:fs';
import { openGame, step, shot, ROOT } from '../reports/v44/fx/tools/fx-harness.mjs';
const out='reports/v441/qa/ind_art2b_shots_damage_gl0_rep/'; fs.mkdirSync(`${ROOT}/${out}`,{recursive:true});
const q={auto:1,wave:7,ff:0,qlt:2,gl:0,zoom:1.4,tilt:33,yaw:0,seed:43,art:'rustforge',demo:1};
const files=[['v43','index.v43.html'],['cand','tmp/v441_muzzle_run/fx_damage_smoke_v1art2b.html']];
const rounds=[]; const n=4;
for(let r=1;r<=n;r++){ const row={round:r}; for(const [who,file] of files){ const g=await openGame({file,query:q}); try{ await step(g,300); await shot(g,`${out}${who}_r${r}.png`); row[who]={errors:g.errors.length,warns:g.warns.length}; }catch(e){ row[who]={error:String(e)}; } await g.close(); } rounds.push(row); console.log('round',r,JSON.stringify(row)); }
fs.writeFileSync(`${ROOT}/reports/v441/qa/ind_art2b_damage_art2b_gl0_repeat.json`,JSON.stringify({schema:'tincan-v441-fx-damage-gl0-repeat-v1',fileForCandidate:files[1][1],n,rounds},null,1));

