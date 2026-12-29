#!/usr/bin/env node
/* shots-v43.mjs — TINCAN 基线/对比截图采集（CDP，硬件 GPU，2560×1600 原生）
 *
 * 用法：
 *   node tools/shots-v43.mjs --file=index.v42.html --outdir=shots/v43_baseline
 *   node tools/shots-v43.mjs --file=index.v42.html --outdir=shots/_debug --only=cards,over
 * 说明：
 *   - 每个场景独立新开 Chrome（新 profile，localStorage 干净，标题不会出现"继续"）；
 *   - 视口由 CDP Emulation 固定为 2560×1600、DPR=1，截图 1:1 输出 2560×1600 PNG；
 *   - 探针在 document-start 注入固定种子（Math.random=mulberry32(seed)，默认 1），
 *     战斗/UI 场景用 update(1/60) 快进（先 hurtPlayer=no-op 防挂机玩家中途死亡），
 *     页面内的固定复现步骤见每个 shot 的 setup 记录；截图前冻结 update 保证画面稳定；
 *   - 写 manifest.json 与 index.md（URL 参数、GPU 串、视口、PNG 实测尺寸、字节数、场景状态）。
 *   - 若未拿到硬件 GPU（SwiftShader 等）默认报错中止；--allow-software 可显式放行（仅做冒烟）。
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchBrowser, perfProbeSource, GPU_PROBE_EXPR, classifyGpu, sleep } from './cdp-lite.mjs';

const ROOT = process.cwd();
const A = {};
for (const a of process.argv.slice(2)) {
  if (!a.startsWith('--')) continue;
  const s = a.slice(2); const i = s.indexOf('=');
  if (i >= 0) A[s.slice(0, i)] = s.slice(i + 1); else A[s] = true;
}
const FILE = A.file || 'index.v42.html';
const OUTDIR = path.resolve(ROOT, A.outdir || 'shots/v43_baseline');
const W = +(A.width || 2560), H = +(A.height || 1600), DPR = +(A.dpr || 1);
const SEED = A['no-seed'] ? 0 : +(A.seed || 1);
const HEADED = A.headed === true || A.headed === '1';
const ALLOW_SW = A['allow-software'] === true || A['allow-software'] === '1';

const Q2 = { qlt: 2, yaw: 40 };

/* 每个 shot：query 为原生 URL 参数（auto/wave/qlt/yaw/tilt/gl），ff 为探针快进帧数（1 帧=1/60s），
 * pre 为页面内准备代码（可引用游戏全局），settleMs 为准备后让真实 rAF 跑的时长，然后冻结 update 再截图。 */
