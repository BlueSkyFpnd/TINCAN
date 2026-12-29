#!/usr/bin/env node
/**
 * TINCAN v43.1 文案 / 规则一致性静态审计
 *
 * 只读候选与 v43 基线，不修改 HTML。默认审计：
 *   index.v43.1.html
 *   index.v43.1-render.html
 * 以 index.v43.html 为基线：基线同样缺失的需求记为 baseline gap（不当作回归）；
 * 若已有上一份同名报告且某条规则由 PASS 退化，则记为 regression 并使总判定 FAIL。
 *
 * 用法：
 *   node tools/v431-text-audit.mjs
 *   node tools/v431-text-audit.mjs --file index.v43.1.html --no-write
 *   node tools/v431-text-audit.mjs --json
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';

const TOOL_VERSION = '1.0.0';
const DEFAULT_BASELINE = 'index.v43.html';
const DEFAULT_FILES = ['index.v43.1.html', 'index.v43.1-render.html'];
const DEFAULT_OUT = 'reports/v431/text_audit';
const SCHEMA = 'tincan.v431.text-audit/v1';

const UI_SCOPE_RE = /^(?:draw|tut|pauseLayout$|titleBtns$|betweenLayout$|garageLayout$|clickPause$|nextWave$|jumpTo$|updateEnemies$|restoreRun$|update$|revive$|bossRuleLine$)/;
const LEGACY_SCOPES = new Set(['drawTutorial', 'tutorialLayout', 'beginTutorial', 'finishTutorial', 'tutorialNext', 'tutorialClick']);
const UI_DATA_BINDINGS = new Set(['UPGS', 'FILL_CARDS', 'PARTS', 'PAL', 'THEMES', 'DIFF', 'PERF_NAMES', 'SLOT_NAMES', 'WAVE_TYPES', 'ROW_DEF', 'TUT_STEPS', 'HINT_DEFS']);
const UI_DATA_EXTRA_RE = /(?:^|_)(?:COPY|TEXT|LABELS?|LINES?|DESC|SUMMARY)$/;
const UI_SINKS = new Set(['txt', 'cn', 'cnFit', 'uiBtn']);
const ALLOWED_ASCII = new Set([
  'TINCAN', 'BOSS', 'WAVE', 'SCORE', 'UPGRADE', 'LOADOUT', 'GAME', 'OVER', 'PAUSED', 'SETTINGS',
  'TUTORIAL', 'BEST', 'ZOOM', 'WASD', 'SHIFT', 'ESC', 'ENTER', 'SPACE', 'WebGL', 'Lv', 'P', 'V', 'C',
  'W', 'x', 's', 'px', 'ms', 'HP', 'UI', '3D', '2D', 'READY', 'REVIVE', 'CLEARED', 'STAGE', 'TUT'
]);
const OLD_PHRASES = [
  { id: 'wuxuanyi', label: '五选一', re: /五选一/g, replacement: '每清完一波抽一次，五张里选一张；BOSS 波后连抽 3 次；右上角方块可锁定' },
  { id: 'banxue', label: '半血', re: /半血/g, replacement: '残血触发「核心过载」：简单 40% / 普通 50% / 困难 60%（本局 普通 50%）' },
  { id: 'old-pick-left', label: 'Boss 奖励还剩 N 项', re: /BOSS\s*奖励\s*还剩|奖励\s*还剩\s*['"`]?\s*\+?[^\n;]{0,20}项/g, replacement: 'BOSS 奖励 1/3 → 2/3 → 3/3' }
];

function parseArgs(argv) {
  const opts = { files: [], out: DEFAULT_OUT, baseline: DEFAULT_BASELINE, root: process.cwd(), write: true, json: false, prior: null, label: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--file' || a === '-f') opts.files.push(argv[++i]);
    else if (a.startsWith('--file=')) opts.files.push(a.slice(7));
    else if (a === '--out') opts.out = argv[++i];
    else if (a.startsWith('--out=')) opts.out = a.slice(6);
    else if (a === '--baseline') opts.baseline = argv[++i];
    else if (a.startsWith('--baseline=')) opts.baseline = a.slice(11);
    else if (a === '--prior') opts.prior = argv[++i];
    else if (a.startsWith('--prior=')) opts.prior = a.slice(8);
    else if (a === '--label') opts.label = argv[++i];
    else if (a.startsWith('--label=')) opts.label = a.slice(8);
    else if (a === '--root') opts.root = argv[++i];
    else if (a.startsWith('--root=')) opts.root = a.slice(7);
    else if (a === '--no-write') opts.write = false;
    else if (a === '--json') opts.json = true;
    else if (a === '--help' || a === '-h') {
      console.log('用法: node tools/v431-text-audit.mjs [--file <html>]... [--out <dir>] [--baseline <html>] [--prior <report.json>] [--label <report-name>] [--root <dir>] [--no-write] [--json]');
      process.exit(0);
    } else if (!a.startsWith('-')) opts.files.push(a);
    else throw new Error('未知参数: ' + a);
  }
  if (!opts.files.length) opts.files = DEFAULT_FILES.slice();
  if (opts.prior && opts.files.length > 1) throw new Error('--prior 仅用于单个 --file 候选的回归对比');
  if (opts.label && opts.files.length > 1) throw new Error('--label 仅用于单个 --file 候选');
  return opts;
}

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex').toUpperCase();
const nowIso = () => new Date().toISOString();
const trimSnippet = (s, max = 300) => {
  const t = String(s).replace(/\r/g, '').replace(/\s+/g, ' ').trim();
  return t.length > max ? t.slice(0, max - 1) + '…' : t;
};
const relPath = (root, p) => path.relative(root, p).replace(/\\/g, '/');
const cap = (s) => s ? s[0].toUpperCase() + s.slice(1) : s;

function lineIndex(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i++) if (text.charCodeAt(i) === 10) starts.push(i + 1);
  return {
    starts,
    count: starts.length,
    lineOf(pos) {
      let lo = 0, hi = starts.length - 1;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (starts[mid] <= pos) lo = mid; else hi = mid - 1;
      }
      return lo + 1;
    }
  };
}

function decodeEscapes(s) {
  return s.replace(/\\(u\{[0-9a-fA-F]+\}|u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|\r\n|[\s\S])/g, (m, e) => {
    if (e === 'n') return '\n';
    if (e === 'r') return '\r';
    if (e === 't') return '\t';
    if (e === 'b') return '\b';
    if (e === 'f') return '\f';
    if (e === 'v') return '\v';
    if (e === '0') return '\0';
    if (e === '\n' || e === '\r\n') return '';
    if (e[0] === 'x') return String.fromCharCode(parseInt(e.slice(1), 16));
    if (e[0] === 'u') {
      const h = e[1] === '{' ? e.slice(2, -1) : e.slice(1);
      const cp = parseInt(h, 16);
      if (Number.isFinite(cp) && cp <= 0x10ffff) { try { return String.fromCodePoint(cp); } catch (_) {} }
      return m;
    }
    return e;
  });
}

function staticTemplateText(inner) {
  let out = '', i = 0;
  while (i < inner.length) {
    if (inner[i] === '\\') { out += inner.slice(i, i + 2); i += 2; continue; }
    if (inner[i] === '$' && inner[i + 1] === '{') {
      let d = 1; i += 2;
      while (i < inner.length && d > 0) {
        if (inner[i] === '\\') { i += 2; continue; }
        if (inner[i] === '{') d++;
        else if (inner[i] === '}') d--;
        i++;
      }
      out += ' ${…} ';
      continue;
    }
    out += inner[i++];
  }
  return decodeEscapes(out);
}

/** 轻量 JS 词法分析：够用于字符串/注释/括号配对/函数与常量定位，不执行候选代码。 */
function tokenize(src, baseOffset, lineOfAbs) {
  const n = src.length, out = [];
  let i = 0, lastSig = null;
  const push = (type, start, end, extra = {}) => {
    const tok = { type, start: baseOffset + start, end: baseOffset + end, raw: src.slice(start, end), ...extra };
    tok.line = lineOfAbs(tok.start);
    tok.endLine = lineOfAbs(Math.max(tok.start, tok.end - 1));
    out.push(tok);
    if (type !== 'comment') lastSig = tok;
    return tok;
  };
  const scanString = (at) => {
    const q = src[at]; let j = at + 1;
    while (j < n) {
      const c = src[j];
      if (c === '\\') { j += 2; continue; }
      if (c === q) return j + 1;
      if (c === '\n' || c === '\r') return -1;
      j++;
    }
    return -1;
  };
  const scanTemplateExpr = (at) => {
    let j = at, depth = 1;
    while (j < n) {
      const c = src[j];
      if (c === "'" || c === '"') { const e = scanString(j); if (e < 0) return -1; j = e; continue; }
      if (c === '`') { const e = scanTemplate(j); if (e < 0) return -1; j = e; continue; }
      if (c === '/' && src[j + 1] === '/') { while (j < n && src[j] !== '\n') j++; continue; }
      if (c === '/' && src[j + 1] === '*') { const e = src.indexOf('*/', j + 2); if (e < 0) return -1; j = e + 2; continue; }
      if (c === '{') depth++;
      else if (c === '}') { depth--; if (depth === 0) return j + 1; }
      j++;
    }
    return -1;
  };
  function scanTemplate(at) {
    let j = at + 1;
    while (j < n) {
      const c = src[j];
      if (c === '\\') { j += 2; continue; }
      if (c === '`') return j + 1;
      if (c === '$' && src[j + 1] === '{') { const e = scanTemplateExpr(j + 2); if (e < 0) return -1; j = e; continue; }
      j++;
    }
    return -1;
  }
  const canRegex = () => {
    if (!lastSig) return true;
    if (lastSig.type === 'ident') return ['return', 'typeof', 'case', 'in', 'of', 'new', 'delete', 'void', 'instanceof', 'yield', 'await', 'else', 'do', 'throw'].includes(lastSig.value);
    if (lastSig.type === 'punct') return ![')', ']', '}', '++', '--'].includes(lastSig.value);
    return false;
  };
  const MULTI = ['>>>=', '===', '!==', '>>>', '**=', '<<=', '>>=', '...', '=>', '==', '!=', '<=', '>=', '&&', '||', '??', '?.', '++', '--', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<', '>>', '**'];
  while (i < n) {
    const c = src[i];
    if (c === ' ' || c === '\t' || c === '\n' || c === '\r' || c === '\f' || c === '\v' || c === '\ufeff') { i++; continue; }
    if (c === '/' && src[i + 1] === '/') {
      let j = i + 2; while (j < n && src[j] !== '\n') j++;
      push('comment', i, j, { value: src.slice(i, j), style: 'line' }); i = j; continue;
    }
    if (c === '/' && src[i + 1] === '*') {
      let j = src.indexOf('*/', i + 2); j = j < 0 ? n : j + 2;
      push('comment', i, j, { value: src.slice(i, j), style: 'block' }); i = j; continue;
    }
    if (c === "'" || c === '"') {
      let j = scanString(i);
      if (j < 0) { j = i + 1; while (j < n && src[j] !== '\n') j++; }
      const raw = src.slice(i, j);
      push('string', i, j, { value: decodeEscapes(raw.slice(1, Math.max(1, raw.length - 1))), quote: c }); i = j; continue;
    }
    if (c === '`') {
      let j = scanTemplate(i);
      if (j < 0) j = n;
      const raw = src.slice(i, j);
      const inner = raw.endsWith('`') && raw.length >= 2 ? raw.slice(1, -1) : raw.slice(1);
      push('template', i, j, { value: staticTemplateText(inner), rawInner: inner }); i = j; continue;
    }
    if (c === '/' && canRegex()) {
      let j = i + 1, cls = false, ok = false;
      while (j < n) {
        const d = src[j];
        if (d === '\\') { j += 2; continue; }
        if (d === '\n' || d === '\r') break;
        if (d === '[') cls = true;
        else if (d === ']') cls = false;
        else if (d === '/' && !cls) { ok = true; j++; while (j < n && /[a-z]/i.test(src[j])) j++; break; }
        j++;
      }
      if (ok) { push('regex', i, j, { value: src.slice(i, j) }); i = j; continue; }
    }
    if (/[A-Za-z_$]/.test(c)) {
      let j = i + 1; while (j < n && /[A-Za-z0-9_$]/.test(src[j])) j++;
      const val = src.slice(i, j); push('ident', i, j, { value: val }); i = j; continue;
    }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
      let j = i + 1; while (j < n && /[0-9A-Fa-f_xXoObBn.]/.test(src[j])) j++;
      push('number', i, j, { value: src.slice(i, j) }); i = j; continue;
    }
    let matched = null;
    for (const m of MULTI) if (src.startsWith(m, i)) { matched = m; break; }
    if (matched) { push('punct', i, i + matched.length, { value: matched }); i += matched.length; continue; }
    push('punct', i, i + 1, { value: c }); i++;
  }
  return out;
}

class Doc {
  constructor(absPath, root, role = 'candidate') {
    this.absPath = absPath;
    this.root = root;
    this.rel = relPath(root, absPath);
    this.role = role;
    this.buf = fs.readFileSync(absPath);
    this.sha256 = sha256(this.buf);
    this.bytes = this.buf.length;
    this.mtimeMs = fs.statSync(absPath).mtimeMs;
    this.text = this.buf.toString('utf8');
    this.lines = this.text.split('\n');
    this.lmap = lineIndex(this.text);
    this.lineCount = (this.text.endsWith('\n') ? this.lmap.count - 1 : this.lmap.count);
    this.tokens = [];
    this.inlineScripts = [];
    this.htmlStrings = [];
    this._parse();
  }

  lineOf(pos) { return this.lmap.lineOf(pos); }
  line(n) { return (this.lines[n - 1] || '').replace(/\r$/, ''); }
  snippetAt(lineNo, extra = 0) {
    const a = Math.max(1, lineNo - 1), b = Math.min(this.lineCount, lineNo + extra);
    const arr = [];
    for (let i = a; i <= b; i++) arr.push(`${i}: ${trimSnippet(this.line(i), 230)}`);
    return arr.join(' | ');
  }
  ev(lineNo, role = 'context', extra = 0) {
    return { file: this.rel, line: lineNo, endLine: Math.min(this.lineCount, lineNo + extra), role, context: this.snippetAt(lineNo, extra) };
  }
  evPos(pos, role = 'context', extra = 0) { return this.ev(this.lineOf(pos), role, extra); }

