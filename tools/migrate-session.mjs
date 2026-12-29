/**
 * 把一个 DSH 会话迁移到指定工作区目录（离线执行，必须完全退出 DSH 后运行）。
 *
 * 为什么必须离线：会话日志第一帧 header 记录了 cwd，持久化层读取时会校验
 * 「header.cwd 推导出的路径 == 日志实际路径」（dsh-session-persistence-jsonl 的
 * validateSourceIdentity），不一致直接判 corrupt。所以 header 与物理目录必须一起改，
 * 而运行中的 host 仍按旧 cwd 追加写入，在线改必然打架。
 *
 * 用法：
 *   node migrate-session.mjs            # 正式执行
 *   node migrate-session.mjs --dry-run  # 只检查并校验，不改任何文件
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import zlib from 'node:zlib';

const SESSION_ID = 'session-c2853a27-c5d5-42b2-b346-314987d41b0c';
const NEW_CWD = 'C:\\DSH Game';
const DRY = process.argv.includes('--dry-run');

const DSH = path.join(os.homedir(), '.dsh');
const SESSIONS = path.join(DSH, 'sessions');
const PROJCACHE = path.join(DSH, 'storages', 'session_projcache', 'sessions', `${SESSION_ID}.json`);
const WS_JSON = path.join(DSH, 'storages', 'workspace.json');

const log = (...a) => console.log(...a);
const fail = (m) => { console.error('\n[失败] ' + m); process.exit(1); };

/* ---------- 工具 ---------- */

/**
 * DSH 的会话目录编码：连续分隔符合并成一个 '-'，非字母数字→'~'+4位小写 hex(UTF-16)，
 * 首尾各一个 '--'。
 * 例：C:\Users\... → --C-Users-...--   （':\' 合并为单个 '-'）
 *     C:\DSH Game → --C-DSH~0020Game--
 */
function encodeDir(p) {
  let s = '';
  let lastSep = false;
  for (const ch of p) {
    if (ch === ':' || ch === '\\' || ch === '/') {
      if (!lastSep) { s += '-'; lastSep = true; }
      continue;
    }
    lastSep = false;
    const c = ch.codePointAt(0);
    if (c >= 0x20 && c < 0x7f && /[A-Za-z0-9-]/.test(ch)) s += ch;
    else s += '~' + c.toString(16).padStart(4, '0');
  }
  return `--${s}--`;
}

/** 反向验证：已有目录名在 sessions 下是否对应某个已知 cwd（用于自检编码函数） */
function selfCheckEncoder() {
  const samples = [
    ['C:\\Users\\27448\\OneDrive\\文档\\deepseek-harness\\default-workspace',
     '--C-Users-27448-OneDrive-~6587~6863-deepseek-harness-default-workspace--'],
    ['C:\\work', '--C-work--'],
    ['C:\\DSH Game', '--C-DSH~0020Game--'],
  ];
  for (const [input, expected] of samples) {
    const got = encodeDir(input);
    if (got !== expected) throw new Error(`编码自检失败：${input} → ${got}，期望 ${expected}`);
  }
}

function findSessionDir() {
  for (const projectDir of fs.readdirSync(SESSIONS)) {
    const dir = path.join(SESSIONS, projectDir, SESSION_ID);
    if (fs.existsSync(dir)) return { projectDir, dir };
  }
  return null;
}

/** 用流式解码器吃一帧，返回消耗的输入字节数（Node 的 zstd 流在帧边界停止） */
function nextFrameLength(buf) {
  return new Promise((resolve, reject) => {
    const s = zlib.createZstdDecompress();
    s.on('data', () => {});
    s.on('end', () => resolve(s.bytesWritten));
    s.on('error', reject);
    s.end(buf);
  });
}

