#!/usr/bin/env node
/* v44 integrated_v1 runtime budget audit from two boss-capture runs (v43 vs integrated). Read-only on captures. */
import fs from 'node:fs';
import path from 'node:path';
const ROOT = process.cwd();
const I = JSON.parse(fs.readFileSync(path.join(ROOT, 'reports/v44/integration_v2/boss_states_release/_run.json'), 'utf8'));
const B = JSON.parse(fs.readFileSync(path.join(ROOT, 'reports/v44/integration/boss_states_v43ref/_run.json'), 'utf8'));
const expected = {
  boss_prep: { deltaCalls: 9, deltaTris: 2456, components: 'BOSS v3 +5/+1580 + R4 deco +2/+92 + landmarks +2/+784' },
  boss_prep_ph2_t200: { deltaCalls: 10, deltaTris: 2492, components: 'BOSS v3 incl. smoke +6/+1616 + R4 deco +2/+92 + landmarks +2/+784' },
  boss_prep_q1: { deltaCalls: 9, deltaTris: 2456, components: 'BOSS v3 +5/+1580 + R4 deco +2/+92 + landmarks +2/+784' },
  boss_prep_q0: { deltaCalls: 3, deltaTris: 892, components: 'BOSS v3 +3/+892 only; deco qlt0 adds 0, landmarks inactive, FX lazy/no new call' },
  boss_clutter: { deltaCalls: 10, deltaTris: 2492, components: 'BOSS v3 phase2 +6/+1616 + R4 deco +2/+92 + landmarks +2/+784' },
  boss_clear: { deltaCalls: 9, deltaTris: 2456, components: 'BOSS v3 +5/+1580 + R4 deco +2/+92 + landmarks +2/+784' },
};
const rows = [];
for (const ir of I.results) {
  const br = B.results.find(x => x.name === ir.name);
  const ic = ir.info.render, bc = br.info.render;
  const env = (ir.pageErrors || []).filter(x => !/manifest|ERR_FAILED/.test(x));
  const decoL = ir.info.landmarks || null;
  rows.push({
    name: ir.name, stage: ir.params.stage || null, qlt: ir.params.qlt ?? 2,
    v43: { calls: bc.calls, tris: bc.triangles, fpSha: br.fpSha },
    integrated: { calls: ic.calls, tris: ic.triangles, fpSha: ir.fpSha, glErr: ir.info.glErr, gpu: ir.gpu.renderer, renderMemory: ic.memory, programs: ic.programs, bossArt: ir.info.bossArt ? { stats: ir.info.bossArt.stats, smokeCount: ir.info.bossArt.smoke.count, open: ir.info.bossArt.open } : null, landmarks: decoL ? { active: decoL.active, drawCallsAdded: decoL.drawCallsAdded || 0, trisTotal: decoL.trisTotal || 0 } : null },
    delta: { calls: ic.calls - bc.calls, tris: ic.triangles - bc.triangles },
    expected: expected[ir.name],
    sameFp: br.fpSha === ir.fpSha,
    integratedPumpErrors: ir.info.errs || [], integratedConsole: ir.info.console || [], nonEnvironmentLogErrors: env,
  });
}
const checks = {
  allSixCaptured: rows.length === 6,
  allSameFingerprint: rows.every(r => r.sameFp),
  allDeltasMatchAdditiveExpected: rows.every(r => r.expected && r.delta.calls === r.expected.deltaCalls && r.delta.tris === r.expected.deltaTris),
  allSameScreenCallsWithin10: rows.every(r => r.delta.calls <= 10),
  q0BossOnlyAdds3Calls: rows.find(r => r.name === 'boss_prep_q0').delta.calls === 3 && rows.find(r => r.name === 'boss_prep_q0').integrated.landmarks.active === false,
  noPumpConsoleOrNonEnvErrors: rows.every(r => r.integratedPumpErrors.length === 0 && r.integratedConsole.length === 0 && r.nonEnvironmentLogErrors.length === 0),
  glErrZeroAll: rows.every(r => r.integrated.glErr === 0),
};
const out = { schema: 'tincan-v44-integration-v2-rc2-budgets-v1', generatedAt: new Date().toISOString(), tool: 'reports/v44/boss/tools/boss-capture.mjs', integrated: { testedFile: I.file, sha256: I.fileSha256, bytes: I.fileBytes }, v43: { file: 'index.v43.html', sha256: B.fileSha256, bytes: B.fileBytes }, rows, checks, summary: { passed: Object.values(checks).filter(Boolean).length, total: Object.keys(checks).length, allPass: Object.values(checks).every(Boolean) }, notes: ['RC2 final-labeled integrated_v2 (with F2 onboarding) tested against frozen v43 reference in fixed BOSS stages.', 'Only file:// manifest CORS/resource-load environmental logs are omitted from nonEnvironmentLogErrors; pump errors and console messages are empty.', 'This is an additive runtime budget self-test, not a performance/preheat approval.'] };
fs.writeFileSync(path.join(ROOT, 'reports/v44/integration_v2/budgets_release_v2.json'), JSON.stringify(out, null, 1));
for (const r of rows) console.log(r.name.padEnd(22), 'v43', (r.v43.calls + '/' + r.v43.tris).padEnd(11), 'int', (r.integrated.calls + '/' + r.integrated.tris).padEnd(11), 'delta +' + r.delta.calls + '/+' + r.delta.tris, 'sameFp=' + r.sameFp, 'glErr=' + r.integrated.glErr);
console.log(JSON.stringify({ summary: out.summary, checks }, null, 1));
process.exit(out.summary.allPass ? 0 : 1);