const SHOTS = [
  { key: 'title', file: 'v42_ui_title.png', name: '标题界面', query: {}, ff: 0, pre: null, settleMs: 1500,
    note: '新 profile，无存档；默认标题（开始/设置/车库）' },
  { key: 'hud', file: 'v42_ui_hud_wave07_q2_yaw40.png', name: 'HUD（游戏内）', query: { auto: 1, wave: 7, ...Q2 }, ff: 60, pre: null, settleMs: 250,
    note: 'wave7 开局约 1s：波次横幅 + HUD + 3D 世界 + 2D 叠加层' },
  { key: 'wave07', file: 'v42_wave07_regular_furnace_q2_yaw40.png', name: '常规波 wave7 / 熔炉主题', query: { auto: 1, wave: 7, ...Q2 }, ff: 420, pre: null, settleMs: 300,
    note: 'wave7（主题 1 熔炉），快进 420 帧=7s，整波敌人 11 只已出场' },
  { key: 'wave25', file: 'v42_wave25_regular_sandstone_q2_yaw40.png', name: '常规波 wave25 / 砂岩主题 / 高画质', query: { auto: 1, wave: 25, ...Q2 }, ff: 900, pre: null, settleMs: 300,
    note: 'wave25（主题 4 砂岩），快进 900 帧=15s，22 只重装敌人已出场' },
  { key: 'boss10', file: 'v42_boss_wave10_furnace_q2_yaw40.png', name: 'BOSS wave10 / 熔炉', query: { auto: 1, wave: 10, ...Q2 }, ff: 420, pre: null, settleMs: 300,
    note: 'BOSS 要塞波 wave10（熔炉），快进 420 帧=7s' },
  { key: 'boss20', file: 'v42_boss_wave20_ruins_q2_yaw40.png', name: 'BOSS wave20 / 废墟', query: { auto: 1, wave: 20, ...Q2 }, ff: 480, pre: null, settleMs: 300,
    note: 'BOSS 要塞波 wave20（废墟），快进 480 帧=8s' },
  { key: 'boss30', file: 'v42_boss_wave30_wilds_q2_yaw40.png', name: 'BOSS wave30 / 荒野', query: { auto: 1, wave: 30, ...Q2 }, ff: 600, pre: null, settleMs: 300,
    note: 'BOSS 要塞波 wave30（荒野），快进 600 帧=10s' },
  { key: 'swamp12', file: 'v42_theme_swamp_wave12_q2_yaw40.png', name: '泥沼主题 wave12（水最多）', query: { auto: 1, wave: 12, ...Q2 }, ff: 600, pre: null, settleMs: 300,
    note: 'wave12（主题 2 泥沼），快进 600 帧=10s，高画质平面反射+bloom' },
  { key: 'garage', file: 'v42_garage_q2.png', name: '车库（改装车间）', query: { qlt: 2, yaw: 40 }, ff: 0, pre: "S.mode='garage'; gSlot=0; paused=false; return {ok:true,mode:S.mode};", settleMs: 600,
    note: '标题 → 车库：车体页（gSlot=0），右下成品预览' },
  { key: 'cards', file: 'v42_ui_cards_wave07_q2.png', name: 'UI 选卡', query: { auto: 1, wave: 7, ...Q2 }, ff: 420, pre: "enemies=[]; spawnQ=[]; S.mode='play'; checkWave(); return {ok:true,mode:S.mode,cards:cards.length};", settleMs: 1300,
    note: '快进 7s 后清场触发 checkWave() → 选卡界面（S.mode=cards）' },
  { key: 'over', file: 'v42_ui_over_wave07_q2.png', name: 'UI 结算（游戏结束）', query: { auto: 1, wave: 7, ...Q2 }, ff: 420, pre: "P.hp=0; gameOver(); return {ok:true,mode:S.mode};", settleMs: 1300,
    note: '快进 7s 后 P.hp=0; gameOver() → 结算界面（S.mode=over）' },
  { key: 'qlt_mid', file: 'v42_wave25_q1_mid_yaw40.png', name: '中画质 wave25', query: { auto: 1, wave: 25, qlt: 1, yaw: 40 }, ff: 900, pre: null, settleMs: 300,
    note: 'wave25，qlt=1（中：bloom + 隔帧 1/3 反射）' },
  { key: 'qlt_low', file: 'v42_wave25_q0_low_yaw40.png', name: '低画质 wave25', query: { auto: 1, wave: 25, qlt: 0, yaw: 40 }, ff: 900, pre: null, settleMs: 300,
    note: 'wave25，qlt=0（低：无 bloom、无反射、512 阴影）' },
  { key: 'gl0_wave07', file: 'v42_gl0_2d_wave07_q2_yaw40.png', name: '?gl=0 2D 回退 wave7', query: { auto: 1, wave: 7, gl: 0, ...Q2 }, ff: 420, pre: null, settleMs: 300,
    note: 'Canvas2D 回退，wave7 快进 7s' },
  { key: 'gl0_wave25', file: 'v42_gl0_2d_wave25_q2_yaw40.png', name: '?gl=0 2D 回退 wave25', query: { auto: 1, wave: 25, gl: 0, ...Q2 }, ff: 900, pre: null, settleMs: 300,
    note: 'Canvas2D 回退，wave25 快进 15s' },
];

