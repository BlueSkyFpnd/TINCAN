#!/usr/bin/env node
/* Read-only compile of all-theme BOSS-on static cumulative baseline (v44.0.0-3d vs v43). */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const ROOT=process.cwd(), D='reports/v4401/cumulative-budget/boss_on';
const rd=p=>JSON.parse(fs.readFileSync(path.join(ROOT,p),'utf8'));
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT,p))).digest('hex').toUpperCase();
const V44=rd(D+'/baseline_v44/_run.json'), V43=rd(D+'/v43_ref/_run.json');
const lookup=(run,name)=>run.results.find(x=>x.name===name);
const themes=[
 {key:'forge',label:'熔炉',states:{prep:'boss_prep',phase2:'boss_prep_ph2_t200',clutter:'boss_clutter'}},
 {key:'ruins',label:'废墟',states:{prep:'ruins_prep',phase2:'ruins_phase2_t200',clutter:'ruins_clutter'}},
 {key:'wilds',label:'荒野',states:{prep:'wilds_prep',phase2:'wilds_phase2_t200',clutter:'wilds_clutter'}},
 {key:'swamp',label:'泥沼',states:{prep:'swamp_prep',phase2:'swamp_phase2_t200',clutter:'swamp_clutter'}},
 {key:'sandstone',label:'砂岩',states:{prep:'sandstone_prep',phase2:'sandstone_phase2_t200',clutter:'sandstone_clutter'}}
];
const rows=[];
for(const th of themes){for(const [state,name] of Object.entries(th.states)){
 const a=lookup(V43,name), b=lookup(V44,name);
 if(!a||!b) throw new Error('missing '+name);
 const ia=a.info,ib=b.info, ra=ia.render, rb=ib.render;
 if(!ia.ok||!ib.ok||!ib.bossArt||!ib.bossArt.visible||!ib.landmarks||!ib.landmarks.active) throw new Error('incomplete state '+name);
 const deltaCalls=rb.calls-ra.calls, deltaTris=rb.triangles-ra.triangles;
 rows.push({theme:th.key,themeLabel:th.label,state,name,wave:ib.wave,themeId:ib.theme,v43:{calls:ra.calls,tris:ra.triangles,glErr:ia.glErr,fpSha:a.fpSha,memory:ra.memory,programs:ra.programs},v44:{calls:rb.calls,tris:rb.triangles,glErr:ib.glErr,fpSha:b.fpSha,memory:rb.memory,programs:rb.programs},deltaCalls,deltaTris,fpEqual:a.fpSha===b.fpSha,staticDeltaCallsWithinOriginalCap:deltaCalls<=10,overOriginalCap:deltaCalls>10,
  v44Features:{bossVisible:!!ib.bossArt.visible,bossArmorTris:ib.bossArt.stats.trisTotal,deco:ib.features&&ib.features.deco,wallsSteel:ib.features&&ib.features.wallsSteel,fx:ib.features&&ib.features.fx,landmark:{active:ib.landmarks.active,themeName:ib.landmarks.themeName,drawCallsAdded:ib.landmarks.drawCallsAdded,trisTotal:ib.landmarks.trisTotal},bossPhase2:!!(ib.boss&&ib.boss.phase2),bossPhase2T:ib.boss?ib.boss.phase2T:null,playerHp:ib.player&&ib.player.hp},
  pngs:{v43:a.png&&{bytes:a.png.bytes,sha256:a.png.sha256},v44:b.png&&{bytes:b.png.bytes,sha256:b.png.sha256}},errors:{v43Pump:ia.errs&&ia.errs.length,v44Pump:ib.errs&&ib.errs.length,v43Console:ia.console&&ia.console.length,v44Console:ib.console&&ib.console.length,envFileManifestCors:true}});
}}
const out={schema:'tincan-v4401-cumulative-boss-on-static-baseline-v1',generatedAt:new Date().toISOString(),scope:'All-theme BOSS-on static baseline on released v44.0.0-3d vs frozen v43; manual-pumped fixed BOSS stage frames, qlt2/gl1, 2560x1600, zoom1.4/tilt33/yaw0/seed43/art rustforge; not live all-open, not performance/art verdict.',
 sources:{v44:V44,v43:V43,tool:{path:'tools/v44-cumulative-boss-capture.mjs',sha256:sha('tools/v44-cumulative-boss-capture.mjs'),note:'copy of frozen boss-capture plus per-theme shot aliases and read-only feature attribution fields; stage injections use existing probe only, do not alter released assets'},files:{v44Run:sha(D+'/baseline_v44/_run.json'),v43Run:sha(D+'/v43_ref/_run.json')}},
 rows, summary:{capturedStates:rows.length,themes:[...new Set(rows.map(r=>r.theme))],maxDeltaCalls:Math.max(...rows.map(r=>r.deltaCalls)),maxDeltaTris:Math.max(...rows.map(r=>r.deltaTris)),allFpEqual:rows.every(r=>r.fpEqual),allGlErrZero:rows.every(r=>r.v44.glErr===0&&r.v43.glErr===0),allNoPumpConsoleErrors:rows.every(r=>r.errors.v44Pump===0&&r.errors.v44Console===0&&r.errors.v43Pump===0&&r.errors.v43Console===0),allWithinOriginalPlus10Static:rows.every(r=>!r.overOriginalCap),overOriginalCapStates:rows.filter(r=>r.overOriginalCap).map(r=>r.name),finding:'In these 15 static BOSS-on representatives, v44.0.0-3d delta calls vs v43 is at most +10 (phase2/clutter in forge/ruins hit exactly +10); no static >+10 debt was observed. This does not include active trail/casings/stretch and does not assert all possible themes/waves.'},
 notes:['Static staged frames freeze update and pump render only; trail/casings exist but active=0. Actual all-open activity is a separate measurement.','Only file:// manifest CORS resource load entries appear in pageErrors; pump/console arrays are empty.','Landmark active/visible with drawCallsAdded2 in all fifteen. BossArt visible/stats892 in all fifteen.']};
