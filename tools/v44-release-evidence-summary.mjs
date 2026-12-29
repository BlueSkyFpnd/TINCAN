#!/usr/bin/env node
import fs from 'node:fs';
import crypto from 'node:crypto';
const ROOT=process.cwd();
const rd=p=>JSON.parse(fs.readFileSync(ROOT+'/'+p,'utf8'));
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(ROOT+'/'+p)).digest('hex').toUpperCase();
const meta=p=>({path:p,bytes:fs.statSync(ROOT+'/'+p).size,sha256:sha(p)});
const R=rd('reports/v44/integration_v2/report_v2.json');
const RR=R.runtime.rc2FinalLabeled;
const docs=['README','RELEASE_NOTES','CHANGELOG','KNOWN_LIMITATIONS','ROLLBACK','ACCEPTANCE'];
const names={README:'docs/README_v44.0.0-3d.md',RELEASE_NOTES:'docs/RELEASE_NOTES_v44.0.0-3d.md',CHANGELOG:'docs/CHANGELOG_v44.0.0-3d.md',KNOWN_LIMITATIONS:'docs/KNOWN_LIMITATIONS_v44.0.0-3d.md',ROLLBACK:'docs/ROLLBACK_v44.0.0-3d.md',ACCEPTANCE:'docs/ACCEPTANCE_v44.0.0-3d.md'};
const formalDocuments={}; for(const d of docs) formalDocuments[d]=meta(names[d]);
const out={
 schema:'tincan-v44.0.0-3d-evidence-summary-v1',
 generatedAt:new Date().toISOString(),
 version:'v44.0.0-3d',
 status:'release package prepared; external release action requires Lead final GO',
 scope:'v43 four pure-visual 3D lanes union + published v43.1.0-onboarding F2 patch',
 releaseArtifacts:{releasePage:meta('candidates/v44/release_v44.0.0-3d_v2.html'),integratedV2:meta('candidates/v44/integrated_v2.html'),integratedV1ReadOnly:meta('candidates/v44/integrated_v1.html'),F2ReadOnly:meta('candidates/v431/F2_b1_fixed.html'),baselineV43:meta('index.v43.html'),rc2RuntimeOnlyZip:meta('dist/TINCAN-v44.0.0-3d.RC2.zip')},
 formalDocuments,
 packageIdentity:{entry:'index.v44.0.0-3d.html',manifest:meta('tmp/v44_release_rc2_stage/manifest.json'),serviceWorker:meta('tmp/v44_release_rc2_stage/sw.js'),cache:'tincan-v44.0.0-3d',format:'7 runtime files identical to RC2 + README + five formal docs + this evidence summary'},
 chiefValidation:{
  syntax:'Node vm.Script PASS for v2, release_v2 and root byte-identical test copy',
  staticAudit:R.staticAudit,
  runtimePureV2:R.runtime.pureV2,
  runtimeFinalLabeledRC2:RR,
  fxLiveActivationRC2:R.fxLiveRc2,
  fingerprints:R.fingerprints,
  fixedStageBudgets:R.budgets,
  rc2PackageSmoke:R.rc2Package.smoke
 },
 independentSentinel:{
  reportV2:meta('reports/v44/qa/integrated_v2_independent.md'),
  f2RealUiJson:meta('reports/v44/qa/integrated_v2_gameplay_ui.json'),
  f2RealUiMd:meta('reports/v44/qa/integrated_v2_gameplay_ui.md'),
  runtimeV2Independent:meta('reports/v44/qa/integrated_v2_runtime_independent.json'),
  runtimeV2Screenshot:meta('reports/v44/qa/integrated_v2_r3a_fade_independent.png'),
  rc2QuickCheck:meta('reports/v44/qa/integrated_v2_release_rc2_check.md'),
  rc2RuntimeIndependent:meta('reports/v44/qa/rc2_runtime_independent.json'),
  rc2RuntimeScreenshot:meta('reports/v44/qa/rc2_r3a_fade_independent.png'),
  results:{
   v2RealUi:'56/56 runtime interactions PASS: syntax1+render10+fresh-flow30+legacy-save15. F2 original four source-diff/TXT checks already passed on F2 fixed artifact and were not rerun on v2 copy; do not claim directly rerun 60/60 on v2.',
   v2Runtime:'21/21 independent; normal-play no injection about 1389ms hp2 fadeSmN32/fadeSmMin0.78 ring not weakened errors[]; page pure-merge VER=v43.1.0-onboarding.',
   v2ThreeSeed:'wave12 f1a5...; wave27 b560...; wave7 f967... equal to v43.',
   rc2Quick:'PASS: zip hash/size/7 entries/hashes; index=release_v2 byte-identical; only line14 title and line43 VER differ from pure v2; independent runtime21/21 final labels VER=v44.0.0-3d; normal-play about1307ms fadeSmN32/fadeSmMin0.78 ring not weakened errors[]; three seed fingerprints equal v43. F2 UI56 was run on pure v2 fixed bytes, not rerun on final-labeled RC2; whitelist same-source basis, not claim rerun.'
  }
 },
 finalArt:{
  artReview30:meta('docs/V44_ART_REVIEW_30_INTEGRATED_V2_FINAL_ART_CONFIRM.md'),
  artReview29V1:meta('docs/V44_ART_REVIEW_29_INTEGRATED_V1.md'),
  conclusion:'Xiubi final integrated_v2/release_v44_v2/RC2 PASS WITH NOTES, cleared for release with no regression; tutorial banner readable at top about5% and does not cover 3D subject/player ring/enemy/alert/HUD; movefire same as v1. Does not replace performance/final full acceptance.'
 },
 knownLimitations:{
  r3a:{disposition:'Lead waiver PASS WITH KNOWN LIMITATIONS, Stage A',selftest:'31/32',independent:'23/24',merged:'54/56=96.4% full-criteria; never write 32/32 or 100%',boundaries:['strong blast underfoot whitening physical transient groundY>=~.17/hiY>=~.995, merged1/56, batch_03 retained as FAIL','mild residual smoke delta .16 (+.01 over .15) boundary, merged1/56'],stageB:'not done, not counted'},
  surface:'cold_stabilizers v2 transitional baseline only, not final refinement; bespoke dedicated parts v2 not done; yaw40 near upper thresholds; R2a/R2b debts remain including integrated independent sandstone player sim4.39<4.5 and q0 debts (swamp sim4.30, sandstone4.39, q0 wilds/ruins R2a etc).',
  fx:'q>=1 new smoke atlas first-build independent48-68.7ms preheat WARN; q0 lazy only avoids startup, runtime switch one-time rebuild; hardware three-tier240/p99/1%low/long frames/VRAM, full-lane worst-case, full integrated trail/casings/explosion combination and 36run not finally closed; FX4a/4b hardware WARN; stretch not done not counted.',
  bossLandmarks:'BOSS v3 hardware/Gate/36run/>=4/5 human silhouette blind test still open; landmarks independent perf/multiseed/moving occlusion/gameplay collision path confirmation; natural non-furnace BOSS+enemy crowds etc open.',
  other:'v44 manual rAF calm pixel/full card-pause-save-continue专项/real devices not fully independent; v2 F2 real UI56 only runtime subset; F2-special4 not rerun on v2. This evidence summary is not a final all-green release acceptance.'
 },
 releaseBoundary:{rootV43Untouched:true,rootV431PackagesUntouched:true,rootManifestSwStillV43:true,rootIndexV44StillIntegratedV1:true,commitOrPush:false,note:'Final zip package is independent; root PWA not switched by packaging. External release action requires Lead final GO.'}
};
const f='reports/v44/release/EVIDENCE_SUMMARY_v44.0.0-3d.json';
fs.writeFileSync(f,JSON.stringify(out,null,1));
console.log('written',fs.statSync(f).size);