function pngSize(buf) {
  if (buf.length < 24 || buf.readUInt32BE(0) !== 0x89504e47) return null;
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}

async function captureOne(shot) {
  const t0 = Date.now();
  const browser = await launchBrowser({ headed: HEADED, width: W, height: H, dsf: 1 });
  try {
    await browser.setViewport(W, H, DPR);
    await browser.send('Page.addScriptToEvaluateOnNewDocument', { source: perfProbeSource(SEED) });
    const fileHref = pathToFileURL(path.resolve(ROOT, FILE)).href;
    const qs = Object.entries(shot.query).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
    const url = fileHref + (qs ? '?' + qs : '');
    await browser.navigate(url + '?_=' + Date.now());

    let ready = false;
    for (let i = 0; i < 120; i++) {
      ready = await browser.ev(`(() => { try { return typeof __PERF__ !== 'undefined' && typeof S !== 'undefined' && !!S && !!S.mode; } catch (e) { return false; } })()`);
      if (ready) break;
      await sleep(100);
    }
    if (!ready) throw new Error('页面未就绪: ' + url);
    const gpu = await browser.ev(GPU_PROBE_EXPR);
    const cls = classifyGpu(gpu);
    if (!cls.hardware && !ALLOW_SW) throw new Error(`非硬件 GPU: ${gpu && gpu.renderer}（加 --allow-software 可放行）`);
    await sleep(250);

    // 准备场景
    let prep = null;
    if (shot.ff > 0) {
      prep = await browser.ev(`(() => { try { hurtPlayer = function(){}; let done=0; for (let i=0;i<${shot.ff | 0};i++){ update(1/60); done=i+1; if(S.mode!=='play') break; } return {ok:true, ffDone:done, mode:S.mode, wave:S.wave, enemies:enemies.length, spawnQ:spawnQ.length, bullets:bullets.length}; } catch(e){ return {ok:false, err:String(e)}; } })()`);
      if (!prep || !prep.ok) throw new Error('快进失败: ' + JSON.stringify(prep));
    }
    if (shot.pre) {
      const pre = await browser.ev(`(() => { try { ${shot.pre} } catch(e){ return {ok:false, err:String(e)+' | '+String(e.stack||'').split('\\n').slice(0,3).join(' | ')}; } })()`);
      if (!pre || !pre.ok) throw new Error('pre 失败: ' + JSON.stringify(pre));
      prep = { ...(prep || {}), pre };
    }
    await sleep(shot.settleMs || 300);
    // 冻结逻辑，画面稳定后再截图
    await browser.ev(`(() => { try { update = function(){}; } catch(e) {} return true; })()`);
    await sleep(350);

    const scene = await browser.ev(`(() => { try { return { mode:S.mode, wave:S.wave, theme:S.theme, themeName: (typeof THEMES!=='undefined' && THEMES[S.theme]) ? THEMES[S.theme].n : null, waveType:S.waveType, enemies:enemies.length, spawnQ:spawnQ.length, bullets:bullets.length, parts:parts.length, kills:S.kills, score:S.score, simT:+(+S.t).toFixed(2), paused, perfOpt:OPT.perf, yaw:OPT.yaw, tilt:OPT.tilt, renderGL:RENDER_GL }; } catch(e){ return {error:String(e)}; } })()`);
    const viewport = await browser.ev(`(() => ({ innerWidth, innerHeight, dpr:devicePixelRatio, screenW:screen.width, screenH:screen.height, cvW:cv.width, cvH:cv.height, glW:(typeof GL!=='undefined' && GL && GL.canvas)?GL.canvas.width:null, glH:(typeof GL!=='undefined' && GL && GL.canvas)?GL.canvas.height:null, renderGL:RENDER_GL, GW, GH, K, W, H, perfOpt:OPT.perf, yaw:OPT.yaw, tilt:OPT.tilt }))()`);

    const shotRes = await browser.send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false });
    const buf = Buffer.from(shotRes.data, 'base64');
    const dim = pngSize(buf);
    fs.mkdirSync(OUTDIR, { recursive: true });
    const outFile = path.join(OUTDIR, shot.file);
    fs.writeFileSync(outFile, buf);

    const rec = {
      key: shot.key, file: shot.file, name: shot.name, note: shot.note,
      urlParams: shot.query, url,
      probe: { ffFrames: shot.ff, ffSeconds: +(shot.ff / 60).toFixed(2), pre: shot.pre || null, settleMs: shot.settleMs || 300, freezeAfterSettle: true },
      gpu: { renderer: gpu.renderer, vendor: gpu.vendor, version: gpu.version, hardware: cls.hardware },
      viewport, scene, png: { width: dim && dim.w, height: dim && dim.h, bytes: buf.length }, prep,
      elapsedSec: +((Date.now() - t0) / 1000).toFixed(1),
    };
    console.log(`${shot.key.padEnd(11)} ${shot.file.padEnd(46)} ${dim ? dim.w + 'x' + dim.h : '?'} ${(buf.length / 1024).toFixed(0)}KB scene=${JSON.stringify({ mode: scene.mode, wave: scene.wave, theme: scene.themeName, enemies: scene.enemies, renderGL: scene.renderGL })} (${rec.elapsedSec}s)`);
    return rec;
  } finally {
    await browser.close();
  }
}

