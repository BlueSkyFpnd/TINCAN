#!/usr/bin/env node
// TINCAN v44.1 serial integration builder (read-only inputs; writes new candidate snapshots only).
// Base: published v44.0.1 release entry. Canonical payload: cumulative closed FX lane final tread v1e.
// Common ancestor for the clean three-way text merge: FX lane baseline fx_fx2_v2e.
// This is a byte-preserving operation except for git merge-file's applied diff; no original is touched.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';

const ROOT = process.cwd();
const BASE = 'candidates/v4401/release_v44.0.1_v1.html';
const ANCESTOR = 'candidates/v4401/fx_fx2_v2e.html';
const CANON = 'candidates/v441/fx_tread_v1e.html';
const OUT_DIR = 'candidates/v441';
const INTEGRATED = path.join(OUT_DIR, 'integrated_v441_v1.html');
const RELEASE = path.join(OUT_DIR, 'release_v44.1.0_v1.html');
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex').toUpperCase();
const abs = (p) => path.resolve(ROOT, p);
const expect = {
  base: { bytes: 755828, sha: '92B6A96B75E3AB5D1DD0BD78A8B5D59A6547F3AD53CE4210C390A17F597C7BEF' },
  ancestor: { bytes: 637271, sha: '5127E3989BE2A7B1CEEEB961206D6ECABAAF853987BBE423EDAA6047F127855F' },
  canon: { bytes: 672058, sha: '65D841202EB2B5C66CB259B499FDB6166ABD53A82577986BCB423E5AAF89CCA7' },
};
function check(label, p, e) {
  if (!fs.existsSync(abs(p))) throw new Error('missing ' + p);
  const b = fs.readFileSync(abs(p));
  if (b.length !== e.bytes || sha(b) !== e.sha) throw new Error(label + ' hash/bytes mismatch: ' + b.length + ' ' + sha(b));
  return b;
}
const inputs = {
  base: check('base', BASE, expect.base),
  ancestor: check('ancestor', ANCESTOR, expect.ancestor),
  canon: check('canonical final', CANON, expect.canon),
};
let r = spawnSync('git', ['merge-file', '-p', '--diff3', '--', BASE, ANCESTOR, CANON], { cwd: ROOT, maxBuffer: 32 * 1024 * 1024 });
if (r.error) throw r.error;
if (r.status !== 0) throw new Error('three-way merge conflicts/status=' + r.status + ' stderr=' + (r.stderr ? r.stderr.toString() : ''));
const merged = r.stdout;
const mergedText = merged.toString('utf8');
if (/^(<<<<<<<|\|\|\|\|\|\|\||>>>>>>>)/m.test(mergedText)) throw new Error('conflict markers present');
if (!mergedText.includes("const VER = 'v44.0.1';")) throw new Error('base VER not found');
const titleOld = '<title>TINCAN · 铁罐 v44.0.1</title>';
const verOld = "const VER = 'v44.0.1';";
const titleNew = '<title>TINCAN · 铁罐 v44.1.0</title>';
const verNew = "const VER = 'v44.1.0';";
function replaceOnce(text, oldS, newS) {
  const count = text.split(oldS).length - 1;
  if (count !== 1) throw new Error('expected one occurrence, got ' + count + ': ' + oldS);
  return text.replace(oldS, newS);
}
let relText = replaceOnce(mergedText, titleOld, titleNew);
relText = replaceOnce(relText, verOld, verNew);
const release = Buffer.from(relText, 'utf8');
fs.mkdirSync(abs(OUT_DIR), { recursive: true });
fs.writeFileSync(abs(INTEGRATED), merged);
fs.writeFileSync(abs(RELEASE), release);
// Verify the label variant differs from integrated only in the two intended display lines.
const a = mergedText.split('\n'), b = relText.split('\n');
if (a.length !== b.length) throw new Error('label variant changed line count');
const displayDiffs = [];
for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) displayDiffs.push({ line: i + 1, before: a[i], after: b[i] });
if (displayDiffs.length !== 2) throw new Error('label variant must differ in exactly two lines');
const out = {
  schema: 'tincan-v441-integration-build-v1',
  generatedAt: new Date().toISOString(),
  operation: 'git merge-file -p --diff3 BASE ANCESTOR CANON; release = integrated with two display-line substitutions only',
  inputs: {
    base: { path: BASE, bytes: inputs.base.length, sha256: sha(inputs.base) },
    ancestor: { path: ANCESTOR, bytes: inputs.ancestor.length, sha256: sha(inputs.ancestor) },
    canonicalPayload: { path: CANON, bytes: inputs.canon.length, sha256: sha(inputs.canon) },
  },
  outputs: {
    integrated: { path: INTEGRATED, bytes: merged.length, sha256: sha(merged), lines: a.length },
    releaseLabelVariant: { path: RELEASE, bytes: release.length, sha256: sha(release), lines: b.length },
  },
  merge: { status: r.status, stderr: r.stderr ? r.stderr.toString() : '', conflictMarkers: 0 },
  displayDiffs,
  frozenInputsTouched: false,
};
const rep = 'reports/v441/integration';
fs.mkdirSync(abs(rep), { recursive: true });
fs.writeFileSync(abs(path.join(rep, 'integrated_v441_v1_build.json')), JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify(out, null, 2));
