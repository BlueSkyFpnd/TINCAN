#!/usr/bin/env node
/* build.test.mjs — E 路线（src/ 模块化 → 单文件 index.html）的快照/回归自检
 * 运行：node --test tools/build.test.mjs   （或 node tools/build.test.mjs）
 * 覆盖：
 *   T1 index.html 与 src 构建结果逐字节一致（等价于 `node tools/build.mjs --check`）
 *   T2 两次独立构建产物一致（确定性 / 可复现）
 *   T3 manifest 与 src/js 完全对应（无缺漏、无孤儿、顺序稳定、模块非空、无 </script 截断字面量、切点顶层）
 *   T4 快照 src/snapshot.json 与当前构建一致（防止忘重建 / 版本 bump 漂移）
 *   T5 拼装脚本语法通过（node --check；--check 本身会做，这里单独断言一次）
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const SRC = path.join(ROOT, 'src');
const BUILD = path.join(HERE, 'build.mjs');
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex').toUpperCase();
const run = (args) => spawnSync(process.execPath, [BUILD, ...args], { encoding: 'utf8', cwd: ROOT, maxBuffer: 1 << 24 });

test('T1 index.html 与 src 构建结果逐字节一致（--check）', () => {
  const r = run(['--check']);
  assert.equal(r.status, 0, (r.stdout || '') + (r.stderr || ''));
  assert.match(r.stdout, /CHECK PASS/);
});

test('T2 两次独立构建产物一致（确定性）', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tincan-buildtest-'));
  const a = path.join(tmp, 'a.html'); const b = path.join(tmp, 'b.html');
  try {
    for (const out of [a, b]) {
      const r = run(['--out=' + out, '--no-syntax']);
      assert.equal(r.status, 0, (r.stdout || '') + (r.stderr || ''));
    }
    const ba = fs.readFileSync(a), bb = fs.readFileSync(b);
    assert.equal(ba.length, bb.length);
    assert.equal(sha256(ba), sha256(bb));
    assert.ok(ba.equals(fs.readFileSync(path.join(ROOT, 'index.html'))), 'build --out 应与 index.html 相同');
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test('T3 manifest ↔ src/js 完整对应；模块边界合法；无危险字面量', () => {
  const man = JSON.parse(fs.readFileSync(path.join(SRC, 'manifest.json'), 'utf8'));
  const actual = fs.readdirSync(path.join(SRC, 'js')).filter(f => f.endsWith('.js')).sort();
  const listed = man.modules.map(m => m.file.replace(/^js\//, ''));
  assert.deepEqual(listed.slice().sort(), actual, 'manifest 必须与 src/js 文件集合完全一致');
  assert.equal(new Set(man.modules.map(m => m.file)).size, man.modules.length, '模块不得重复');
  // 顺序稳定：文件名数字前缀递增
  for (let i = 1; i < man.modules.length; i++) {
    const prev = parseInt(man.modules[i - 1].file.split('/').pop().slice(0, 2), 10);
    const cur = parseInt(man.modules[i].file.split('/').pop().slice(0, 2), 10);
    assert.ok(cur === prev + 1, `模块序号应连续递增：${man.modules[i - 1].file} → ${man.modules[i].file}`);
  }
  let total = 0;
  for (const m of man.modules) {
    const t = fs.readFileSync(path.join(SRC, m.file), 'utf8');
    assert.ok(t.trim().length > 0, '空模块：' + m.file);
    assert.ok(!/<\/script/i.test(t), '模块含 </script 字面量：' + m.file);
    const firstLine = t.split('\n')[0];
    assert.ok(!/^[\s)\]}]/.test(firstLine), `模块首行应为顶层语句/注释（不得缩进或以闭括号开头）：${m.file} → ${JSON.stringify(firstLine.slice(0, 60))}`);
    total += Buffer.byteLength(t);
  }
  // 与快照的 scriptInnerBytes 一致（相邻版本间改动会改变该值，但应等于当前构建）
  const snap = JSON.parse(fs.readFileSync(path.join(SRC, 'snapshot.json'), 'utf8'));
  assert.equal(total, snap.scriptInnerBytes, '模块字节总和应等于快照中的 scriptInnerBytes');
  assert.equal(man.modules.length, snap.modules, '模块数应与快照一致');
});

test('T4 快照 src/snapshot.json 与当前 index.html / manifest / 版本锚点一致', () => {
  const snap = JSON.parse(fs.readFileSync(path.join(SRC, 'snapshot.json'), 'utf8'));
  const man = JSON.parse(fs.readFileSync(path.join(SRC, 'manifest.json'), 'utf8'));
  const idxBuf = fs.readFileSync(path.join(ROOT, 'index.html'));
  const idx = idxBuf.toString('utf8');
  assert.equal(snap.version, man.version, 'snapshot.version 应等于 manifest.version（正常 build 自动写）');
  assert.equal(snap.bytes, idxBuf.length);
  assert.equal(snap.sha256, sha256(idxBuf));
  assert.ok(idx.includes(`<title>TINCAN · 铁罐 ${snap.version}</title>`), 'src/template.html 的 <title> 版本应与 manifest.version 一致');
  assert.ok(idx.includes(`const VER = '${snap.version}';`), 'src/js/00-core.js 的 VER 应与 manifest.version 一致');
});

test('T5 拼装的内联脚本通过 node --check 语法检查', () => {
  const man = JSON.parse(fs.readFileSync(path.join(SRC, 'manifest.json'), 'utf8'));
  const inner = man.modules.map(m => fs.readFileSync(path.join(SRC, m.file), 'utf8')).join('');
  const tmp = path.join(os.tmpdir(), `tincan-buildtest-syntax-${process.pid}.js`);
  try {
    fs.writeFileSync(tmp, inner, 'utf8');
    const r = spawnSync(process.execPath, ['--check', tmp], { encoding: 'utf8' });
    assert.equal(r.status, 0, (r.stderr || '').slice(0, 1200));
  } finally { fs.rmSync(tmp, { force: true }); }
});