function writeIndex(records) {
  const gpu = records.find((r) => r.gpu && r.gpu.renderer)?.gpu.renderer || '(未知)';
  const ok = records.filter((r) => r.png && r.png.width === W && r.png.height === H).length;
  const lines = [];
  lines.push('# TINCAN v42 基线截图（shots/v43_baseline/）');
  lines.push('');
  lines.push(`- 采集时间：${new Date().toISOString()}`);
  lines.push(`- 被检页面：\`${FILE}\`（v42 基线）；对比时用 \`--file=index.v43.html\` 重跑同清单`);
  lines.push(`- 采集工具：\`tools/shots-v43.mjs\`（Node ${process.version}，CDP；headless=new + --enable-gpu + --use-angle=d3d11，硬件 GPU）`);
  lines.push(`- 视口：${W}×${H}，DPR=${DPR}（CDP Emulation 固定；画布 cv=${W * DPR}×${H * DPR}，截图 1:1 输出 ${W}×${H} PNG；本机硬件 GPU 支持 2560×1600 原生截图，不需要 1280×720 降级）`);
  lines.push(`- 通过 WEBGL_debug_renderer_info 实测（每张都记录）：\`${gpu}\``);
  lines.push(`- 固定种子：${SEED || '未固定'}（探针在 document-start 用 mulberry32 覆盖 Math.random）`);
  lines.push(`- 截图前状态：战斗/UI 场景先 \`hurtPlayer=no-op\` → \`update(1/60)\` 快进 ff 帧 → 可选 pre（选卡/结算/车库）→ 真实 rAF 等待 settleMs → \`update=no-op\` 冻结 → 再截图`);
  lines.push(`- 结果：${records.length} 张，其中 ${ok} 张实测 PNG 尺寸 = ${W}×${H}`);
  lines.push('');
  lines.push('| # | 文件 | 场景 | URL 参数 | 探针快进/准备 | 画面状态（截图时） | PNG | 大小 |');
  lines.push('|---|---|---|---|---|---|---|---|');
  records.forEach((r, i) => {
    const qs = Object.keys(r.urlParams).length ? '`?' + Object.entries(r.urlParams).map(([k, v]) => `${k}=${v}`).join('&') + '`' : '（无参数）';
    const probe = [r.probe.ffFrames ? `ff=${r.probe.ffFrames}帧(${r.probe.ffSeconds}s)` : null, r.probe.pre ? 'pre: ' + r.probe.pre.replace(/\|/g, '\\|').replace(/\n/g, ' ') : null, `settle=${r.probe.settleMs}ms`, '后冻结 update'].filter(Boolean).join('；');
    const st = r.scene && !r.scene.error ? `mode=${r.scene.mode}, wave=${r.scene.wave}, theme=${r.scene.themeName}, 敌人=${r.scene.enemies}/${r.scene.spawnQ}排队, GL=${r.scene.renderGL}, qlt=${r.scene.perfOpt}` : JSON.stringify(r.scene);
    lines.push(`| ${i + 1} | [${r.file}](${r.file}) | ${r.name} | ${qs} | ${probe} | ${st} | ${r.png.width}×${r.png.height} | ${(r.png.bytes / 1024).toFixed(0)} KB |`);
  });
  lines.push('');
  lines.push('## 说明');
  lines.push('');
  lines.push('- **URL 参数以 v42 代码为准**：`auto=1` 跳过新手引导直接开局；`wave=N` 从第 N 波开始；`qlt=0/1/2` 低/中/高画质；`yaw=40` 等距视角；`gl=0` 强制 Canvas2D 回退；`gl=1` 强制 WebGL。');
  lines.push('- **主题由波次决定**（`S.theme = floor((wave-1)/5) % 5`，顺序：荒野/熔炉/泥沼/废墟/砂岩）：wave7、wave10 = 熔炉；wave12 = 泥沼（水最多，看反射）；wave20 = 废墟；wave25 = 砂岩；wave30 = 荒野。');
  lines.push('- v42 的 `?ff=N` 是在开局后同步 `update(1/60)` N 帧且中途死亡即停；本工具为了让挂机玩家能撑到重场景，快进前把 `hurtPlayer` 置为 no-op（等同无敌），再快进，因此画面里敌人/弹幕比原生 `?ff=` 更满。');
  lines.push('- 画面中的随机地图/敌人构成固定种子=1，仍会受加载后到快进前那几帧实时 update 消耗随机数的影响（±数帧），不追求逐像素一致；用于回归对照时以同工具重跑为准。');
  lines.push('- 单张细节（完整 URL、GPU 串、viewport、scene、字节数）见 [manifest.json](manifest.json)。');
  lines.push('');
  fs.writeFileSync(path.join(OUTDIR, 'index.md'), lines.join('\n'), 'utf8');
}