/** 逐帧解码整份日志；尾部损坏时返回已完成的部分 */
async function decodeAllFrames(buf) {
  const parts = [];
  let off = 0;
  let guard = 0;
  while (off < buf.length) {
    if (++guard > 200000) throw new Error('帧数异常');
    const rest = buf.subarray(off);
    let one;
    try {
      one = zlib.zstdDecompressSync(rest);
    } catch (e) {
      return { text: Buffer.concat(parts).toString('utf8'), frames: parts.length, torn: true, error: e.message };
    }
    parts.push(one);
    let len;
    try {
      len = await nextFrameLength(rest);
    } catch {
      // 流解码失败但同步解码成功时，按同步结果长度推定
      len = rest.length;
    }
    if (!len || len <= 0) break;
    off += len;
  }
  return { text: Buffer.concat(parts).toString('utf8'), frames: parts.length, torn: false };
}

/* ---------- 1. 定位 ---------- */

if (!fs.existsSync(SESSIONS)) fail('找不到会话目录：' + SESSIONS);
try { selfCheckEncoder(); } catch (e) { fail(e.message); }
const found = findSessionDir();
if (!found) fail(`找不到会话 ${SESSION_ID} 的目录`);

const logFile = fs.readdirSync(found.dir).find((f) => f.startsWith('session.') && f.endsWith('.zstd'));
if (!logFile) fail('会话目录里没有 .zstd 日志：' + found.dir);
const srcPath = path.join(found.dir, logFile);

const srcBuf = fs.readFileSync(srcPath);
const firstFrame = zlib.zstdDecompressSync(srcBuf);
const firstLen = await nextFrameLength(srcBuf);
const headerLine = firstFrame.toString('utf8').split('\n')[0];
let header;
try { header = JSON.parse(headerLine); } catch (e) { fail('header 不是合法 JSON：' + e.message); }

const OLD_CWD = header.cwd;
log('会话 id    :', SESSION_ID);
log('当前 cwd   :', OLD_CWD);
log('目标 cwd   :', NEW_CWD);
log('日志文件   :', srcPath);
log('文件大小   :', srcBuf.length, '字节 | 首帧', firstLen, '字节');
log('当前目录名 :', found.projectDir);

if (OLD_CWD === NEW_CWD) {
  log('\n该会话 cwd 已是目标目录，无需迁移。');
  process.exit(0);
}
if (header.id !== SESSION_ID) fail('header id 与会话 id 不符');

const targetProjectDir = encodeDir(NEW_CWD);
log('目标目录名 :', targetProjectDir);
const targetDir = path.join(SESSIONS, targetProjectDir, SESSION_ID);
if (fs.existsSync(targetDir)) fail('目标位置已存在同名会话目录，请先人工确认：' + targetDir);

/* ---------- 2. 生成新 header 帧 ---------- */

const newHeader = { ...header, cwd: NEW_CWD };
const newFrame = zlib.zstdCompressSync(Buffer.from(JSON.stringify(newHeader) + '\n', 'utf8'));
const newBuf = Buffer.concat([newFrame, srcBuf.subarray(firstLen)]);

log('\nheader.cwd :', OLD_CWD, '→', NEW_CWD);
log('文件大小   :', srcBuf.length, '→', newBuf.length, `(${newBuf.length - srcBuf.length} 字节)`);

/* ---------- 3. 校验 ---------- */

const oldDecoded = await decodeAllFrames(srcBuf);
const newDecoded = await decodeAllFrames(newBuf);
if (oldDecoded.torn) log('  [注意] 旧日志尾部不完整（' + oldDecoded.error + '），按已完成部分比对');
if (newDecoded.torn) fail('新日志解码出现截断，已中止：' + newDecoded.error);

const oldLines = oldDecoded.text.split('\n');
const newLines = newDecoded.text.split('\n');
if (oldLines.length !== newLines.length) fail(`行数不一致：${oldLines.length} → ${newLines.length}`);
if (newLines[0] !== JSON.stringify(newHeader)) fail('新日志首行不是预期 header');
if (oldLines.slice(1).join('\n') !== newLines.slice(1).join('\n')) fail('首帧之外的内容发生变化，已中止');