  _parse() {
    const scriptRe = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
    let m;
    this.scriptRegions = [];
    while ((m = scriptRe.exec(this.text))) {
      const attrs = m[1] || '';
      const openEnd = m.index + m[0].indexOf('>') + 1;
      const region = { start: m.index, end: m.index + m[0].length, contentStart: openEnd, contentEnd: openEnd + m[2].length, external: /\bsrc\s*=/i.test(attrs) };
      this.scriptRegions.push(region);
      if (region.external) continue;
      this.inlineScripts.push(region);
      const toks = tokenize(m[2], openEnd, (p) => this.lmap.lineOf(p));
      this.tokens = this.tokens.concat(toks);
    }
    this.tokens.sort((a, b) => a.start - b.start);
    this.codeTokens = this.tokens.filter(t => t.type !== 'comment');
    this._buildPairs();
    this._buildFunctions();
    this._buildBindings();
    this._buildRanges();
    // 静态 HTML 可见文字：<title>、常见无障碍/提示属性
    for (const re of [/<title\b[^>]*>([\s\S]*?)<\/title\s*>/gi]) {
      let h; while ((h = re.exec(this.text))) {
        const value = decodeEscapes(h[1].replace(/<[^>]+>/g, '')).trim();
        const start = h.index + h[0].indexOf('>') + 1;
        this.htmlStrings.push({ source: 'html_title', value, start, end: start + h[1].length, line: this.lineOf(start) });
      }
    }
    for (const am of this.text.matchAll(/\b(?:aria-label|title|placeholder|alt)\s*=\s*["']([^"']+)["']/gi)) {
      if (/[\u3400-\u9fff]/.test(am[1])) {
        const start = am.index + am[0].indexOf(am[1]);
        this.htmlStrings.push({ source: 'html_attr', value: decodeEscapes(am[1]), start, end: start + am[1].length, line: this.lineOf(start) });
      }
    }
    this.inventory = this._buildInventory();
  }

