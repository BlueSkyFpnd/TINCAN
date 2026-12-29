// muzzle q0 懒建：qlt=0 起步不得创建 InstancedMesh/FX.muzzles 槽；q0→q2 切档在 glFxUpdate 补建并可正常发射/计数；gl0 不建。
import fs from 'node:fs';
import { openGame, step, ROOT } from '../reports/v44/fx/tools/fx-harness.mjs';
const file = 'tmp/v441_muzzle_run/fx_damage_smoke_v1art2b.html';
const Q0 = { auto: 1, wave: 7, ff: 0, qlt: 0, gl: 1, zoom: 1.4, tilt: 33, yaw: 0, seed: 43, art: 'rustforge' };
const out = { schema: 'tincan-v441-fx-muzzle-q0lazy-v1', generatedAt: new Date().toISOString(), file };
{
  const g = await openGame({ file, query: Q0 });
  try {
    await step(g, 3);
    out.q0 = await g.browser.ev(`(() => { const F=GL.fx; return { perf:OPT.perf, hasMuzzleMesh:!!F.muzzleMesh, muzzlesLen:F.muzzles.length, muzzleActive:F.muzzleActive??null, hasDmgSmoke:!!F.dmgSmoke, dmgPool:F.dmgSmoke?F.dmgSmoke.pool.length:0, calls:GL.renderer.info.render.calls, tris:GL.renderer.info.render.triangles, textures:GL.renderer.info.memory.textures, glErr:GL.renderer.getContext().getError() }; })()`);
    await g.browser.ev(`(() => { OPT.perf=2; return true; })()`); await step(g, 3);
    out.q2AfterToggle = await g.browser.ev(`(() => { const F=GL.fx; glFxOnMuzzle(P.x, P.y, P.tang, 1); return { perf:OPT.perf, hasMuzzleMesh:!!F.muzzleMesh, muzzlesLen:F.muzzles.length, cap:F.muzzleCap||null, activeBeforeStep:F.muzzles.filter(m=>m.until>S.t).length, hasDmgSmoke:!!F.dmgSmoke, dmgPool:F.dmgSmoke?F.dmgSmoke.pool.length:0, glErr:GL.renderer.getContext().getError() }; })()`);
    await step(g, 1);
    out.q2AfterFire = await g.browser.ev(`(() => { const F=GL.fx; return { active:F.muzzleActive, peak:F.muzzlePeak, spawns:F.muzzleSpawns, overwritten:F.muzzleOverwritten, meshCount:F.muzzleMesh.count, meshVisible:F.muzzleMesh.visible, calls:GL.renderer.info.render.calls, tris:GL.renderer.info.render.triangles, glErr:GL.renderer.getContext().getError() }; })()`);
    out.errors = g.errors.slice(); out.warns = g.warns.slice(0, 5);
  } catch (e) { out.error = String(e && e.stack || e); out.errors = g.errors.slice(); }
  await g.close();
}
fs.writeFileSync(`${ROOT}/reports/v441/qa/ind_art2b_damage_art2b_q0lazy.json`, JSON.stringify(out, null, 1));
console.log(JSON.stringify(out));