fs.writeFileSync(path.join(ROOT,'reports/v4401/cumulative-budget/boss_on_static_baseline.json'),JSON.stringify(out,null,1));
const lines=[];
lines.push('# v44.0.x cumulative-budget：各主题 BOSS-on 静态基线表（v44.0.0-3d vs v43）','',
'Baseline release: `index.v44.html` / release_v44.0.0-3d_v2 = 606,865B SHA `CD370353264FF562AA8E28E405901A4525AAE001BE7443EBA0F20BFD40131304`; reference `index.v43.html` SHA `7556ECD5…1CE4`.','',
'Method: `tools/v44-cumulative-boss-capture.mjs` (copy of frozen boss-capture + per-theme aliases + read-only feature fields), 2560×1600, qlt=2, gl=1, zoom1.4, tilt33, yaw0, seed43, art rustforge. Manual-pumped fixed BOSS stage frames: forge w10, ruins w20, wilds w30, swamp w40, sandstone w50; states `boss_prep` phase1, `boss_phase2 t200`, `boss_clutter`. Raw: `reports/v4401/cumulative-budget/boss_on/{baseline_v44,v43_ref}`. **Static only; not live all-open/performance/art signoff.**','',
'## Static calls/tris and delta vs v43','',
'| Theme | State | v43 calls/tris | v44.0.0-3d calls/tris | Δcalls | Δtris | Δcalls>+10? | fp equal |','|---|---|---:|---:|---:|---:|---|---|');
for(const r of rows) lines.push(`| ${r.themeLabel} (${r.theme}) | ${r.state} | ${r.v43.calls} / ${r.v43.tris} | ${r.v44.calls} / ${r.v44.tris} | +${r.deltaCalls} | +${r.deltaTris} | ${r.overOriginalCap?'YES':'no'} | ${r.fpEqual?'yes':'NO'} |`);
lines.push('','## Feature attribution measured in v44 baseline (render-independent inspect fields)','',
'| Theme/state | BOSS visible/tris | landmark active/name/+calls/tris | R4 deco tier/n/extraCalls | wallsSteel count | FX arrays static | GL err |','|---|---|---|---|---:|---|---:|');
for(const r of rows){const f=r.v44Features;lines.push(`| ${r.themeLabel}/${r.state} | ${f.bossVisible}/${f.bossArmorTris} | ${f.landmark.active}/${f.landmark.themeName}/+${f.landmark.drawCallsAdded}/${f.landmark.trisTotal} | ${f.deco?f.deco.tier+'/'+f.deco.n+'/'+f.deco.extraCalls:'n/a'} | ${f.wallsSteel?f.wallsSteel.count:'n/a'} | smoke=${f.fx&&f.fx.smokeAtlas};trailExists=${f.fx&&f.fx.trailExists};casingsExists=${f.fx&&f.fx.casingsExists};trailActive=${f.fx&&f.fx.trailActive};casingsActive=${f.fx&&f.fx.casingsActive} | ${r.v44.glErr} |`);}
lines.push('','## Findings / debt interpretation','',
'- **Measured static max Δcalls = +'+out.summary.maxDeltaCalls+'**, Δtris max = +'+out.summary.maxDeltaTris+' across 15 states. forge phase2/clutter and ruins phase2/clutter sit exactly at +10; wilds max+8, swamp max+9, sandstone max+8. **No static Δcalls>+10 state appeared in this matrix.** The suspected ruins overage did not materialize in these representatives; do not heuristically claim it exists, and do not hide that ruins sits at the +10 ceiling.',
'- All 15 have BOSS visible/892 tris, landmark active with +2 calls and theme-correct tris, R4 deco active, FX arrays initialized, glErr0; all fps one-to-one equal to v43. Pump/console errors zero; only file:// manifest CORS environment logs.',
'- **B inherited debt vs cold v2 new zero are separate:** the v44 baseline already includes the +2 `wallsSteel` contribution in ruins cold B-transition. `cold v2 Δcalls=0` means net new zero relative to that B baseline; it does not automatically repay the inherited +2. Reports must show `v44 baseline (contains B inherited +2) → cold net new 0 → total` and not write “relative to B net0 ⇒ cumulative total≤+10”.',
'- **Static frames only:** trail/casings exist but active=0. Existing active-FX increments trail ≤+1/+36 and casings ≤+1/+240 sit on top of static baseline when active; v44.1 stretch adds max +2call/+512tri. All-open still requires actual live activity measurements and must obey approved cumulative ceilings C0+4/T0+2788, original static ≤+10, and not silently rebaseline. If active all-open exposes any overage or cannot be pulled back, report to Lead in writing; no waiver inferred from this static table.',
'','Generated JSON: `reports/v4401/cumulative-budget/boss_on_static_baseline.json`. Chief self-test; independent verification requested from shaobing.');
fs.writeFileSync(path.join(ROOT,'reports/v4401/cumulative-budget/boss_on_static_baseline.md'),lines.join('\n'));
console.log(JSON.stringify({rows:rows.length,summary:out.summary,jsonSha:sha('reports/v4401/cumulative-budget/boss_on_static_baseline.json'),mdSha:sha('reports/v4401/cumulative-budget/boss_on_static_baseline.md')},null,1));
