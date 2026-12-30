#!/usr/bin/env node
/* build.mjs — TINCAN 源 → 单文件构建器（E 路线：src/ 模块化，产物仍是单文件 index.html）
 *
 * 做什么
 *   1) 读取 src/template.html（整页骨架，含唯一标记 @@TINCAN_SCRIPT_INNER@@）与 src/manifest.json（有序模块清单）；
 *   2) 按 manifest 顺序拼接 src/js/*.js（共享同一脚本作用域的有序片段），替换模板标记 → 单文件 index.html；
 *   3) 校验：标记唯一、清单与 src/js 无缺漏/无孤儿、拼装结果无残留标记、内联脚本 node --check 语法通过；
 *   4) 输出字节数 / SHA-256 / 模块数。
 *
 * 用法（在 github-publish 目录或任意目录）：
 *   node tools/build.mjs                # 重建并写回 index.html
 *   node tools/build.mjs --check        # 只校验 index.html 是否与 src 构建结果逐字节一致（CI / 提交前；不一致 exit 1）
 *   node tools/build.mjs --out=<path>   # 写到指定文件（不覆盖 index.html）
 *   node tools/build.mjs --no-syntax    # 跳过 node --check（一般不需要）
 *   node tools/build.mjs --list         # 打印模块清单
 *
 * 约束
 *   - 片段模块依赖共享的顶层作用域（非 ES Module，无 import/export）；顺序即 manifest 顺序，运行时语义与原单文件一致。
 *   - 改玩法/文案/数值：改 src/js/*.js（新增模块须登记到 manifest.json），然后 `node tools/build.mjs` 并提交 index.html。
 *   - 不要手改 index.html（它只是构建产物）；`tools/build.mjs --check` 会拦截不一致。
 *   - 版本号（<title>/VER）在 src/template.html 与 src/js/00-core.js 中，bump 时两处同改并重建。
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, 'index.html');

const args = process.argv.slice(2);
const has = (f) => args.includes(f);
const getOpt = (name) => { const p = args.find(a => a.startsWith(`--${name}=`)); return p ? p.slice(name.length + 3) : null; };
const CHECK = has('--check');
const LIST = has('--list');
const NO_SYNTAX = has('--no-syntax');
const OUT_OPT = getOpt('out');

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex').toUpperCase();

function fail(msg, detail) {
  console.error('[build] FAIL ' + msg);
  if (detail) console.error(detail);
  process.exit(1);
}

const tplPath = path.join(SRC, 'template.html');
const manPath = path.join(SRC, 'manifest.json');
if (!fs.existsSync(tplPath) || !fs.existsSync(manPath)) fail('src/template.html 或 src/manifest.json 不存在');
const template = fs.readFileSync(tplPath, 'utf8');
const manifest = JSON.parse(fs.readFileSync(manPath, 'utf8'));
const MARK = manifest.marker || '@@TINCAN_SCRIPT_INNER@@';
if (!Array.isArray(manifest.modules) || manifest.modules.length === 0) fail('manifest.modules 为空');
const markCount = template.split(MARK).length - 1;
if (markCount !== 1) fail(`模板标记 ${MARK} 应恰好出现 1 次，实际 ${markCount}`);

/* --- 清单 ↔ src/js 一致性 --- */
const jsDir = path.join(SRC, 'js');
const actual = fs.readdirSync(jsDir).filter(f => f.endsWith('.js')).sort();
const listed = manifest.modules.map(m => m.file.replace(/^js\//, ''));
const missing = listed.filter(f => !actual.includes(f));
const orphan = actual.filter(f => !listed.includes(f));
if (missing.length) fail('清单中的模块文件缺失', missing.join(', '));
if (orphan.length) fail('src/js 中存在未登记到 manifest.json 的孤儿模块（请登记或删除）', orphan.join(', '));
if (new Set(listed).size !== listed.length) fail('manifest 中有重复模块');

/* --- 拼接 --- */
const parts = [];
let totalBytes = 0;
for (const m of manifest.modules) {
  const p = path.join(SRC, m.file);
  const t = fs.readFileSync(p, 'utf8');
  if (!t.trim()) fail('模块为空: ' + m.file);
  if (t.includes(MARK)) fail(`模块 ${m.file} 含有模板标记 ${MARK}`);
  if (/<\/script/i.test(t)) fail(`模块 ${m.file} 含有 </script 字面量（会截断内联脚本）`);
  parts.push(t);
  totalBytes += Buffer.byteLength(t);
}
const inner = parts.join('');
const built = template.split(MARK).join(inner);
if (built.includes(MARK)) fail('构建结果仍残留模板标记');
// 基本结构断言
const openIdx = built.indexOf('<script>\n');
const closeIdx = built.lastIndexOf('</script>');
if (openIdx < 0 || closeIdx < 0 || closeIdx < openIdx) fail('构建结果缺少内联 <script> 块');
if (built.indexOf('<script', openIdx + 8) !== -1 && built.indexOf('<script src="vendor/three.min.js">') > openIdx) {
  // 仅允许 head 里的 vendor 脚本；内联块之后不应再有 <script
  const afterInner = built.slice(openIdx + 8);
  if (afterInner.slice(afterInner.indexOf('</script>') + 9).includes('<script')) fail('内联脚本块之后出现额外 <script>');
}

const builtBuf = Buffer.from(built, 'utf8');
const builtSha = sha256(builtBuf);
const modLines = manifest.modules.map(m => ({ file: m.file, title: m.title || '', bytes: Buffer.byteLength(fs.readFileSync(path.join(SRC, m.file))) }));

if (LIST) {
  console.log(`[build] ${manifest.name || 'TINCAN'} ${manifest.version || ''} — ${modLines.length} modules, script inner ${totalBytes} B, index ${builtBuf.length} B`);
  for (const m of modLines) console.log(`  ${m.file.padEnd(32)} ${String(m.bytes).padStart(7)} B  ${m.title}`);
  process.exit(0);
}

/* --- 语法检查（对拼装出的内联脚本 node --check） --- */
if (!NO_SYNTAX) {
  const tmp = path.join(os.tmpdir(), `tincan-build-check-${process.pid}.js`);
  try {
    fs.writeFileSync(tmp, inner, 'utf8');
    const r = spawnSync(process.execPath, ['--check', tmp], { encoding: 'utf8' });
    if (r.status !== 0) fail('拼装脚本 node --check 语法检查失败', (r.stderr || r.stdout || '').slice(0, 2000));
  } finally { try { fs.rmSync(tmp, { force: true }); } catch (e) {} }
}

if (CHECK) {
  if (!fs.existsSync(OUT)) fail('index.html 不存在（无法 --check）');
  const cur = fs.readFileSync(OUT);
  const same = cur.length === builtBuf.length && sha256(cur) === builtSha && cur.equals(builtBuf);
  if (!same) {
    console.error(`[build] CHECK FAIL: index.html 与 src 构建结果不一致`);
    console.error(`  index.html : ${cur.length} B  ${sha256(cur)}`);
    console.error(`  built from src: ${builtBuf.length} B  ${builtSha}`);
    console.error('  修复：node tools/build.mjs 重建 index.html 后一并提交（不要手改 index.html）。');
    process.exit(1);
  }
  console.log(`[build] CHECK PASS: index.html == src build  bytes=${cur.length} sha256=${builtSha} modules=${modLines.length}`);
  process.exit(0);
}

const dest = OUT_OPT ? path.resolve(OUT_OPT) : OUT;
fs.writeFileSync(dest, builtBuf);
if (!OUT_OPT) {
  // 快照：每次正常构建（非 --out）自动记录当前产物指纹，供 build.test.mjs 做漂移检查（版本 bump 后重建即自动更新）
  const snap = {
    version: manifest.version || '',
    file: 'index.html',
    bytes: builtBuf.length,
    sha256: builtSha,
    scriptInnerBytes: totalBytes,
    modules: modLines.length,
    generatedBy: 'tools/build.mjs',
  };
  fs.writeFileSync(path.join(SRC, 'snapshot.json'), JSON.stringify(snap, null, 2) + '\n', 'utf8');
}
console.log(`[build] wrote ${dest}`);
console.log(`[build] bytes=${builtBuf.length} sha256=${builtSha} modules=${modLines.length} scriptInnerBytes=${totalBytes}`);