async function main() {
  const only = A.only ? String(A.only).split(',').map((s) => s.trim()).filter(Boolean) : null;
  const shots = SHOTS.filter((s) => !only || only.includes(s.key));
  if (!shots.length) throw new Error('没有匹配的 shot: ' + A.only);
  fs.mkdirSync(OUTDIR, { recursive: true });
  const records = [];
  const failures = [];
  for (const s of shots) {
    try { records.push(await captureOne(s)); }
    catch (e) { console.error(`${s.key} FAILED: ${e && e.message || e}`); failures.push({ key: s.key, error: String(e && e.message || e) }); }
  }
  const manifest = {
    schema: 'tincan-shots-v1', generatedAt: new Date().toISOString(),
    file: FILE, outdir: path.relative(ROOT, OUTDIR).replace(/\\/g, '/'), viewport: { width: W, height: H, dpr: DPR }, seed: SEED,
    host: { platform: process.platform, release: os.release(), cpu: (os.cpus()[0] || {}).model, node: process.version },
    shots: records, failures,
  };
  fs.writeFileSync(path.join(OUTDIR, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  if (!only || A.index) writeIndex(records);
  console.log(`done: ${records.length}/${shots.length} shots -> ${OUTDIR}` + (failures.length ? ` (${failures.length} failed)` : ''));
  if (failures.length) process.exitCode = 1;
}

main().catch((e) => { console.error('ERROR: ' + (e && e.stack || e)); process.exit(1); });