  _tokText(a, b) {
    const arr = [];
    for (let i = a; i <= b && i < this.codeTokens.length; i++) arr.push(this.codeTokens[i].raw);
    return arr.join(' ');
  }
  _hasIdent(a, b, name) {
    for (let i = a; i <= b && i < this.codeTokens.length; i++) if (this.codeTokens[i].type === 'ident' && this.codeTokens[i].value === name) return true;
    return false;
  }
  _buildPairs() {
    const pairs = new Map(), stack = [];
    const OPEN = { '(': ')', '[': ']', '{': '}' }, CLOSE = { ')': '(', ']': '[', '}': '{' };
    for (let i = 0; i < this.codeTokens.length; i++) {
      const t = this.codeTokens[i];
      if (t.type !== 'punct') continue;
      if (OPEN[t.value]) stack.push({ ch: t.value, i });
      else if (CLOSE[t.value]) {
        for (let k = stack.length - 1; k >= 0; k--) {
          if (stack[k].ch === CLOSE[t.value]) {
            const op = stack[k]; stack.length = k;
            pairs.set(op.i, i); pairs.set(i, op.i); break;
          }
        }
      }
    }
    this.pairs = pairs;
  }
  _buildFunctions() {
    const t = this.codeTokens, funcs = [];
    for (let i = 0; i < t.length; i++) {
      if (t[i].type !== 'ident' || t[i].value !== 'function') continue;
      let j = i + 1;
      if (t[j] && t[j].value === '*') j++;
      let name = null;
      if (t[j] && t[j].type === 'ident') { name = t[j].value; j++; }
      if (!t[j] || t[j].value !== '(') continue;
      const pclose = this.pairs.get(j); if (pclose == null) continue;
      let b = pclose + 1;
      if (!t[b] || t[b].value !== '{') continue;
      const bend = this.pairs.get(b); if (bend == null) continue;
      funcs.push({
        name, tokenStart: i, tokenEnd: bend, bodyStart: b, bodyEnd: bend,
        start: t[i].start, end: t[bend].end, bodyStartPos: t[b].start, bodyEndPos: t[bend].end,
        source: this.text.slice(t[i].start, t[bend].end), body: this.text.slice(t[b].start, t[bend].end)
      });
      i = bend;
    }
    this.functions = funcs;
  }
  findFunction(name) {
    const c = this.functions.filter(f => f.name === name);
    return c.length ? c[0] : null;
  }
  findBinding(name) {
    const t = this.codeTokens;
    for (let i = 0; i < t.length - 3; i++) {
      if (t[i].type !== 'ident' || !['const', 'let', 'var'].includes(t[i].value)) continue;
      if (!(t[i + 1].type === 'ident' && t[i + 1].value === name && t[i + 2].value === '=')) continue;
      const startIdx = i + 3, st = t[startIdx];
      if (!st) continue;
      let endIdx = startIdx;
      if (st.type === 'punct' && ['[', '{', '('].includes(st.value) && this.pairs.has(startIdx)) {
        endIdx = this.pairs.get(startIdx);
      } else {
        let depth = 0;
        for (let k = startIdx; k < t.length; k++) {
          const tk = t[k];
          if (tk.type === 'punct') {
            if (['(', '[', '{'].includes(tk.value)) depth++;
            else if ([')', ']', '}'].includes(tk.value)) depth--;
            if (depth <= 0 && (tk.value === ';' || tk.value === ',')) { endIdx = k - 1; break; }
          }
          endIdx = k;
          if (depth <= 0 && tk.endLine > st.endLine && (tk.value === '}' || tk.value === ')')) break;
        }
      }
      const et = t[endIdx];
      return { name, startPos: t[i].start, initStartPos: st.start, endPos: et.end, initSource: this.text.slice(st.start, et.end), line: this.lineOf(t[i].start) };
    }
    return null;
  }
  _buildBindings() {
    this.bindings = new Map();
    for (const name of UI_DATA_BINDINGS) {
      const b = this.findBinding(name); if (b) this.bindings.set(name, b);
    }
    // 捕获候选以后新增的 *_COPY / *_LINES / *_SUMMARY 常量
    const t = this.codeTokens;
    for (let i = 0; i < t.length - 3; i++) {
      if (t[i].type !== 'ident' || !['const', 'let', 'var'].includes(t[i].value)) continue;
      const nm = t[i + 1].value;
      if (!nm || this.bindings.has(nm) || !UI_DATA_EXTRA_RE.test(nm)) continue;
      const b = this.findBinding(nm); if (b) this.bindings.set(nm, b);
    }
  }
  _buildRanges() {
    const t = this.codeTokens, ranges = [];
    const add = (kind, a, b) => ranges.push({ kind, start: t[a].start, end: t[b].end });
    for (let i = 0; i < t.length; i++) {
      const tk = t[i];
      if (tk.type === 'ident' && UI_SINKS.has(tk.value) && t[i + 1] && t[i + 1].value === '(') {
        const cl = this.pairs.get(i + 1); if (cl != null) add('ui_sink:' + tk.value, i + 1, cl);
      }
      if (tk.type === 'ident' && tk.value === 'console' && t[i + 1] && t[i + 1].value === '.' && t[i + 2] && t[i + 2].type === 'ident' && t[i + 3] && t[i + 3].value === '(') {
        const cl = this.pairs.get(i + 3); if (cl != null) add('internal_log', i, cl);
      }
      if (tk.type === 'ident' && tk.value === 'throw') {
        let k = i + 1, depth = 0, end = i;
        for (; k < t.length; k++) {
          if (['(', '[', '{'].includes(t[k].value)) depth++;
          else if ([')', ']', '}'].includes(t[k].value)) { if (depth === 0) break; depth--; }
          if (depth === 0 && t[k].value === ';') { end = k; break; }
          end = k;
        }
        add('internal_error', i, Math.max(i, end));
      }
      if (tk.type === 'ident' && tk.value === 'S' && t[i + 1] && t[i + 1].value === '.' && t[i + 2] && t[i + 2].value === 'banner' && t[i + 3] && t[i + 3].value === '=') {
        let k = i + 4, depth = 0, end = i + 4;
        for (; k < t.length; k++) {
          const tk2 = t[k];
          if (['(', '[', '{'].includes(tk2.value)) depth++;
          else if ([')', ']', '}'].includes(tk2.value)) { if (depth === 0) break; depth--; }
          if (depth === 0 && tk2.value === ';') break;
          end = k;
        }
        add('ui_banner', i + 4, Math.min(t.length - 1, end));
      }
    }
    this.ranges = ranges.sort((a, b) => (a.end - a.start) - (b.end - b.start));
  }
  scopeForPos(pos) {
    let best = null;
    for (const f of this.functions) {
      if (!f.name) continue;
      if (f.start <= pos && pos < f.end) {
        if (!best || (f.end - f.start) < (best.end - best.start)) best = f;
      }
    }
    return best;
  }
  bindingForPos(pos) {
    let best = null;
    for (const [name, b] of this.bindings) {
      if (b.initStartPos <= pos && pos < b.endPos) {
        if (!best || (b.endPos - b.initStartPos) < (best.b.endPos - best.b.initStartPos)) best = { name, b };
      }
    }
    return best;
  }
  rangeForPos(pos, prefixes) {
    for (const r of this.ranges) {
      if (pos < r.start || pos >= r.end) continue;
      if (prefixes.some(p => r.kind === p || r.kind.startsWith(p + ':'))) return r;
    }
    return null;
  }
  tokenAt(pos) {
    let lo = 0, hi = this.tokens.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1, t = this.tokens[mid];
      if (pos < t.start) hi = mid - 1; else if (pos >= t.end) lo = mid + 1; else return t;
    }
    return null;
  }

  classifyToken(tok) {
    const res = { kind: 'code', player: false, legacy: false, scope: null, binding: null, sink: null };
    const scope = this.scopeForPos(tok.start);
    res.scope = scope ? scope.name : null;
    if (tok.type === 'comment') { res.kind = 'comment'; return res; }
    if (tok.type !== 'string' && tok.type !== 'template') return res;
    const bind = this.bindingForPos(tok.start);
    res.binding = bind ? bind.name : null;
    const internalLog = this.rangeForPos(tok.start, ['internal_log']);
    const internalErr = this.rangeForPos(tok.start, ['internal_error']);
    if (internalLog) { res.kind = 'internal_log'; return res; }
    if (internalErr) { res.kind = 'internal_error'; return res; }
    const legacy = (bind && bind.name === 'TUT_STEPS') || (scope && LEGACY_SCOPES.has(scope.name));
    if (legacy) { res.kind = 'legacy_compat'; res.legacy = true; res.player = true; return res; }
    const sink = this.rangeForPos(tok.start, ['ui_sink']);
    if (sink) { res.kind = sink.kind; res.sink = sink.kind; res.player = true; return res; }
    const banner = this.rangeForPos(tok.start, ['ui_banner']);
    if (banner) { res.kind = 'ui_banner'; res.player = true; return res; }
    if (bind) { res.kind = 'ui_data:' + bind.name; res.player = true; return res; }
    if (scope && UI_SCOPE_RE.test(scope.name)) { res.kind = 'ui_scope:' + scope.name; res.player = true; return res; }
    res.kind = 'internal_or_config';
    return res;
  }

  isHumanUiString(value, kind) {
    if (!value) return false;
    if (/^#[0-9a-fA-F]{3,8}$/.test(value)) return false;
    if (/^(?:rgba?|hsla?)\(/i.test(value)) return false;
    if (/^[\w-]+\.(?:png|jpg|jpeg|webp|svg|json|js)$/i.test(value)) return false;
    if (/[\u3400-\u9fff]/.test(value)) return true;
    if (kind === 'ui_sink' || kind === 'ui_banner' || kind === 'html_text') {
      // 画布绘制参数里常含 center/bold/left/play 等内部枚举，只接纳全大写视觉标签或 UI 文案
      return /^[A-Z][A-Z0-9 .·×+\/-]{1,}$/.test(value) || /^[×+−]$/.test(value);
    }
    if (kind.startsWith('legacy') && /[\u3400-\u9fff]/.test(value)) return true;
    if (/^[A-Z][A-Z0-9 .·×+\/-]{1,}$/.test(value)) return true;
    // 严格过滤内部枚举、字体、样式、布局关键字
    if (/^(?:left|right|center|bold|slider|toggle|cycle|play|cards|between|title|garage|over|main|kb|touch|auto|hull|turret|ammo|armor|track|engine|gadget|decal|normal|rush|siege|snipe|armor|fortress|grunt|fast|sniper|heavy|boss|shield|swift|split|burst)$/.test(value)) return false;
    return false;
  }
  _buildInventory() {
    const uiStrings = [];
    for (const tok of this.tokens) {
      if (tok.type !== 'string' && tok.type !== 'template') continue;
      const cls = this.classifyToken(tok);
      if (!cls.player) continue;
      if (!this.isHumanUiString(tok.value, cls.kind)) continue;
      uiStrings.push({
        line: tok.line, endLine: tok.endLine, type: tok.type, value: tok.value, raw: trimSnippet(tok.raw, 360),
        kind: cls.kind, scope: cls.scope, binding: cls.binding, legacy: cls.legacy
      });
    }
    for (const hs of this.htmlStrings) uiStrings.push({ line: hs.line, endLine: hs.line, type: 'html', value: hs.value, raw: trimSnippet(hs.value, 360), kind: 'html_text', scope: null, binding: null, legacy: false });
    uiStrings.sort((a, b) => a.line - b.line || a.value.localeCompare(b.value));
    return {
      counts: {
        all: uiStrings.length,
        active: uiStrings.filter(s => !s.legacy).length,
        legacy: uiStrings.filter(s => s.legacy).length,
        chinese: uiStrings.filter(s => /[\u3400-\u9fff]/.test(s.value)).length
      },
      uiStrings
    };
  }

  rawMatches(re) {
    const flags = re.flags.includes('g') ? re.flags : re.flags + 'g';
    const rx = new RegExp(re.source, flags);
    const hits = []; let m;
    while ((m = rx.exec(this.text))) {
      const tok = this.tokenAt(m.index);
      let cls, tokInfo = null;
      if (tok) {
        cls = this.classifyToken(tok);
        tokInfo = { type: tok.type, raw: trimSnippet(tok.raw, 360), value: tok.value, line: tok.line };
      } else {
        const inScript = this.inlineScripts.some(s => m.index >= s.contentStart && m.index < s.contentEnd);
        cls = inScript ? { kind: 'code', player: false, legacy: false } : { kind: this.htmlStrings.some(h => h.start <= m.index && m.index < h.end) ? 'html_text' : 'html_markup', player: true, legacy: false };
      }
      hits.push({ match: m[0], index: m.index, line: this.lineOf(m.index), classification: cls, token: tokInfo, context: this.snippetAt(this.lineOf(m.index), 0) });
      if (m.index === rx.lastIndex) rx.lastIndex++;
    }
    return hits;
  }
}

function extractFunctionSource(doc, name) {
  const f = doc.findFunction(name);
  if (f) return f.source;
  const b = doc.findBinding(name);
  if (b && /(?:=>|\bfunction\b)/.test(b.initSource)) return `const ${name} = ${b.initSource};`;
  return null;
}

function makeCoreSource(doc) {
  const parts = [];
  const diff = doc.findBinding('DIFF');
  if (diff) parts.push('const DIFF = ' + diff.initSource + ';');
  for (const nm of ['BOSS_EVERY']) {
    const b = doc.findBinding(nm);
    if (b) parts.push(`const ${nm} = ${b.initSource};`);
  }
  for (const fn of ['picksForWave', 'bossPickTag', 'bossRuleLine', 'bossPhase2Threshold']) {
    const f = doc.findFunction(fn);
    if (f) parts.push(f.source);
  }
  return parts.join('\n');
}

function vmRun(ctx, code) {
  return vm.runInContext(code, ctx, { timeout: 1200, filename: 'v431-text-audit-snippet.js' });
}

function evalCore(doc, expr, env = {}) {
  const src = makeCoreSource(doc);
  if (!src) throw new Error('未找到核心常量/函数');
  const ctx = vm.createContext(Object.assign({ OPT: { diff: 1 }, S: { runPicks: 0, runPickShown: 0 } }, env));
  vmRun(ctx, src);
  return JSON.parse(vmRun(ctx, `JSON.stringify(${expr})`));
}

function badTokens(s) {
  const out = [];
  const re = /\b(?:undefined|NaN|null)\b|\[object Object\]|�|\bTODO\b|\bFIXME\b|\{\{|\}\}/g;
  let m; while ((m = re.exec(String(s)))) out.push(m[0]);
  return out;
}

function firstLineOfMatch(doc, re) {
  const m = re.exec(doc.text);
  return m ? doc.lineOf(m.index) : null;
}

function evAtLine(doc, line, role = 'context', extra = 0) {
  if (!line) return null;
  return doc.ev(line, role, extra);
}

function evScan(doc, context, role = 'scan') {
  return { file: doc.rel, line: null, endLine: null, role, context };
}

function uniqEvidence(list) {
  const seen = new Set(), out = [];
  for (const e of list) {
    if (!e) continue;
    const key = [e.file, e.line, e.role, e.context].join('|');
    if (seen.has(key)) continue;
    seen.add(key); out.push(e);
  }
  return out;
}

function result(outcome, severity, summary, extra = {}) {
  return Object.assign({ outcome, severity, summary, evidence: [], suggestion: '', advisories: [], notes: [], facts: {} }, extra);
}

function evalTutCoachInfo(doc, step, kind, diff = 1) {
  const f = doc.findFunction('tutCoachInfo');
  if (!f) throw new Error('未找到 tutCoachInfo()');
  const core = makeCoreSource(doc);
  if (!core) throw new Error('未找到核心常量/函数');
  const ctx = vm.createContext({ OPT: { diff }, __kind: kind, __step: step });
  vmRun(ctx, core);
  vmRun(ctx, 'function tutInputKind(){ return globalThis.__kind; }\nlet TUT = { step: globalThis.__step };');
  vmRun(ctx, f.source);
  return JSON.parse(vmRun(ctx, 'JSON.stringify(tutCoachInfo())'));
}

function evalTutCardsLines(doc) {
  const f = doc.findFunction('tutCardsLines');
  if (!f) throw new Error('未找到 tutCardsLines()');
  const parts = [];
  for (const nm of ['MAX_PINS', 'CARD_N']) {
    const b = doc.findBinding(nm);
    if (!b) throw new Error('未找到常量 ' + nm);
    parts.push(`const ${nm} = ${b.initSource};`);
  }
  parts.push(f.source);
  const ctx = vm.createContext({});
  vmRun(ctx, parts.join('\n'));
  return JSON.parse(vmRun(ctx, 'JSON.stringify(tutCardsLines())'));
}

function analyzeRerollBranch(doc) {
  const fn = doc.findFunction('clickCard');
  if (!fn) return { found: false, reason: '未找到 clickCard()' };
  const t = doc.codeTokens;
  for (let i = fn.tokenStart; i <= fn.tokenEnd; i++) {
    if (!(t[i].type === 'ident' && t[i].value === 'if' && t[i + 1] && t[i + 1].value === '(')) continue;
    const pclose = doc.pairs.get(i + 1);
    if (pclose == null) continue;
    const cond = doc._tokText(i + 1, pclose);
    if (!/rerollRect\s*\(/.test(cond) || /lockRect/.test(cond)) continue;
    const b = pclose + 1;
    if (!t[b] || t[b].value !== '{') continue;
    const bend = doc.pairs.get(b);
    if (bend == null) continue;
    const idents = [];
    for (let k = b + 1; k < bend; k++) if (t[k].type === 'ident') idents.push(t[k].value);
    const body = doc.text.slice(t[b].start, t[bend].end);
    const forbidden = new Set(['score', 'runPicks', 'runPickShown', 'taken', 'coin', 'coins', 'gold', 'gem', 'gems', 'ticket', 'tickets', 'money', 'cash', 'currency', 'cost', 'price', 'reroll', 'rerolls', 'rerollCost', 'rerollCount', 'rerollLeft', 'rerollUsed', 'rerollFreeCount', 'ad', 'ads', 'adWatch', 'watchAd', 'pay', 'paid', 'fee', 'fees']);
    const forbiddenHits = [...new Set(idents.filter(x => forbidden.has(x)))];
    const hasPick = /cards\s*=\s*pickCards\s*\(/.test(body);
    const hasReturn = /\breturn\b/.test(body);
    return {
      found: true, line: doc.lineOf(t[i].start), endLine: doc.lineOf(t[bend].start), body: trimSnippet(body, 600),
      hasPick, hasReturn, forbiddenHits, freeUnlimited: hasPick && hasReturn && forbiddenHits.length === 0,
      branchStartPos: t[i].start
    };
  }
  return { found: false, reason: 'clickCard() 中未定位到 rerollRect() 分支' };
}

function estimateTextWidth(s, fs) {
  let w = 0;
  for (const ch of String(s)) {
    const cp = ch.codePointAt(0);
    if (cp >= 0x2e80) w += fs;
    else if (ch === ' ') w += fs * 0.32;
    else if (/[A-Z0-9]/.test(ch)) w += fs * 0.62;
    else w += fs * 0.56;
  }
  return w;
}

/* =========================================================================
 * 规则 1：旧词 / 错误表述
 * ========================================================================= */
function ruleOldLingo(doc) {
  const hits = [];
  for (const p of OLD_PHRASES) {
    for (const h of doc.rawMatches(p.re)) hits.push(Object.assign({ phrase: p }, h));
  }
  // 旧全屏教程是否仍会被调用（排除函数声明本身）
  const t = doc.codeTokens, legacyCallSites = [];
  for (let i = 1; i < t.length - 1; i++) {
    if (t[i].type === 'ident' && t[i].value === 'beginTutorial' && t[i + 1].value === '(') {
      const prev = t[i - 1].value;
      if (prev !== 'function') legacyCallSites.push(doc.lineOf(t[i].start));
    }
  }
  const startFn = doc.findFunction('startGame');
  const newFlow = !!(startFn && /beginTutorialV2\s*\(/.test(startFn.source));
  const active = [], inactiveLegacy = [], comments = [], internal = [], codeOnly = [];
  for (const h of hits) {
    const kind = h.classification.kind;
    if (h.classification.legacy) {
      if (legacyCallSites.length) active.push(h); else inactiveLegacy.push(h);
    } else if (kind === 'comment') comments.push(h);
    else if (kind === 'internal_log' || kind === 'internal_error' || kind === 'internal_or_config' || kind === 'code') internal.push(h);
    else if (h.classification.player) active.push(h);
    else codeOnly.push(h);
    h.visibility = h.classification.legacy ? (legacyCallSites.length ? 'legacy_active' : 'legacy_inactive') : (active.includes(h) ? 'active_ui' : (comments.includes(h) ? 'comment' : 'non_visible'));
  }
  const evHits = (arr, role) => arr.slice(0, 12).map(h => Object.assign(doc.ev(h.line, role, 0), { match: h.match, classification: h.classification.kind, visibility: h.visibility }));
  const facts = {
    phrases: OLD_PHRASES.map(p => ({ id: p.id, label: p.label })),
    legacyCallSites, newFlowUsesV2: newFlow,
    counts: { total: hits.length, activeUi: active.length, legacyInactive: inactiveLegacy.length, comments: comments.length, internalOrCode: internal.length + codeOnly.length }
  };
  if (active.length) {
    const fail = newFlow;
    const out = result(fail ? 'FAIL' : 'GAP', '应修',
      fail ? `新流程已启用，但玩家可见文案仍残留旧词（${active.length} 处）` : `沿用 v43 旧教程/旧选卡文案，旧词仍在生效路径（${active.length} 处）；属基线缺口`,
      {
        implemented: newFlow,
        evidence: uniqEvidence([
          ...evHits(active, 'active_ui'),
          ...legacyCallSites.slice(0, 2).map(l => doc.ev(l, 'legacy_call_site')),
          startFn ? doc.ev(doc.lineOf(startFn.start), 'startGame_entry') : null
        ]),
        suggestion: '统一为：『每清完一波抽一次，五张里选一张；BOSS 波后连抽 3 次；右上角方块可锁定』；BOSS 行改为『每 10 波是要塞 BOSS；残血触发「核心过载」：简单 40% / 普通 50% / 困难 60%（本局 普通 50%）』；三连选进度显示『BOSS 奖励 1/3、2/3、3/3』。',
        facts
      });
    if (!fail) out.notes.push('v43 基线与隔离渲染副本（若尚未并入 B1）同样存在，按 baseline gap 处理，不算回归。');
    return out;
  }
  const evidence = [];
  if (inactiveLegacy.length) evidence.push(...evHits(inactiveLegacy, 'legacy_inactive'));
  if (comments.length) evidence.push(...evHits(comments, 'comment_only'));
  if (internal.length) evidence.push(...evHits(internal, 'non_visible'));
  if (newFlow) evidence.push(doc.ev(doc.lineOf(startFn.start), 'new_flow_entry'));
  evidence.push(evScan(doc, `全文件检索 ${OLD_PHRASES.map(p => '「' + p.label + '」').join('、')}：0 处生效玩家文案；命中合计 ${hits.length}。`));
  const out = result('PASS', '—',
    inactiveLegacy.length
      ? `生效 UI 已清零旧词；${inactiveLegacy.length} 处仅留在未被调用的旧 TUT_STEPS 兼容路径`
      : (hits.length ? `生效 UI 已清零旧词；${hits.length} 处仅在注释/内部串` : '全文件无「五选一」「半血」「还剩 N 项」等旧表述'),
    { implemented: newFlow || hits.length === 0, evidence: uniqEvidence(evidence), facts });
  out.notes.push('旧兼容代码可保留，前提是 beginTutorial 无活动调用点且新流程不渲染 TUT_STEPS；本规则同时核验了这两点。');
  if (!legacyCallSites.length) out.notes.push('legacyCallSites=0：beginTutorial 仅剩定义，tutorialStep 不会由新流程置为非负值。');
  return out;
}

/* =========================================================================
 * 规则 2：BOSS 二阶段阈值 40/50/60 与同源
 * ========================================================================= */
function ruleBossThreshold(doc) {
  const diffB = doc.findBinding('DIFF');
  const thFn = doc.findFunction('bossPhase2Threshold');
  const ruleFn = doc.findFunction('bossRuleLine');
  let diff = [];
  try { diff = evalCore(doc, 'DIFF.map(d => ({n:d.n, phase2:d.phase2, cnt:d.cnt, spd:d.spd, rate:d.rate}))'); } catch (e) { /* missing */ }
  const hasPhase2 = diff.length === 3 && diff.every(d => typeof d.phase2 === 'number');
  const evidenceBase = uniqEvidence([
    diffB ? doc.ev(diffB.line, 'diff_source') : null,
    thFn ? doc.ev(doc.lineOf(thFn.start), 'threshold_fn') : null,
    ruleFn ? doc.ev(doc.lineOf(ruleFn.start), 'rule_line_fn') : null
  ]);
  if (!hasPhase2) {
    const coachInfoLine = firstLineOfMatch(doc, /function\s+tutCoachInfo\s*\(/);
    return result('GAP', '应修', 'DIFF 三档尚无 phase2 字段；阈值仍由 bossPhase2Threshold() 硬编码，属 v43 基线缺口（TUT-09 未落地）', {
      implemented: false,
      evidence: uniqEvidence([...evidenceBase, evAtLine(doc, coachInfoLine, 'coach_copy'), evScan(doc, 'v43 基线：DIFF 无 phase2；bossPhase2Threshold() 内为 0.40/0.50/0.60 硬编码；TUT-09 未实现。')]),
      suggestion: '在 DIFF 三档加入 phase2:0.40/0.50/0.60，令 bossPhase2Threshold() 返回 (DIFF[OPT.diff] || DIFF[1]).phase2；文案用 bossRuleLine() 动态输出：『每 10 波是要塞 BOSS；残血触发「核心过载」：简单 40% / 普通 50% / 困难 60%（本局 普通 50%）』。',
      facts: { diff, hasPhase2 }
    });
  }
  const pcts = diff.map(d => Math.round(d.phase2 * 100));
  const namesOk = diff.map(d => d.n).join('/') === '简单/普通/困难';
  let thresholds = null, thErr = null, ruleLines = null, ruleErr = null;
  try { thresholds = evalCore(doc, '(()=>{const o=[];for(let d=0;d<3;d++){OPT.diff=d;o.push(bossPhase2Threshold());}return o;})()'); } catch (e) { thErr = e.message; }
  try { ruleLines = evalCore(doc, '(()=>{const o=[];for(let d=0;d<3;d++){OPT.diff=d;o.push(bossRuleLine());}return o;})()'); } catch (e) { ruleErr = e.message; }
  const facts = { diff, pcts, thresholds, ruleLines, errors: { threshold: thErr, ruleLine: ruleErr } };
  if (!namesOk || pcts.join('/') !== '40/50/60' || (thresholds && thresholds.some((v, i) => Math.abs(v - diff[i].phase2) > 1e-9))) {
    return result('FAIL', '阻断', `BOSS 二阶段阈值不一致：DIFF=${pcts.join('/')}%，运行值=${thresholds ? thresholds.map(v => Math.round(v * 100)).join('/') + '%' : '不可求值'}`, {
      implemented: true, evidence: evidenceBase, facts,
      suggestion: '三档固定为简单 40% / 普通 50% / 困难 60%，阈值函数与文案均只读 DIFF[].phase2。'
    });
  }
  const sourceIssues = [];
  if (!thFn) sourceIssues.push('缺少 bossPhase2Threshold()');
  else {
    if (!/phase2/.test(thFn.source) || !/DIFF/.test(thFn.source)) sourceIssues.push('bossPhase2Threshold() 未读取 DIFF.phase2');
    if (/\b0\.[456]0?\b|\b(?:40|50|60)\s*\/\s*100\b/.test(thFn.source)) sourceIssues.push('bossPhase2Threshold() 仍含硬编码阈值');
  }
  const trigRe = /e\.hp\s*<=\s*e\.maxhp\s*\*\s*bossPhase2Threshold\s*\(\s*\)/;
  const trigM = trigRe.exec(doc.text);
  if (!trigM) sourceIssues.push('战斗触发点未使用 e.maxhp * bossPhase2Threshold()');
  if (sourceIssues.length) {
    return result('FAIL', '应修', 'BOSS 阈值同源被破坏：' + sourceIssues.join('；'), {
      implemented: true, facts,
      evidence: uniqEvidence([...evidenceBase, trigM ? doc.ev(doc.lineOf(trigM.index), 'trigger') : null]),
      suggestion: 'bossPhase2Threshold() 仅返回 (DIFF[OPT.diff] || DIFF[1]).phase2；updateEnemies 中以 e.hp <= e.maxhp * bossPhase2Threshold() 触发。'
    });
  }
  if (!ruleLines) {
    return result('GAP', '应修', 'DIFF.phase2 与阈值函数已同源，但缺少动态 BOSS 规则文案 bossRuleLine()', {
      implemented: true, facts, evidence: evidenceBase,
      suggestion: '新增 bossRuleLine()，动态读取 BOSS_EVERY 与 DIFF 三档 phase2，并标注当前难度。'
    });
  }
  const copyIssues = [];
  ruleLines.forEach((line, i) => {
    const p = pcts[i], n = diff[i].n;
    if (!/残血/.test(line)) copyIssues.push(`第${i + 1}档缺「残血」`);
    if (/半血/.test(line)) copyIssues.push(`第${i + 1}档出现旧词「半血」`);
    if (!line.includes(`${n} ${p}%`)) copyIssues.push(`第${i + 1}档未列出「${n} ${p}%」`);
    if (!line.includes(`本局 ${n} ${p}%`)) copyIssues.push(`第${i + 1}档「本局」标签未对齐 ${n} ${p}%`);
    for (const [nm2, pc2] of diff.map(d => [d.n, Math.round(d.phase2 * 100)])) {
      if (!line.includes(`${nm2} ${pc2}%`)) copyIssues.push(`第${i + 1}档未列出「${nm2} ${pc2}%」`);
    }
  });
  const coachChecks = [];
  if (ruleFn) {
    for (const kind of ['kb', 'touch']) {
      for (let d = 0; d < 3; d++) {
        try {
          const info = evalTutCoachInfo(doc, 2, kind, d);
          const got = info && info.lines && info.lines.find(x => /核心过载/.test(x));
          coachChecks.push({ kind, diff: diff[d].n, got, expected: ruleLines[d], ok: got === ruleLines[d] });
          if (got !== ruleLines[d]) copyIssues.push(`tutCoachInfo(${kind}, step2, ${diff[d].n}) 的 BOSS 行未与 bossRuleLine() 同源`);
        } catch (e) {
          coachChecks.push({ kind, diff: diff[d].n, error: e.message, ok: false });
          copyIssues.push(`tutCoachInfo(${kind}, step2, ${diff[d].n}) 不可求值：${e.message}`);
        }
      }
    }
  } else {
    copyIssues.push('缺少 bossRuleLine()');
  }
  const evidence = uniqEvidence([
    ...evidenceBase,
    doc.ev(doc.lineOf(trigM.index), 'trigger'),
    ...(ruleFn ? [doc.ev(doc.lineOf(ruleFn.start), 'dynamic_copy')] : []),
    ...(coachChecks.filter(c => !c.ok).map(c => evAtLine(doc, firstLineOfMatch(doc, /function\s+tutCoachInfo\s*\(/), 'coach_copy')))
  ]);
  if (copyIssues.length) {
    return result('FAIL', '应修', 'BOSS 阈值同源但文案不一致：' + [...new Set(copyIssues)].join('；'), {
      implemented: true, facts: Object.assign(facts, { coachChecks }), evidence,
      suggestion: '所有 BOSS 阈值行直接调用 bossRuleLine()，保留「残血触发核心过载」，不要手写 40/50/60 或「半血」。'
    });
  }
  return result('PASS', '—', 'DIFF.phase2 = 40%/50%/60%，bossPhase2Threshold() 与战斗触发、tutCoachInfo 键鼠/触屏文案全部同源', {
    implemented: true, facts: Object.assign(facts, { coachChecks }), evidence
  });
}

/* =========================================================================
 * 规则 3：BOSS 三连选与进度 1/3..3/3
 * ========================================================================= */
function ruleBossPicks(doc) {
  const picksFn = doc.findFunction('picksForWave');
  const tagFn = doc.findFunction('bossPickTag');
  const checkFn = doc.findFunction('checkWave');
  const clickFn = doc.findFunction('clickCard');
  const cardsFn = doc.findFunction('drawCards');
  const baseEvidence = uniqEvidence([
    picksFn ? doc.ev(doc.lineOf(picksFn.start), 'picks_for_wave') : null,
    tagFn ? doc.ev(doc.lineOf(tagFn.start), 'boss_pick_tag') : null,
    checkFn ? doc.ev(doc.lineOf(checkFn.start), 'check_wave') : null,
    clickFn ? doc.ev(doc.lineOf(clickFn.start), 'click_card') : null,
    cardsFn ? doc.ev(doc.lineOf(cardsFn.start), 'draw_cards') : null
  ]);
  if (!picksFn) {
    return result('GAP', '应修', '尚无 picksForWave()/BOSS 三连选进度；仍为 v43 的「还剩 N 项」基线实现', {
      implemented: false, evidence: baseEvidence,
      suggestion: '新增 picksForWave(w)：w%10===0 返回 3，其余 1；checkWave 与选卡 UI 共用；顶部显示 BOSS 奖励 1/3 → 2/3 → 3/3。',
      facts: { hasPicksForWave: false, hasBossPickTag: !!tagFn }
    });
  }
  const waves = evalCore(doc, 'Array.from({length:30},(_,i)=>[i+1,picksForWave(i+1)])');
  const wrongWaves = waves.filter(([w, n]) => n !== (w % 10 === 0 ? 3 : 1));
  const facts = { waves, wrongWaves, checkUsesPicksForWave: false, clickProgress: {}, tags: [] };
  const issues = [];
  if (wrongWaves.length) issues.push('picksForWave() 结果不符合「每 10 波 3 次、其余 1 次」：' + wrongWaves.map(x => `W${x[0]}=${x[1]}`).join(', '));
  facts.checkUsesPicksForWave = !!(checkFn && /S\.runPicks\s*=\s*picksForWave\s*\(\s*S\.wave\s*\)/.test(checkFn.source));
  if (!facts.checkUsesPicksForWave) issues.push('checkWave() 未以 picksForWave(S.wave) 赋值 S.runPicks');
  facts.clickProgress = {
    increments: !!(clickFn && /S\.runPickShown\s*=\s*\(\s*S\.runPickShown\s*\|\|\s*0\s*\)\s*\+\s*1/.test(clickFn.source)),
    loopsUntilRunPicks: !!(clickFn && /S\.runPickShown\s*<\s*\(\s*S\.runPicks\s*\|\|\s*1\s*\)/.test(clickFn.source)),
    reassignsCards: !!(clickFn && /cards\s*=\s*pickCards\s*\(\s*\)/.test(clickFn.source))
  };
  if (!facts.clickProgress.increments || !facts.clickProgress.loopsUntilRunPicks || !facts.clickProgress.reassignsCards) issues.push('clickCard() 未按 runPickShown < runPicks 连续续抽');
  if (!tagFn) {
    return result('GAP', '应修', 'picksForWave() 已存在，但未实现显示 1/3..3/3 的 BOSS 进度文案', {
      implemented: true, evidence: uniqEvidence([...baseEvidence, ...(issues.length ? [evScan(doc, issues.join('；'))] : [])]), facts,
      suggestion: '新增 bossPickTag()：runPicks>1 时按 Math.min(runPicks, runPickShown+1)+"/"+runPicks 输出「BOSS 奖励 n/3」，并在有无锁定两条顶部提示都拼接。'
    });
  }
  const tags = evalCore(doc, '(()=>{const o=[];for(const rp of [1,3]) for(let sh=0; sh<=rp; sh++){S.runPicks=rp;S.runPickShown=sh;o.push({rp,sh,tag:bossPickTag()});}return o;})()');
  facts.tags = tags;
  for (let sh = 0; sh < 3; sh++) {
    const hit = tags.find(x => x.rp === 3 && x.sh === sh);
    if (!hit || !hit.tag.includes(`BOSS 奖励 ${sh + 1}/3`)) issues.push(`runPicks=3/runPickShown=${sh} 未输出「BOSS 奖励 ${sh + 1}/3」`);
    if (hit && /还剩/.test(hit.tag)) issues.push(`runPicks=3/runPickShown=${sh} 仍输出旧「还剩」`);
  }
  for (const x of tags.filter(x => x.rp === 1)) if (x.tag !== '') issues.push('普通波（runPicks=1）不应显示 BOSS 奖励进度');
  if (cardsFn) {
    const src = cardsFn.source;
    facts.cardsUsesTag = /bossPickTag\s*\(/.test(src);
    facts.lockBranchAppendsTag = /锁定[\s\S]{0,220}\+\s*pickTag\s*\+/.test(src);
    facts.normalBranchAppendsTag = /pickTip\s*\+\s*pickTag/.test(src);
    if (!facts.cardsUsesTag) issues.push('drawCards() 未调用 bossPickTag()');
    if (!facts.lockBranchAppendsTag) issues.push('drawCards() 有锁定卡时顶部提示未拼接 pickTag（该分支玩家看不到进度）');
    if (!facts.normalBranchAppendsTag) issues.push('drawCards() 普通顶部提示未拼接 pickTag');
  } else issues.push('缺少 drawCards()');
  if (issues.length) {
    return result('FAIL', '应修', 'BOSS 三连选进度与实现不一致：' + [...new Set(issues)].join('；'), {
      implemented: true, facts,
      evidence: uniqEvidence([...baseEvidence,
        evAtLine(doc, firstLineOfMatch(doc, /S\.runPicks\s*=\s*picksForWave/), 'runpicks_assignment'),
        evAtLine(doc, firstLineOfMatch(doc, /S\.runPickShown\s*=.*runPickShown/), 'click_progress'),
        evAtLine(doc, firstLineOfMatch(doc, /const\s+pickTag\s*=\s*bossPickTag/), 'draw_tag')]),
      suggestion: '由 picksForWave() 统一决定 runPicks，bossPickTag() 统一返回『BOSS 奖励 n/3』；有锁定和无锁定两条顶部提示都追加 pickTag。'
    });
  }
  return result('PASS', '—', 'picksForWave() 在 W10/W20/W30 返回 3、其余 1；checkWave/clickCard 使用同一 runPicks；UI 依次输出 BOSS 奖励 1/3、2/3、3/3', {
    implemented: true, facts,
    evidence: uniqEvidence([...baseEvidence,
      evAtLine(doc, firstLineOfMatch(doc, /S\.runPicks\s*=\s*picksForWave/), 'runpicks_assignment'),
      evAtLine(doc, firstLineOfMatch(doc, /S\.runPickShown\s*<\s*\(S\.runPicks/), 'click_progress'),
      evAtLine(doc, firstLineOfMatch(doc, /const\s+pickTag\s*=\s*bossPickTag/), 'draw_tag')])
  });
}

/* =========================================================================
 * 规则 4：换一批 = 免费不限次（代码事实与 UI 文案一致）
 * ========================================================================= */
function ruleReroll(doc) {
  const branch = analyzeRerollBranch(doc);
  const active = doc.inventory.uiStrings.filter(s => !s.legacy);
  let lines = null, linesErr = null;
  try { lines = evalTutCardsLines(doc); } catch (e) { linesErr = e.message; }
  const rerollLines = (lines || []).filter(x => /换一批/.test(x));
  const lineHasFree = rerollLines.some(x => /免费/.test(x));
  const lineHasUnlimited = rerollLines.some(x => /不限次数/.test(x));
  const lineHasCount = rerollLines.some(x => new RegExp('重抽\\s*\\d+\\s*张').test(x));
  const explicitInInventory = active.some(s => /换一批|重抽/.test(s.value) && /免费/.test(s.value) && /不限次数/.test(s.value));
  const explicit = (lineHasFree && lineHasUnlimited && lineHasCount) || explicitInInventory;
  const headerCoach = active.filter(s => /换一批免费|免费换一批/.test(s.value));
  const nonCoachFirst = active.filter(s => /第一张升级卡/.test(s.value) && /换一批/.test(s.value));
  const costClaims = active.filter(s => /换一批|重抽/.test(s.value) && /(?:花费|消耗|扣除|支付|金币|钻石|点券|看广告|看视频|每日.{0,6}次|仅.{0,6}次)/.test(s.value) && !/(?:不|无|免)(?:消耗|花费|扣除|支付)|免费/.test(s.value));
  const facts = {
    branch, lines: lines || [], linesError: linesErr, lineHasFree, lineHasUnlimited, lineHasCount, explicitInInventory,
    headerCoachLines: headerCoach.map(s => s.line), nonCoachFirstLines: nonCoachFirst.map(s => s.line), costClaimLines: costClaims.map(s => s.line)
  };
  const branchLine = branch.found ? branch.line : null;
  const evidence = uniqEvidence([
    branch.found ? doc.ev(branch.line, 'reroll_branch', Math.max(0, branch.endLine - branch.line)) : null,
    evAtLine(doc, firstLineOfMatch(doc, /uiBtn\s*\(\s*rerollRect\s*\(\s*\)\s*,\s*'换一批'/), 'reroll_button'),
    evAtLine(doc, firstLineOfMatch(doc, /function\s+tutCardsLines\s*\(/), 'coach_reroll_lines'),
    ...headerCoach.slice(0, 3).map(s => doc.ev(s.line, 'first_pick_header')),
    ...nonCoachFirst.slice(0, 2).map(s => doc.ev(s.line, 'non_coach_fallback'))
  ]);
  const suggestionLines = [
    '① 卡牌：点卡面装上，效果本局立即生效',
    '② 锁定：点右上角方块，最多 5 张；锁定后每次抽卡必出',
    '③ 换一批：免费重抽 5 张，不限次数，不占本次选卡'
  ];
  if (!branch.found) {
    return result('GAP', '应修', '无法定位 clickCard() 的换一批分支：' + branch.reason, { implemented: false, evidence, suggestion: '保持 rerollRect() 分支仅 cards=pickCards(); saveRun(); SFX.ui(); return;，不引入成本或次数。', facts });
  }
  if (!explicit) {
    return result('GAP', '应修', '换一批代码仍免费无限，但 UI 尚未明确写出「免费」「不限次数」——属 v43 基线缺口（TUT-07 文案未落地）', {
      implemented: false, evidence, facts,
      suggestion: '首卡教练三行写为：' + suggestionLines.join(' / ') + '；顶部首卡提示写明「换一批免费」。'
    });
  }
  if (!branch.freeUnlimited) {
    const why = !branch.hasPick ? '分支不再调用 pickCards() 重抽' : (!branch.hasReturn ? '分支未提前返回' : '分支出现成本/次数/进度字段：' + branch.forbiddenHits.join(', '));
    return result('FAIL', '阻断', 'UI 宣称「免费/不限次数」，但 clickCard() 换一批实现与事实冲突：' + why, {
      implemented: true, evidence, facts,
      suggestion: '要么恢复 rerollRect() 分支为仅 cards=pickCards(); saveRun(); SFX.ui(); return;（无分数、次数、货币、选卡进度变化），要么先改产品口径与文案；v43.1 已批准口径是保持免费无限。'
    });
  }
  if (costClaims.length) {
    return result('FAIL', '应修', '存在与免费不限次相冲突的换一批成本/次数文案：' + costClaims.map(s => `L${s.line}「${trimSnippet(s.value, 80)}」`).join('；'), {
      implemented: true, evidence: uniqEvidence([...evidence, ...costClaims.map(s => doc.ev(s.line, 'conflicting_cost_copy'))]), facts,
      suggestion: '删除不存在的成本/次数表述，统一写「换一批：免费重抽 5 张，不限次数，不占本次选卡」。'
    });
  }
  const adv = [];
  if (nonCoachFirst.length && nonCoachFirst.some(s => !/不限/.test(s.value))) {
    adv.push({
      id: 'reroll-fallback-unlimited',
      severity: '建议',
      summary: '非教练态的首卡提示只写「免费换一批」，未写「不限次数」；跳过引导的玩家看不到教练三行里的不限次说明。',
      evidence: nonCoachFirst.filter(s => !/不限/.test(s.value)).slice(0, 2).map(s => doc.ev(s.line, 'non_coach_copy')),
      suggestion: '把回退顶部提示改为「第一张升级卡：选一件装上车 · 右上角方块可锁定 · 免费换一批（不限次数）」。'
    });
  }
  return result('PASS', '—', '换一批实现仅重抽 5 张并保存/音效，无分数、货币、次数或选卡进度变化；首卡教练明确写「免费重抽 5 张，不限次数，不占本次选卡」', {
    implemented: true, evidence, facts, advisories: adv
  });
}

/* =========================================================================
 * 规则 5：新手引导/暂停/标题/首卡 —— 键鼠/触屏文案与实现
 * ========================================================================= */
function ruleOnboardingCopy(doc) {
  const startFn = doc.findFunction('startGame');
  const beginV2 = doc.findFunction('beginTutorialV2');
  const newFlow = !!(startFn && beginV2 && /beginTutorialV2\s*\(/.test(startFn.source) && !/\bbeginTutorial\s*\(/.test(startFn.source));
  const t = doc.codeTokens;
  const legacyCallLines = [];
  for (let i = 1; i < t.length - 1; i++) if (t[i].type === 'ident' && t[i].value === 'beginTutorial' && t[i + 1].value === '(' && t[i - 1].value !== 'function') legacyCallLines.push(doc.lineOf(t[i].start));
  if (!newFlow) {
    return result('GAP', '应修', '新玩家仍进入 v43 旧三页全屏教程（beginTutorial），尚无 v2 按输入源自适应的键鼠/触屏引导——属基线缺口', {
      implemented: false,
      evidence: uniqEvidence([
        startFn ? doc.ev(doc.lineOf(startFn.start), 'startgame_old_tutorial') : null,
        ...legacyCallLines.slice(0, 2).map(l => doc.ev(l, 'legacy_call_site')),
        evAtLine(doc, firstLineOfMatch(doc, /const\s+TUT_STEPS\s*=/), 'legacy_tut_steps')
      ]),
      suggestion: 'B1 需落地 beginTutorialV2/TUT_STEPS 自适应文案：键鼠 step0「WASD 移动 · 鼠标瞄准 · 按住左键开火」；触屏 step0「左半屏拖动移动 · 右半屏按住拖动瞄准并开火」；step2 见 TUT-02 表。',
      facts: { newFlow: false, legacyCallLines }
    });
  }
  let infos = {};
  const errors = [];
  for (const [step, kind] of [[0, 'kb'], [0, 'touch'], [2, 'kb'], [2, 'touch']]) {
    try { infos[`${step}-${kind}`] = evalTutCoachInfo(doc, step, kind, 1); }
    catch (e) { errors.push(`tutCoachInfo(step=${step},${kind}): ${e.message}`); }
  }
  const txt = (k) => { const x = infos[k]; return x ? [x.title, ...(x.lines || []), x.ok || ''].join('\n') : ''; };
  const issues = [...errors];
  const checks = {};
  const req = (cond, msg) => { if (!cond) issues.push(msg); return !!cond; };
  const kb0 = txt('0-kb'), touch0 = txt('0-touch'), kb2 = txt('2-kb'), touch2 = txt('2-touch');
  checks.step0kb = [
    req(/WASD/.test(kb0) && /鼠标/.test(kb0) && /(?:按住)?左键/.test(kb0) && /开火/.test(kb0), '键鼠 step0 未写明 WASD/鼠标/左键开火'),
    req(!/(触屏|半屏|双指)/.test(kb0), '键鼠 step0 混入触屏操作词')
  ].every(Boolean);
  checks.step0touch = [
    req(/左半屏.*拖动/.test(touch0) && /右半屏.*(?:按住.*)?拖动.*瞄准.*开火/.test(touch0), '触屏 step0 未写明左半屏拖动移动/右半屏拖动瞄准开火'),
    req(!/(WASD|鼠标|左键|SHIFT|ESC)/.test(touch0), '触屏 step0 混入键鼠用词')
  ].every(Boolean);
  checks.step2kb = [
    req(/(?:SHIFT|鼠标右键)/.test(kb2) && /冲刺/.test(kb2), '键鼠 step2 未写明 SHIFT/鼠标右键冲刺'),
    req(/V\s*切换视角/.test(kb2), '键鼠 step2 未写明 V 切换视角'),
    req(/P\/ESC\s*暂停/.test(kb2) && /暂停/.test(kb2), '键鼠 step2 未写明 P/ESC 暂停'),
    req(/扫描线/.test(kb2), '键鼠 step2 未说明 C 切换扫描线'),
    req(!/(左半屏|双指)/.test(kb2), '键鼠 step2 混入触屏操作词')
  ].every(Boolean);
  checks.step2touch = [
    req(/左半屏.*双击.*冲刺/.test(touch2), '触屏 step2 未写明左半屏双击冲刺'),
    req(/双指/.test(touch2) && /旋转/.test(touch2) && /倾斜/.test(touch2) && /缩放/.test(touch2), '触屏 step2 未写明双指旋转/倾斜/缩放'),
    req(/顶部暂停键/.test(touch2) && /暂停与设置|暂停/.test(touch2), '触屏 step2 未写明顶部暂停键暂停与设置'),
    req(!/(WASD|SHIFT|鼠标|左键|右键|P\/)/.test(touch2), '触屏 step2 混入键鼠专属操作')
  ].every(Boolean);
  // 标题操作行（v43 既有）
  const titleKb = doc.inventory.uiStrings.find(s => !s.legacy && /WASD 移动/.test(s.value) && /左键开火/.test(s.value));
  const titleTouch = doc.inventory.uiStrings.find(s => !s.legacy && /手机：/.test(s.value) && /左半屏移动/.test(s.value));
  checks.title = [
    req(!!titleKb && /SHIFT\/右键冲刺/.test(titleKb.value) && /V 视角/.test(titleKb.value) && /P 暂停/.test(titleKb.value), '标题键鼠操作行与 SHIFT/右键冲刺、V 视角、P 暂停不一致或缺失'),
    req(!!titleTouch && /右半屏瞄准开火/.test(titleTouch.value) && /左半屏双击冲刺/.test(titleTouch.value) && /双指旋转\/倾斜\/缩放/.test(titleTouch.value), '标题触屏操作行与实现术语不一致或缺失')
  ].every(Boolean);
  // 文案宣称 → 实现映射
  const dEnemy = doc.findFunction('updateEnemies');
  const updPlayer = doc.findFunction('updatePlayer');
  const drawTel = doc.findFunction('drawEnemyTelegraphs');
  const codeMap = {
    shiftDash: /\(e\.code==='ShiftLeft'\|\|e\.code==='ShiftRight'\)[^\n]{0,80}tryDash\s*\(/.test(doc.text),
    rightMouseDash: /e\.button\s*===\s*2\s*\)\s*\{\s*tryDash\s*\(\)/.test(doc.text),
    vTogglesView: /e\.code\s*===\s*'KeyV'[\s\S]{0,180}OPT\.yaw/.test(doc.text),
    pEscTogglesPause: /e\.code\s*===\s*'KeyP'\s*\|\|\s*e\.code\s*===\s*'Escape'/.test(doc.text),
    cTogglesScanlines: /e\.code\s*===\s*'KeyC'[\s\S]{0,120}OPT\.crt/.test(doc.text),
    mouseOrSpaceFires: !!(updPlayer && /mouse\.down/.test(updPlayer.source) && /keys\['Space'\]/.test(updPlayer.source)),
    touchRightStickAimsFires: !!(updPlayer && /stick\.right/.test(updPlayer.source) && /Math\.abs\(stick\.right\.dx\)[\s\S]{0,120}>0\.35/.test(updPlayer.source)),
    touchLeftDoubleTapDash: /lastTapL[\s\S]{0,160}tryDash\s*\(/.test(doc.text),
    touchUpperTwoFingerCamera: /function\s+camTouchZone/.test(doc.text) && /function\s+startCamGesture/.test(doc.text) && /camT\.yaw\s*=/.test(doc.text) && /camT\.tilt\s*=/.test(doc.text) && /camT\.zoom\s*=/.test(doc.text)
  };
  for (const [k, v] of Object.entries(codeMap)) req(v, '文案所依赖的实现未找到：' + k);
  // 触屏主文案混入 ESC：规格表本身写了「或 ESC」，按建议级提示，不判阻断
  const advisories = [];
  const touchLine = infos['2-touch'] && (infos['2-touch'].lines || []).find(x => /ESC/.test(x));
  if (touchLine) {
    advisories.push({
      id: 'touch-copy-esc',
      severity: '建议',
      summary: '触屏主文案仍写「顶部暂停键或 ESC 暂停与设置」，ESC 是键盘键名；纯触屏玩家用不到，建议主文案只留顶部暂停键。',
      evidence: [doc.ev(firstLineOfMatch(doc, /顶部暂停键或 ESC 暂停与设置/) || 1, 'touch_copy')],
      suggestion: '触屏 step2 第 2 行改为「顶部暂停键打开暂停与设置」（若保留混合设备说明，可放到切换后的键鼠文案）。'
    });
  }
  const facts = {
    newFlow: true, legacyCallLines, infos, checks, codeMap,
    titleLines: { kb: titleKb ? titleKb.line : null, touch: titleTouch ? titleTouch.line : null }
  };
  const coachLine = firstLineOfMatch(doc, /function\s+tutCoachInfo\s*\(/);
  const evidence = uniqEvidence([
    doc.ev(doc.lineOf(startFn.start), 'new_flow_entry'),
    doc.ev(doc.lineOf(beginV2.start), 'begin_v2'),
    evAtLine(doc, coachLine, 'coach_copy'),
    evAtLine(doc, firstLineOfMatch(doc, /'WASD 移动.*左键开火/), 'title_kb'),
    evAtLine(doc, firstLineOfMatch(doc, /'手机：左半屏移动/), 'title_touch'),
    evAtLine(doc, firstLineOfMatch(doc, /\(e\.code==='ShiftLeft'\|\|e\.code==='ShiftRight'\)[^\n]{0,80}tryDash\s*\(/), 'impl_shift_dash'),
    evAtLine(doc, firstLineOfMatch(doc, /e\.code\s*===\s*'KeyV'/), 'impl_v_view'),
    evAtLine(doc, firstLineOfMatch(doc, /e\.code\s*===\s*'KeyP'/), 'impl_pause'),
    evAtLine(doc, firstLineOfMatch(doc, /const firing =/), 'impl_fire'),
    evAtLine(doc, firstLineOfMatch(doc, /nowT - lastTapL < 320/), 'impl_touch_dash'),
    evAtLine(doc, firstLineOfMatch(doc, /function\s+camTouchZone/), 'impl_touch_camera')
  ]);
  if (issues.length) {
    return result('FAIL', '应修', '键鼠/触屏引导文案与实现或规格不一致：' + [...new Set(issues)].join('；'), {
      implemented: true, facts, evidence, advisories,
      suggestion: '按 TUT-02 表分别输出键鼠/触屏主文案：触屏仅写左半屏拖动/双击、右半屏瞄准开火、上方双指视角、顶部暂停键；键鼠写 WASD/鼠标左键、SHIFT/右键、V、P/ESC、C。'
    });
  }
  return result('PASS', '—', '新玩家走非阻塞 v2 引导：step0/step2 键鼠与触屏主文案完整、互不串词；标题操作行及 Shift/右键冲刺、V 视角、P/ESC 暂停、左键开火、触屏摇杆/双击/双指实现均对得上', {
    implemented: true, facts, evidence, advisories
  });
}

/* =========================================================================
 * 规则 5b：重看新手引导入口
 * ========================================================================= */
function ruleReplayEntry(doc) {
  const beginV2 = doc.findFunction('beginTutorialV2');
  const pauseFn = doc.findFunction('pauseLayout');
  const clickFn = doc.findFunction('clickPause');
  const replayFn = doc.findFunction('startTutorialReplay');
  const labelHit = pauseFn && /id\s*:\s*'replay'[\s\S]{0,100}label\s*:\s*'重看新手引导'/.test(pauseFn.source);
  const gate = pauseFn && /OPT\.tutorial\s*\.done|OPT\.tutorial\.done/.test(pauseFn.source) && /settingsFromMenu/.test(pauseFn.source);
  const clickWired = clickFn && /a\.id\s*===\s*'replay'/.test(clickFn.source) && /startTutorialReplay\s*\(\s*\)/.test(clickFn.source);
  const replayWired = replayFn && /beginTutorialV2\s*\(\s*true\s*\)/.test(replayFn.source) && /replayCount/.test(replayFn.source);
  const facts = { newFlow: !!beginV2, labelHit: !!labelHit, gate: !!gate, clickWired: !!clickWired, replayWired: !!replayWired };
  const evidence = uniqEvidence([
    pauseFn ? doc.ev(doc.lineOf(pauseFn.start), 'pause_layout') : null,
    evAtLine(doc, firstLineOfMatch(doc, /label\s*:\s*'重看新手引导'/), 'replay_label'),
    evAtLine(doc, firstLineOfMatch(doc, /a\.id\s*===\s*'replay'/), 'replay_click'),
    replayFn ? doc.ev(doc.lineOf(replayFn.start), 'start_replay') : null,
    evAtLine(doc, firstLineOfMatch(doc, /function\s+startTutorialReplay\s*\(/), 'start_replay_fn')
  ]);
  if (!beginV2) {
    return result('GAP', '应修', 'v43 基线无 v2 引导，亦无「重看新手引导」入口——属基线缺口', {
      implemented: false, evidence, facts,
      suggestion: '在标题→设置（settingsFromMenu=true）的底部按钮区增加「重看新手引导」；仅在 OPT.tutorial.done=true 时显示，点击进入临时沙盒重放且不破坏挂起存档。'
    });
  }
  if (!labelHit || !gate || !clickWired || !replayWired) {
    return result('GAP', '应修', '已启用 v2 引导，但重看入口未完整落地：' + [!labelHit && '缺按钮/标签', !gate && '未按 done 门控', !clickWired && '点击未接线', !replayWired && '未以 replay=true 启动'].filter(Boolean).join('、'), {
      implemented: false, evidence, facts,
      suggestion: '入口放标题→设置底部，与「返回」并列；文案「重看新手引导」；点击调用 startTutorialReplay()→beginTutorialV2(true)。'
    });
  }
  return result('PASS', '—', '标题→设置底部有「重看新手引导」入口：仅在 OPT.tutorial.done 后显示，点击调用 startTutorialReplay()→beginTutorialV2(true) 并累计 replayCount；对局中暂停面板不重复放入口（与规格 settingsFromMenu 口径一致）', {
    implemented: true, evidence, facts,
    notes: ['入口位于「标题→设置」，不是战斗内 PAUSED 面板；这是规格 §3.1 的明确选择。']
  });
}

/* =========================================================================
 * 规则 6：难度差异说明
 * ========================================================================= */
function ruleDifficultyCopy(doc) {
  const diff = (() => { try { return evalCore(doc, 'DIFF.map(d => ({n:d.n, cnt:d.cnt, spd:d.spd, rate:d.rate, hp:d.hp, affixStart:d.affixStart, phase2:d.phase2}))'); } catch (_) { return []; } })();
  const active = doc.inventory.uiStrings.filter(s => !s.legacy);
  const diffRelated = active.filter(s => /简单|普通|困难/.test(s.value) || /^(?:bossRuleLine|.*diff.*|.*difficulty.*)$/i.test(s.scope || '') || /^(?:DIFF|.*DIFF.*)$/.test(s.binding || ''));
  const joined = diffRelated.map(s => s.value).join('\n');
  const hasAllNames = /简单/.test(joined) && /普通/.test(joined) && /困难/.test(joined);
  const hasNonBossDiff = /(?:敌人)?数量|移速|开火(?:间隔|更密|更稀|更快|更慢)|词缀|弹速|子弹速度|敌人.*(?:更多|更少)/.test(joined);
  const misleadingTiming = active.filter(s => /(简单|普通|困难)/.test(s.value) && /(仅下局|下局生效|下局起生效|重启(?:后)?生效|本局锁定|锁定整局)/.test(s.value));
  const evidence = uniqEvidence([
    evAtLine(doc, firstLineOfMatch(doc, /\{\s*id\s*:\s*'diff'[\s\S]{0,40}label\s*:\s*'难度'/), 'settings_row'),
    evAtLine(doc, firstLineOfMatch(doc, /cn\s*\(\s*r\.id\s*===\s*'perf'.*DIFF\[OPT\.diff\]\.n/), 'settings_value_display'),
    evAtLine(doc, firstLineOfMatch(doc, /else if\(id==='diff'\)\{\s*OPT\.diff\s*=\s*\(OPT\.diff\+1\)%3/), 'diff_switch_impl'),
    evAtLine(doc, firstLineOfMatch(doc, /function\s+bossRuleLine\s*\(/), 'only_boss_threshold_hint')
  ]);
  const suggestion = diff.length === 3 && diff.every(d => typeof d.phase2 === 'number')
    ? `难度差异（切换后当前局立即生效）：简单—敌人数量 ×${diff[0].cnt.toFixed(2)}、移速 ×${diff[0].spd.toFixed(2)}、开火间隔 ×${diff[0].rate.toFixed(2)}，更少更慢更稀疏；普通—标准（×1.00）；困难—敌人数量 ×${diff[2].cnt.toFixed(2)}、移速 ×${diff[2].spd.toFixed(2)}、开火间隔 ×${diff[2].rate.toFixed(2)}，更多更快更密集。BOSS 残血阈值：40% / 50% / 60%。`
    : '在设置「难度」旁增加三档真实差异说明：简单＝敌人更少、更慢、开火更稀；普通＝标准；困难＝敌人更多、更快、开火更密；数值从 DIFF 生成，不手写漂移。';
  if (misleadingTiming.length) {
    return result('FAIL', '应修', '难度文案声称「仅下局/锁定整局生效」，但 optSet(diff) 当前直接修改 OPT.diff，17 处战斗读取立即生效（CURVE-10 未做）', {
      implemented: true, evidence: uniqEvidence([...evidence, ...misleadingTiming.map(s => doc.ev(s.line, 'misleading_timing'))]), facts: { diff, misleadingTiming: misleadingTiming.map(s => s.value) },
      suggestion: '在 CURVE-10/本局冻结难度落地前，文案应如实写「切换后当前局立即生效」；或先实现本局冻结再写锁定。'
    });
  }
  if (hasAllNames && hasNonBossDiff) {
    return result('WARN', '建议', '检测到难度差异文案；请人工复核数字与实现一致（工具已确认它覆盖三档和非 BOSS 差异）', {
      implemented: true, evidence: uniqEvidence([...evidence, ...diffRelated.filter(s => /(简单|普通|困难)/.test(s.value) && hasNonBossDiff).slice(0, 4).map(s => doc.ev(s.line, 'difficulty_summary'))]),
      facts: { diff, detected: diffRelated.map(s => s.value) }, suggestion
    });
  }
  return result('GAP', '建议', '设置/标题只有「难度：简单/普通/困难」名称，未说明三档实际差异；仅教程 BOSS 行解释了二阶段阈值。属 P1-03 难度沟通基线缺口（不阻 P0）', {
    implemented: false, evidence, facts: { diff, bossOnlyHint: joined.slice(0, 400) }, suggestion,
    notes: ['P1-03 另含车库标准/重装/机动预设与困难推荐说明，本轮 P0 不要求；本项按 baseline gap 留痕，不误报回归。']
  });
}

/* =========================================================================
 * 规则 7：占位符 / 原始枚举泄漏 / 错字 / 截断风险
 * ========================================================================= */
const TYPO_MAP = [
  ['己经', '已经'], ['以经', '已经'], ['按健', '按键'], ['必竟', '毕竟'], ['即然', '既然'],
  ['既使', '即使'], ['帐号', '账号'], ['入场卷', '入场券']
];
function ruleCopyHygiene(doc) {
  const active = doc.inventory.uiStrings.filter(s => !s.legacy);
  const placeholders = [], rawTokens = [], typos = [];
  for (const s of active) {
    const b = badTokens(s.value);
    if (b.length || (s.type === 'string' && /\$\{/.test(s.value))) placeholders.push({ s, bad: b.length ? b : ['未解析的 ${…}'] });
    const toks = s.value.match(/[A-Za-z]{2,}/g) || [];
    const sus = [...new Set(toks.filter(t => !/^[A-Z0-9]+$/.test(t) && !ALLOWED_ASCII.has(t)))];
    if (sus.length) rawTokens.push({ s, tokens: sus });
    for (const [bad, good] of TYPO_MAP) if (s.value.includes(bad)) typos.push({ s, bad, good });
  }
  // 动态文案样张：直接执行从候选抽出的纯函数，检查真实输出是否含 undefined/NaN 等
  const dynSamples = [];
  const dynBad = [];
  function addDyn(label, value) {
    const flat = typeof value === 'string' ? [value] : (Array.isArray(value) ? value.flat(Infinity).filter(x => typeof x === 'string') : []);
    for (const str of flat) {
      dynSamples.push({ label, text: str });
      const b = badTokens(str);
      if (b.length) dynBad.push({ label, text: str, bad: b });
    }
  }
  try {
    const lines = evalCore(doc, '(()=>{const o=[];for(let d=0;d<3;d++){OPT.diff=d;o.push(bossRuleLine());}return o;})()');
    lines.forEach(x => addDyn('bossRuleLine', x));
  } catch (_) {}
  try {
    const tags = evalCore(doc, '(()=>{const o=[];for(const rp of [1,3]) for(let sh=0;sh<=rp;sh++){S.runPicks=rp;S.runPickShown=sh;o.push(bossPickTag());}return o;})()');
    tags.forEach(x => addDyn('bossPickTag', x));
  } catch (_) {}
  try {
    const cl = evalTutCardsLines(doc); cl.forEach(x => addDyn('tutCardsLines', x));
  } catch (_) {}
  for (const kind of ['kb', 'touch']) for (const step of [0, 2]) {
    try {
      const info = evalTutCoachInfo(doc, step, kind, 1);
      if (info) { addDyn('tutCoachInfo:' + step + ':' + kind, info.title || ''); addDyn('tutCoachInfo:' + step + ':' + kind, info.ok || ''); (info.lines || []).forEach(x => addDyn('tutCoachInfo:' + step + ':' + kind, x)); }
    } catch (_) {}
  }
  let hintDefs = null;
  try {
    const hb = doc.findBinding('HINT_DEFS');
    if (hb) { hintDefs = JSON.parse(vm.runInNewContext('JSON.stringify(' + hb.initSource + ')', Object.create(null), { timeout: 300 })); for (const h of hintDefs) { addDyn('HINT_DEFS.title', h.title || ''); addDyn('HINT_DEFS.text', h.text || ''); } }
  } catch (_) {}
  // 截断风险启发式（不是像素级渲染验证）：按当前 cnFit 字号上限，估算在 844×390@1x 与 1280×720 的预算
  const truncation = [];
  function checkFit(bucket, label, text, fs, maxW) {
    const est = estimateTextWidth(text, fs);
    const fitted = Math.min(fs, fs * maxW / Math.max(1, est));
    truncation.push({ bucket, label, text, fs, maxW, estimatedWidth: Math.round(est), fittedFontEstimate: Math.round(fitted * 10) / 10, risk: fitted < 9 ? 'truncate' : (fitted < 10.5 ? 'tight' : 'ok') });
  }
  for (const kind of ['kb', 'touch']) for (const step of [0, 2]) {
    let info = null; try { info = evalTutCoachInfo(doc, step, kind, 1); } catch (_) {}
    if (info && info.lines) for (const line of info.lines) {
      checkFit('tutCoach.compact', `step${step}.${kind}`, line, 12, 784);
      checkFit('tutCoach.regular', `step${step}.${kind}`, line, 14, 688);
    }
  }
  let cardLines = null; try { cardLines = evalTutCardsLines(doc); } catch (_) {}
  if (cardLines) for (const line of cardLines) {
    checkFit('tutCards.compact', 'cards', line, 11, 804);
    checkFit('tutCards.regular', 'cards', line, 14, 1224);
  }
  if (hintDefs) for (const h of hintDefs) {
    checkFit('hint.compact', h.id, `${h.title} · ${h.text}`, 12, 732);
    checkFit('hint.regular', h.id, `${h.title} · ${h.text}`, 14, 732);
  }
  const forced = truncation.filter(x => x.risk === 'truncate');
  const tight = truncation.filter(x => x.risk === 'tight');
  const facts = {
    activeStringCount: active.length,
    placeholders: placeholders.map(x => ({ line: x.s.line, value: x.s.value, bad: x.bad })),
    rawTokens: rawTokens.map(x => ({ line: x.s.line, value: x.s.value, tokens: x.tokens })),
    typos: typos.map(x => ({ line: x.s.line, value: x.s.value, bad: x.bad, good: x.good })),
    dynamicSamples: dynSamples, dynamicBad: dynBad,
    truncation, truncationMethod: '静态字宽估算（CJK≈1em，ASCII≈0.56–0.62em）；仅作截断预警，不等于像素级截图验收。'
  };
  const evBad = uniqEvidence([
    ...placeholders.slice(0, 8).map(x => doc.ev(x.s.line, 'placeholder_token')),
    ...rawTokens.slice(0, 8).map(x => doc.ev(x.s.line, 'raw_internal_token')),
    ...typos.slice(0, 8).map(x => doc.ev(x.s.line, 'typo'))
  ]);
  if (placeholders.length) {
    return result('FAIL', '应修', '玩家可见字符串含占位符/未解析文本：' + placeholders.slice(0, 4).map(x => `L${x.s.line}「${x.bad.join(',')}」`).join('；'), {
      implemented: true, facts, evidence: evBad,
      suggestion: '删除或填充占位符；模板表达式须在渲染前得到实际值，避免 undefined/NaN/null。'
    });
  }
  if (rawTokens.length) {
    return result('FAIL', '应修', '玩家可见文案出现疑似原始内部标识/中英键名泄漏：' + rawTokens.slice(0, 4).map(x => `L${x.s.line} {${x.tokens.join(',')}}`).join('；'), {
      implemented: true, facts, evidence: evBad,
      suggestion: '把原始枚举/内部字段换成玩家语言（例如 sniper→狙击车、heavy→重装车、undefined/NaN 改为实际数值或省略该句）。'
    });
  }
  if (dynBad.length) {
    return result('FAIL', '应修', '动态生成的文案样张出现异常值：' + dynBad.slice(0, 4).map(x => `${x.label}=「${x.bad.join(',')}」`).join('；'), {
      implemented: true, facts,
      evidence: uniqEvidence([
        doc.ev(firstLineOfMatch(doc, /function\s+bossRuleLine\s*\(/) || 1, 'dynamic_boss_copy'),
        doc.ev(firstLineOfMatch(doc, /function\s+tutCardsLines\s*\(/) || 1, 'dynamic_cards_copy'),
        doc.ev(firstLineOfMatch(doc, /function\s+tutCoachInfo\s*\(/) || 1, 'dynamic_coach_copy')
      ]),
      suggestion: '为动态片段提供默认值/回退文本，并确保 data/state 字段在渲染前已初始化。'
    });
  }
  const adv = [];
  if (typos.length) adv.push({ id: 'typo', severity: '建议', summary: '疑似错别字：' + typos.map(t => `${t.bad}→${t.good}`).join('、'), evidence: typos.map(t => doc.ev(t.s.line, 'typo')), suggestion: '按「→」右侧替换。' });
  if (tight.length || forced.length) adv.push({ id: 'truncation-budget', severity: '建议', summary: `长文案宽度预算偏紧（${tight.length} 处估计会缩到 10.5px 以下；${forced.length} 处可能低于 9px 下限）：` + [...forced, ...tight].slice(0, 4).map(x => `${x.bucket}「${x.label}」`).join('、'), evidence: [], suggestion: '在 844×390@1x 与 1280×720 截图确认实际断行/字号；优先缩短触屏/键鼠主行或拆行。' });
  if (forced.length) {
    return result('FAIL', '应修', `长文案预计被截断（${forced.length} 处可能低于 cnFit 的 9px 下限）`, {
      implemented: true, facts, evidence: [], suggestion: '缩短主文案或增加行宽/行数；触屏与键鼠各自不要堆叠另一套操作。'
    });
  }
  return result(tight.length ? 'WARN' : 'PASS', tight.length ? '建议' : '—',
    tight.length ? '未发现占位符/原始枚举泄漏/错字；但新增长文案有宽度预算偏紧预警，需截图复核' : '生效玩家文案未发现 undefined/NaN/null、未解析模板、原始内部枚举或中英键名泄漏；未命中常见错别字；新增长文案宽度预算估计通过（非像素级验收）', {
      implemented: true, facts, evidence: evBad, advisories: adv,
      notes: ['UPGRADE / LOADOUT / WAVE / SCORE / TINANC 等全大写标签是既有视觉语言，不作为中英混用错误；仅把夹在中文里的原始小写标识当风险。'.replace('TINANC', 'TINCAN')]
    });
}

/* =========================================================================
 * 规则 8：HINT_DEFS 一次性提示的措辞与实现
 * ========================================================================= */
function ruleHintCopy(doc) {
  const hb = doc.findBinding('HINT_DEFS');
  const hitFn = doc.findFunction('hitEnemy');
  const telFn = doc.findFunction('drawEnemyTelegraphs');
  const enemyFn = doc.findFunction('updateEnemies');
  if (!hb) {
    return result('GAP', '应修', '尚无 HINT_DEFS 一次性提示（sniper/heavy）——属 P0-03A 基线缺口', {
      implemented: false,
      evidence: uniqEvidence([
        evAtLine(doc, firstLineOfMatch(doc, /function\s+update\s*\(/), 'update'),
        evAtLine(doc, firstLineOfMatch(doc, /tryHintForEnemy/), 'hook_if_any')
      ]),
      suggestion: '按 P0-03A 注册 enemy_sniper「狙击车开火前会显示蓄力瞄准线；看到后横移或冲刺躲避。」与 enemy_heavy「重装车正面减伤 65%；绕到侧面或后方攻击更有效。」，并在实际生成时触发。'
    });
  }
  let defs = null, err = null;
  try { defs = JSON.parse(vm.runInNewContext('JSON.stringify(' + hb.initSource + ')', Object.create(null), { timeout: 300 })); } catch (e) { err = e.message; }
  if (!Array.isArray(defs)) {
    return result('FAIL', '应修', 'HINT_DEFS 不可解析：' + (err || '不是数组'), { implemented: true, evidence: [doc.ev(hb.line, 'hint_defs')], suggestion: '把 HINT_DEFS 改为纯对象数组字面量。' });
  }
  const issues = [];
  const sniper = defs.find(d => d && d.type === 'sniper'), heavy = defs.find(d => d && d.type === 'heavy');
  if (!sniper) issues.push('缺 sniper 提示'); else if (sniper.id !== 'enemy_sniper' || !/(狙击|瞄准线|蓄力)/.test(`${sniper.title}${sniper.text}`)) issues.push('sniper 提示 id/文案不符');
  if (!heavy) issues.push('缺 heavy 提示'); else if (heavy.id !== 'enemy_heavy') issues.push('heavy 提示 id 应为 enemy_heavy');
  let heavyPct = null, heavyM = null;
  if (hitFn) {
    heavyM = /if\s*\(\s*e\.type\s*===\s*'heavy'\s*\)\s*\{[\s\S]{0,360}?dmg\s*\*=\s*([0-9.]+)/.exec(hitFn.source);
    if (heavyM) heavyPct = Math.round((1 - Number(heavyM[1])) * 100);
  }
  if (heavy) {
    const m = /正面减伤\s*(\d+)%/.exec(heavy.text || '');
    if (!m) issues.push('heavy 提示未写正面减伤百分比');
    else if (heavyPct != null && Number(m[1]) !== heavyPct) issues.push(`heavy 提示写 ${m[1]}%，但 hitEnemy 正面伤害系数 ${heavyM[1]} 对应 ${heavyPct}% 减伤`);
  }
  const sniperWired = !!(enemyFn && /e\.type\s*===\s*'sniper'\s*\|\|\s*e\.type\s*===\s*'boss'/.test(enemyFn.source) && /e\.charge\s*=\s*chg/.test(enemyFn.source) && telFn && /e\.type\s*===\s*'sniper'/.test(telFn.source) && (/e\.charge\s*>\s*0/.test(telFn.source) || /e\.charge\s*<=\s*0/.test(telFn.source)));
  if (!sniperWired) issues.push('未找到 sniper 蓄力瞄准线的实现闭环（e.charge>0 时 drawEnemyTelegraphs 绘制）');
  const hookSites = [];
  for (let i = 1; i < doc.codeTokens.length - 1; i++) {
    const t = doc.codeTokens[i];
    if (t.type === 'ident' && t.value === 'tryHintForEnemy' && doc.codeTokens[i + 1].value === '(' && doc.codeTokens[i - 1].value !== 'function') hookSites.push(doc.lineOf(t.start));
  }
  const hookOk = hookSites.length > 0;
  if (!hookOk) issues.push('未找到 tryHintForEnemy() 触发点');
  const facts = { defs, heavyFactor: heavyM ? Number(heavyM[1]) : null, heavyReductionPct: heavyPct, sniperWired, hookOk, hookSites };
  const evidence = uniqEvidence([
    doc.ev(hb.line, 'hint_defs'),
    evAtLine(doc, firstLineOfMatch(doc, /dmg\s*\*=\s*0\.35/), 'heavy_front_reduction'),
    evAtLine(doc, firstLineOfMatch(doc, /e\.charge\s*=\s*chg/), 'sniper_charge'),
    telFn ? doc.ev(doc.lineOf(telFn.start), 'telegraph_draw') : null,
    evAtLine(doc, hookSites[0] || null, 'hint_trigger')
  ]);
  if (issues.length) {
    return result('FAIL', '应修', 'HINT_DEFS 文案与实现不一致：' + issues.join('；'), {
      implemented: true, facts, evidence,
      suggestion: heavyPct != null ? `把重装提示写成「重装车正面减伤 ${heavyPct}%；绕到侧面或后方攻击更有效。」并保持只在真实生成时触发。` : '按实际机制重写提示。'
    });
  }
  return result('PASS', '—', `HINT_DEFS 仅含 sniper/heavy 两条：狙击「蓄力瞄准线」对应 e.charge 与 drawEnemyTelegraphs；重装「正面减伤 ${heavyPct}%」对应 hitEnemy 的 dmg*=0.35，文案与实现一致`, {
    implemented: true, facts, evidence
  });
}

const RULES = [
  { id: 'old-lingo', title: '旧词/错误表述清零（五选一、半血、还剩 N 项）', priority: 'P0', fn: ruleOldLingo },
  { id: 'boss-threshold', title: 'BOSS 二阶段阈值 40/50/60% 同源', priority: 'P0', fn: ruleBossThreshold },
  { id: 'boss-picks', title: 'BOSS 三连选 / 进度 1/3→2/3→3/3', priority: 'P0', fn: ruleBossPicks },
  { id: 'reroll-truthful', title: '换一批免费不限次（代码↔文案）', priority: 'P0', fn: ruleReroll },
  { id: 'onboarding-copy', title: '新手/标题操作文案（键鼠↔触屏与实现）', priority: 'P0', fn: ruleOnboardingCopy },
  { id: 'replay-entry', title: '重看新手引导入口与接线', priority: 'P0', fn: ruleReplayEntry },
  { id: 'difficulty-copy', title: '难度三档差异说明', priority: 'P1', fn: ruleDifficultyCopy },
  { id: 'copy-hygiene', title: '占位符 / 原始枚举 / 错字 / 截断风险', priority: 'P0', fn: ruleCopyHygiene },
  { id: 'hint-copy', title: 'HINT_DEFS 狙击/重装提示与机制一致', priority: 'P0', fn: ruleHintCopy }
];

function safeRule(def, doc, isBaseline) {
  try {
    const r = def.fn(doc);
    if (!r || !['PASS', 'WARN', 'GAP', 'FAIL'].includes(r.outcome)) throw new Error('规则返回了未知 outcome');
    return r;
  } catch (e) {
    return result(isBaseline ? 'WARN' : 'FAIL', isBaseline ? '建议' : '应修', `审计规则执行异常（${def.id}）：${e.message}`, {
      evidence: [evScan(doc, `${def.id} 执行异常：${trimSnippet(e.stack || e.message, 500)}`)],
      facts: { error: e.stack || String(e) }
    });
  }
}

function evaluateBaseline(doc) {
  const rules = RULES.map(def => {
    const r = safeRule(def, doc, true);
    r.id = def.id; r.title = def.title; r.priority = def.priority;
    return r;
  });
  const status = rules.some(r => r.outcome === 'FAIL') ? 'FAIL' : (rules.some(r => r.outcome !== 'PASS') ? 'WARN' : 'PASS');
  return {
    path: doc.rel, sha256: doc.sha256, bytes: doc.bytes, lines: doc.lineCount, status,
    rules: rules.map(r => ({ id: r.id, title: r.title, priority: r.priority, outcome: r.outcome, severity: r.severity, summary: r.summary }))
  };
}

function mdEsc(s) {
  return String(s == null ? '' : s).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

function finalizeCandidate(doc, baselineMap, prior, priorPath) {
  const rules = [];
  for (const def of RULES) {
    const r = safeRule(def, doc, false);
    r.id = def.id; r.title = def.title; r.priority = def.priority;
    r.evidence = uniqEvidence(r.evidence || []);
    r.advisories = r.advisories || [];
    r.notes = r.notes || [];
    r.facts = r.facts || {};
    r.baselineOutcome = baselineMap && baselineMap.get(def.id) ? baselineMap.get(def.id).outcome : null;
    if (r.outcome === 'GAP') {
      if (r.baselineOutcome === 'PASS') {
        r.outcome = 'FAIL'; r.disposition = 'regression_vs_v43';
        r.severity = r.severity === '建议' || r.severity === '—' ? '应修' : r.severity;
        r.summary = '相对 v43 基线退化：' + r.summary;
      } else {
        r.disposition = 'baseline_gap';
      }
    } else if (r.outcome === 'FAIL') {
      r.disposition = (r.baselineOutcome === 'PASS') ? 'regression_vs_v43' : 'active_issue';
      if (r.baselineOutcome === 'PASS' && !/^相对 v43/.test(r.summary)) r.summary = '相对 v43 基线退化：' + r.summary;
    } else if (r.outcome === 'WARN') {
      r.disposition = 'suggestion';
    } else {
      r.disposition = 'verified';
    }
    if (prior && Array.isArray(prior.rules)) {
      const p = prior.rules.find(x => x.id === r.id);
      if (p) {
        const sha12 = String(prior.sha256 || '').slice(0, 12);
        if (p.outcome === 'PASS' && r.outcome !== 'PASS') {
          r.outcome = 'FAIL'; r.disposition = 'regression_from_prior';
          r.severity = (r.severity === '建议' || r.severity === '—') ? '应修' : r.severity;
          r.summary = `较上一份快照（${sha12}…）由 PASS 退化为 ${r.outcome}：` + r.summary;
        } else if (p.outcome === 'WARN' && r.outcome === 'FAIL' && r.disposition !== 'regression_vs_v43') {
          r.disposition = 'regression_from_prior';
          r.summary = `较上一份快照（${sha12}…）由 WARN 退化为 FAIL：` + r.summary;
        } else if (p.outcome === 'GAP' && r.outcome === 'FAIL' && r.disposition !== 'regression_vs_v43') {
          r.disposition = 'regression_from_prior';
          r.summary = `较上一份快照（${sha12}…）启动实现后出现主动缺陷：` + r.summary;
        }
      }
    }
    rules.push(r);
  }
  const findings = [];
  let seq = 0;
  for (const r of rules) {
    if (r.outcome !== 'PASS') {
      findings.push({
        id: `TXT-${String(++seq).padStart(2, '0')}`, ruleId: r.id, ruleTitle: r.title,
        severity: r.severity || '应修', disposition: r.disposition, outcome: r.outcome,
        summary: r.summary, suggestion: r.suggestion || '', evidence: r.evidence || []
      });
    }
    for (const a of r.advisories || []) {
      findings.push({
        id: `TXT-${String(++seq).padStart(2, '0')}`, ruleId: r.id, ruleTitle: r.title,
        severity: a.severity || '建议', disposition: a.disposition || 'suggestion', outcome: 'WARN',
        summary: a.summary, suggestion: a.suggestion || '', evidence: uniqEvidence(a.evidence || [])
      });
    }
  }
  const hasFail = rules.some(r => r.outcome === 'FAIL');
  const hasGap = rules.some(r => r.outcome === 'GAP');
  const hasWarn = rules.some(r => r.outcome === 'WARN') || findings.some(f => f.outcome === 'WARN');
  const status = hasFail ? 'FAIL' : ((hasGap || hasWarn) ? 'WARN' : 'PASS');
  const counts = {
    rulesTotal: rules.length,
    pass: rules.filter(r => r.outcome === 'PASS').length,
    gap: rules.filter(r => r.outcome === 'GAP').length,
    warn: rules.filter(r => r.outcome === 'WARN').length,
    fail: rules.filter(r => r.outcome === 'FAIL').length,
    blockers: findings.filter(f => f.severity === '阻断' && f.disposition !== 'baseline_gap').length,
    required: findings.filter(f => f.severity === '应修' && f.disposition !== 'baseline_gap').length,
    baselineGaps: findings.filter(f => f.disposition === 'baseline_gap').length,
    suggestions: findings.filter(f => f.disposition === 'suggestion' || (f.outcome === 'WARN' && f.disposition !== 'baseline_gap')).length
  };
  return {
    path: doc.rel, bytes: doc.bytes, sha256: doc.sha256, lines: doc.lineCount,
    mtime: new Date(doc.mtimeMs).toISOString(), status, counts,
    prior: prior ? { path: priorPath ? relPath(doc.root, priorPath) : null, sha256: prior.sha256 || null, status: prior.status || null, lines: prior.lines || null } : null,
    rules, findings,
    inventory: doc.inventory
  };
}

function renderEvidenceLines(evidence) {
  if (!evidence || !evidence.length) return ['- （无行号证据；见规则说明）'];
  return evidence.map(e => {
    const loc = e.line ? `${e.file}:${e.line}${e.endLine && e.endLine > e.line ? '-' + e.endLine : ''}` : `${e.file}（全文件）`;
    return `- \`${loc}\`${e.role ? ` [${e.role}]` : ''} — ${e.context || ''}`;
  });
}

function renderCandidateMarkdown(c, meta) {
  const out = [];
  out.push(`# ${c.path} — v43.1 文案/规则一致性审计`);
  out.push('');
  out.push(`> 生成时间：${meta.generatedAt} ｜ 工具：\`tools/v431-text-audit.mjs\` v${TOOL_VERSION} ｜ 结果：**${c.status}**`);
  out.push('');
  out.push('## 快照');
  out.push('');
  out.push(`- 文件：\`${c.path}\``);
  out.push(`- 字节：${c.bytes} ｜ 行数：${c.lines} ｜ mtime：${c.mtime}`);
  out.push(`- SHA-256：\`${c.sha256}\``);
  out.push(`- 读取后文件是否稳定：${c.sourceStableDuringRun ? '是（运行期间哈希未变）' : '否（运行期间文件又被写入；本报告仍绑定上方 SHA-256 的读取快照）'}`);
  out.push(`- 对比基线：\`${meta.baseline.path}\` SHA-256 \`${meta.baseline.sha256}\``);
  if (c.prior) out.push(`- 上一份同名报告：\`${c.prior.path || '—'}\`，SHA-256 \`${c.prior.sha256}\`，结果 ${c.prior.status}`);
  out.push(`- 规则计数：PASS ${c.counts.pass} / GAP ${c.counts.gap} / WARN ${c.counts.warn} / FAIL ${c.counts.fail}；主动阻断 ${c.counts.blockers}、主动应修 ${c.counts.required}、基线缺口 ${c.counts.baselineGaps}、建议 ${c.counts.suggestions}`);
  out.push('');
  out.push('> 口径：`baseline_gap`＝v43 基线同样没有/同样不满足，属尚未实现的计划项，不计回归；`regression_vs_v43`＝v43 已满足而本快照退化；`regression_from_prior`＝较上一份同名快照退化。总判定：任一规则 FAIL → FAIL；否则有 GAP/WARN/建议 → WARN；全部通过才 PASS。');
  out.push('');
  out.push('## 规则矩阵');
  out.push('');
  out.push('| 规则 | 优先级 | 结果 | v43 基线 | 严重度 | 处置 | 摘要 |');
  out.push('|---|---|---|---|---|---|---|');
  for (const r of c.rules) {
    out.push(`| ${mdEsc(r.title)} (\`${r.id}\`) | ${r.priority} | **${r.outcome}** | ${r.baselineOutcome || '—'} | ${r.severity || '—'} | ${r.disposition} | ${mdEsc(r.summary)} |`);
  }
  out.push('');
  out.push('## 发现与待办');
  out.push('');
  if (!c.findings.length) out.push('无待办发现。');
  for (const f of c.findings) {
    out.push(`### ${f.id} · ${f.outcome} · ${f.severity} · ${f.ruleTitle}（${f.ruleId}）`);
    out.push('');
    out.push(`- 处置：\`${f.disposition}\``);
    out.push(`- 问题：${f.summary}`);
    if (f.suggestion) out.push(`- 建议替换 / 修复：${f.suggestion}`);
    out.push('- 证据：');
    out.push(...renderEvidenceLines(f.evidence));
    out.push('');
  }
  out.push('## 通过项与核验证据');
  out.push('');
  for (const r of c.rules.filter(x => x.outcome === 'PASS')) {
    out.push(`### ${r.id} · PASS`);
    out.push('');
    out.push(r.summary);
    if (r.evidence && r.evidence.length) { out.push(''); out.push(...renderEvidenceLines(r.evidence)); }
    for (const n of r.notes || []) out.push(`- 注：${n}`);
    out.push('');
  }
  out.push('## 其他规则留痕');
  out.push('');
  for (const r of c.rules.filter(x => x.outcome !== 'PASS')) {
    for (const n of r.notes || []) out.push(`- \`${r.id}\`（${r.outcome}）：${n}`);
    if (r.advisories && r.advisories.length) for (const a of r.advisories) out.push(`- \`${r.id}\` 建议：${a.summary}`);
  }
  out.push('');
  out.push('## 玩家可见文案清单');
  out.push('');
  out.push(`- 玩家可见字符串共 ${c.inventory.counts.all} 条（生效 ${c.inventory.counts.active}、旧兼容路径 ${c.inventory.counts.legacy}、含中文 ${c.inventory.counts.chinese}）；含行号、作用域与分类的全量清单见同目录 JSON 的 \`inventory.uiStrings\`。`);
  out.push('- 注释、console 调试串、异常/内部配置串已与玩家可见 UI 分开归类，不直接算旧词残留。');
  out.push('');
  return out.join('\n');
}

function renderSummaryMarkdown(report) {
  const out = [];
  out.push('# TINCAN v43.1 文案/规则一致性审计 — 汇总');
  out.push('');
  out.push(`> 生成时间：${report.generatedAt} ｜ 工具 v${TOOL_VERSION} ｜ 基线：\`${report.baseline.path}\` SHA-256 \`${report.baseline.sha256}\`（${report.baseline.status}）`);
  out.push('');
  out.push('## 总览');
  out.push('');
  out.push('| 快照 | 字节 | 行数 | SHA-256 | 结果 | 阻断 | 主动应修 | 基线缺口 | 建议 | 上一快照 |');
  out.push('|---|---:|---:|---|---|---:|---:|---:|---:|---|');
  for (const c of report.candidates) {
    out.push(`| \`${c.path}\` | ${c.bytes} | ${c.lines} | \`${c.sha256}\` | **${c.status}** | ${c.counts.blockers} | ${c.counts.required} | ${c.counts.baselineGaps} | ${c.counts.suggestions} | ${c.prior ? '`' + String(c.prior.sha256).slice(0, 12) + '…` ' + c.prior.status : '—'} |`);
  }
  out.push('');
  out.push('判定：任一规则 FAIL → FAIL；否则有 GAP/WARN/建议 → WARN；全部 PASS 才 PASS。`baseline_gap` 是 v43 同样未实现的计划项，不是回归；`regression_vs_v43` / `regression_from_prior` 才表示退化。');
  out.push('');
  out.push('## 各快照关键发现');
  out.push('');
  for (const c of report.candidates) {
    out.push(`### ${c.status} — \`${c.path}\``);
    out.push('');
    out.push(`详细证据：[${path.basename(c.reportBase)}.md](${path.basename(c.reportBase)}.md) ｜ [${path.basename(c.reportBase)}.json](${path.basename(c.reportBase)}.json)`);
    out.push('');
    if (!c.findings.length) out.push('- 无待办发现，全部规则通过。');
    for (const f of c.findings) {
      out.push(`- **${f.id} ${f.severity} / ${f.disposition}** ${f.ruleTitle}：${f.summary}`);
      const e0 = (f.evidence || [])[0];
      if (e0) out.push(`  - 首条证据：\`${e0.file}${e0.line ? ':' + e0.line : '（全文件）'}\` — ${trimSnippet(e0.context, 180)}`);
      if (f.suggestion) out.push(`  - 建议：${trimSnippet(f.suggestion, 240)}`);
    }
    out.push('');
  }
  out.push('## 证据文件');
  out.push('');
  for (const c of report.candidates) out.push(`- \`${c.reportBase}.md\` / \`${c.reportBase}.json\`（完整规则、发现、玩家可见字符串清单）`);
  out.push('- `summary.json` / `summary.md`（本汇总）');
  out.push('');
  return out.join('\n');
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const root = path.resolve(opts.root);
  const baselineAbs = path.resolve(root, opts.baseline);
  if (!fs.existsSync(baselineAbs)) throw new Error('基线文件不存在: ' + baselineAbs);
  const baselineDoc = new Doc(baselineAbs, root, 'baseline');
  const baselineRef = evaluateBaseline(baselineDoc);
  const baselineMap = new Map(baselineRef.rules.map(r => [r.id, r]));
  const outDir = path.resolve(root, opts.out);
  if (opts.write) fs.mkdirSync(outDir, { recursive: true });
  let explicitPrior = null, explicitPriorPath = null;
  if (opts.prior) {
    explicitPriorPath = path.resolve(root, opts.prior);
    if (!fs.existsSync(explicitPriorPath)) throw new Error('prior 报告不存在: ' + explicitPriorPath);
    const old = JSON.parse(fs.readFileSync(explicitPriorPath, 'utf8'));
    if (!old || old.schema !== SCHEMA || !old.candidate || !Array.isArray(old.candidate.rules)) throw new Error('--prior 不是本工具生成的报告: ' + explicitPriorPath);
    explicitPrior = old.candidate;
  }
  const candidates = [];
  const seenNames = new Map();
  for (const f of opts.files) {
    const abs = path.resolve(root, f);
    if (!fs.existsSync(abs)) throw new Error('候选文件不存在: ' + abs);
    const doc = new Doc(abs, root, 'candidate');
    let base = opts.label ? String(opts.label).replace(/[^A-Za-z0-9._-]+/g, '_') : path.basename(abs).replace(/\.html?$/i, '').replace(/[^A-Za-z0-9._-]+/g, '_');
    if (seenNames.has(base)) base = `${base}.${doc.sha256.slice(0, 8)}`;
    seenNames.set(base, true);
    const reportJsonPath = path.join(outDir, base + '.json');
    let prior = null;
    let priorPathUsed = null;
    if (explicitPrior) {
      prior = explicitPrior; priorPathUsed = explicitPriorPath;
    } else if (fs.existsSync(reportJsonPath)) {
      try {
        const old = JSON.parse(fs.readFileSync(reportJsonPath, 'utf8'));
        if (old && old.schema === SCHEMA && old.candidate && Array.isArray(old.candidate.rules) && old.candidate.sha256 !== doc.sha256) { prior = old.candidate; priorPathUsed = reportJsonPath; }
      } catch (_) { prior = null; }
    }
    const candidate = finalizeCandidate(doc, baselineMap, prior, priorPathUsed);
    const afterBuf = fs.readFileSync(abs);
    candidate.sourceStableDuringRun = sha256(afterBuf) === doc.sha256;
    candidate.reportBase = base;
    candidates.push(candidate);
  }
  const report = {
    schema: SCHEMA, tool: { name: 'v431-text-audit', version: TOOL_VERSION },
    generatedAt: nowIso(), root, baseline: baselineRef, candidates
  };
  if (opts.write) {
    fs.writeFileSync(path.join(outDir, 'summary.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
    fs.writeFileSync(path.join(outDir, 'summary.md'), renderSummaryMarkdown(report), 'utf8');
    for (const c of candidates) {
      const candidateJson = { schema: SCHEMA, tool: report.tool, generatedAt: report.generatedAt, baseline: { path: baselineRef.path, sha256: baselineRef.sha256 }, candidate: c };
      fs.writeFileSync(path.join(outDir, c.reportBase + '.json'), JSON.stringify(candidateJson, null, 2) + '\n', 'utf8');
      fs.writeFileSync(path.join(outDir, c.reportBase + '.md'), renderCandidateMarkdown(c, report), 'utf8');
      // 以哈希留档的不可变证据副本
      fs.writeFileSync(path.join(outDir, `${c.reportBase}.${c.sha256.slice(0, 12)}.json`), JSON.stringify(candidateJson, null, 2) + '\n', 'utf8');
      fs.writeFileSync(path.join(outDir, `${c.reportBase}.${c.sha256.slice(0, 12)}.md`), renderCandidateMarkdown(c, report), 'utf8');
    }
  }
  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`TINCAN v43.1 文案/规则审计 v${TOOL_VERSION}`);
    console.log(`BASELINE  ${baselineRef.path}  ${baselineRef.sha256}  ${baselineRef.status}`);
    for (const c of candidates) {
      console.log(`\n[${c.status}] ${c.path}  bytes=${c.bytes} lines=${c.lines}  sha256=${c.sha256}${c.sourceStableDuringRun ? '' : '  (WARN: changed during run)'}`);
      console.log(`  rules: PASS ${c.counts.pass} / GAP ${c.counts.gap} / WARN ${c.counts.warn} / FAIL ${c.counts.fail}; blockers=${c.counts.blockers} required=${c.counts.required} baseline_gaps=${c.counts.baselineGaps} suggestions=${c.counts.suggestions}`);
      if (c.prior) console.log(`  prior: ${c.prior.sha256 ? c.prior.sha256.slice(0, 12) + '…' : '?'} ${c.prior.status || ''}`);
      for (const r of c.rules) console.log(`  ${r.outcome.padEnd(4)} ${r.id.padEnd(18)} [${r.priority}/${r.severity}] ${r.summary}`);
      for (const f of c.findings.filter(x => x.outcome === 'WARN' && x.severity === '建议')) console.log(`  ADV  ${f.ruleId}: ${f.summary}`);
    }
    if (opts.write) console.log(`\n报告已写入: ${relPath(root, outDir)}/{summary.json,summary.md,<name>.json,<name>.md,<name>.<sha12>.json,<name>.<sha12>.md}`);
  }
  if (candidates.some(c => c.status === 'FAIL')) process.exitCode = 2;
}

main();