log(`校验通过   : ${newDecoded.frames} 帧 / ${newLines.length} 行，首帧之后逐字节一致`);

if (DRY) {
  log('\n--dry-run：校验全部通过，未写入任何文件。');
  process.exit(0);
}

/* ---------- 4. 备份 ---------- */

const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
const backupRoot = path.join(DSH, `migration-backup-${stamp}`);
fs.mkdirSync(backupRoot, { recursive: true });
fs.cpSync(found.dir, path.join(backupRoot, 'session-dir'), { recursive: true });
if (fs.existsSync(PROJCACHE)) fs.copyFileSync(PROJCACHE, path.join(backupRoot, 'projcache.json'));
if (fs.existsSync(WS_JSON)) fs.copyFileSync(WS_JSON, path.join(backupRoot, 'workspace.json'));
log('\n备份目录   :', backupRoot);

/* ---------- 5. 写新位置 ---------- */

fs.mkdirSync(targetDir, { recursive: true });
const dstPath = path.join(targetDir, logFile);
fs.writeFileSync(dstPath, newBuf);
if (fs.statSync(dstPath).size !== newBuf.length) fail('写入长度不符');
for (const entry of fs.readdirSync(found.dir)) {
  if (entry === logFile) continue;
  fs.cpSync(path.join(found.dir, entry), path.join(targetDir, entry), { recursive: true });
  log('附带文件已复制 :', entry);
}
log('新日志已写入 :', dstPath);

/* ---------- 6. 删除旧目录 ---------- */

fs.rmSync(found.dir, { recursive: true, force: true });
const oldParent = path.join(SESSIONS, found.projectDir);
if (fs.existsSync(oldParent) && fs.readdirSync(oldParent).length === 0) {
  fs.rmdirSync(oldParent);
  log('已删除空的旧项目目录 :', found.projectDir);
} else {
  log('旧项目目录保留（还有其他会话）:', found.projectDir);
}

/* ---------- 7. 更新 project cache ---------- */

if (fs.existsSync(PROJCACHE)) {
  const cache = JSON.parse(fs.readFileSync(PROJCACHE, 'utf8'));
  if (cache?.record?.identity?.cwd !== undefined) {
    cache.record.identity.cwd = NEW_CWD;
    fs.writeFileSync(PROJCACHE, JSON.stringify(cache) + '\n', 'utf8');
    log('已更新 project cache 的 cwd');
  }
}

/* ---------- 8. 更新 workspace.json 归属 ---------- */

if (fs.existsSync(WS_JSON)) {
  const ws = JSON.parse(fs.readFileSync(WS_JSON, 'utf8'));
  const table = ws?.tables?.workspaces;
  if (table) {
    const hit = Object.entries(table).find(([, v]) =>
      path.resolve(v.path).toLowerCase() === path.resolve(NEW_CWD).toLowerCase());
    if (!hit) {
      console.warn('  [提示] workspace.json 里没有指向 ' + NEW_CWD + ' 的工作区，请在 GUI 里新建后再看分组');
    } else {
      for (const [id, v] of Object.entries(table)) {
        if (id !== hit[0]) v.sessionIds = (v.sessionIds || []).filter((s) => s !== SESSION_ID);
      }
      const ids = (hit[1].sessionIds ||= []);
      if (!ids.includes(SESSION_ID)) ids.push(SESSION_ID);
      fs.writeFileSync(WS_JSON, JSON.stringify(ws, null, 2) + '\n', 'utf8');
      log('已挂到工作区 :', hit[1].title, `(${hit[0]})`);
    }
  }
}

log('\n完成。重新启动 DSH，这个会话应出现在「DSH Game」工作区下。');
log('回滚方法：把 ' + backupRoot + ' 里的 session-dir 还原回 .dsh\\sessions\\' + found.projectDir + '\\' + SESSION_ID);
