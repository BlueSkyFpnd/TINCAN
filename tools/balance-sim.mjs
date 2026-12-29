#!/usr/bin/env node
/* TINCAN 自动试玩 / 平衡仿真工具
 * 用法：node tools/balance-sim.mjs <progress|turrets|builds> [key=value ...] [--file=index.v31.html] [--out=reports/xx.json]
 * 说明：把仿真引擎注入一个临时 HTML 副本，用 headless Chrome 运行 demo AI 对局（不渲染），把 JSON 结果从 DOM 中取出。
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const argv = process.argv.slice(2);
const suite = argv[0] || 'progress';
const params = {};
let file = 'index.v31.html';
let out = null;
for (const a of argv.slice(1)) {
  if (a.startsWith('--file=')) file = a.slice(7);
  else if (a.startsWith('--out=')) out = a.slice(6);
  else {
    const s = a.replace(/^--/, '');
    const i = s.indexOf('=');
    if (i > 0) params[s.slice(0, i)] = s.slice(i + 1);
  }
}

const root = process.cwd();
const htmlPath = path.resolve(root, file);
const src = fs.readFileSync(htmlPath, 'utf8');

const engine = String.raw`
<script>
window.addEventListener('load', () => setTimeout(() => {
  const outEl = document.createElement('pre'); outEl.id = 'simout'; outEl.style.display = 'none'; document.body.appendChild(outEl);
  function finish(obj){ outEl.textContent = '@@SIMOUT@@' + JSON.stringify(obj) + '@@END@@'; document.title = 'SIMDONE'; }
  try {
    const q = new URLSearchParams(location.search);
    const suite = q.get('suite') || 'progress';
    // 仿真期间不需要写存档
    saveRun = function(){};
    clearRunSave = function(){};
    let SIMH = {hurt:0, revive:0, over:0};
    const _hurt = hurtPlayer, _revive = revive, _over = gameOver;
    hurtPlayer = function(){ SIMH.hurt++; return _hurt.apply(null, arguments); };
    revive = function(){ SIMH.revive++; return _revive(); };
    gameOver = function(){ SIMH.over++; return _over(); };

    function mulberry32(a){
      return function(){
        a |= 0; a = a + 0x6D2B79F5 | 0;
        let t = Math.imul(a ^ a >>> 15, a | 1);
        t = t + Math.imul(t ^ t >>> 7, t | 61);
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
      };
    }
    function setLoad(load){
      OPT.load = Object.assign({hull:0,turret:0,ammo:0,armor:0,track:0,gadget:0,engine:0,decal:0}, load || {});
    }
    function run(cfg){
      OPT.tutorialDone = true;   // 仿真不走新手引导
      const framesMax = Math.round((cfg.maxSeconds || 300) * 60);
      Math.random = mulberry32(cfg.seed || 1);
      demo = true; demoT = 0; demoTarget = null; demoDir.x = 0; demoDir.y = 0;
      OPT.diff = cfg.diff | 0;
      setLoad(cfg.load);
      SIMH = {hurt:0, revive:0, over:0};
      startGame(cfg.startWave || 1);
      if(cfg.upgrades){
        for(const id in cfg.upgrades){
          const u = UPGS.find(x => x.id === id);
          const n = cfg.upgrades[id];
          for(let k=0;k<n;k++){
            if(u && (taken[id] || 0) < u.max){ u.f(); taken[id] = (taken[id] || 0) + 1; }
          }
        }
        clampStats();
      }
      const startPower = +playerPower().toFixed(2);
      const targetWave = cfg.targetWave || (cfg.maxWaves ? ((cfg.startWave || 1) + cfg.maxWaves - 1) : 999);
      let prev = S.mode, frames = 0, clears = [], over = false;
      while(frames < framesMax){
        update(1/60); frames++;
        if(prev === 'play' && S.mode === 'cards'){
          clears.push({ w:S.wave, t:+S.waveT.toFixed(1), hp:P.hp, hurts:SIMH.hurt });
        }
        prev = S.mode;
        if(S.mode === 'over'){ over = true; break; }
        if(S.mode === 'between' && S.wave >= targetWave){ break; }
      }
      return {
        tag: cfg.tag || '', diff: OPT.diff, seed: cfg.seed, startWave: cfg.startWave || 1,
        loadoutName: cfg.loadoutName || '',
        cleared: clears.length ? clears[clears.length - 1].w : (cfg.startWave || 1) - 1,
        clearedWaves: clears.length,
        wave: S.wave, mode: S.mode, over,
        sec: +(frames / 60).toFixed(1), kills: S.kills, score: S.score,
        hurts: SIMH.hurt, revives: SIMH.revive,
        startPower, endPower: +playerPower().toFixed(2),
        hp: P.hp, maxhp: P.maxhp, lives: S.lives,
        clears: clears.slice(-4)
      };
    }

    const res = { suite, runs: [] };
    const num = (k, d) => (q.get(k) !== null && q.get(k) !== '' && !isNaN(+q.get(k))) ? +q.get(k) : d;
    if(suite === 'progress'){
      const maxSeconds = num('sec', 420);
      const seeds = (q.get('seeds') || '1,2,3').split(',').map(Number);
      for(let diff=0; diff<3; diff++) for(const seed of seeds){
        res.runs.push(run({ tag:'progress', diff, seed, startWave: num('wave', 1), maxSeconds }));
      }
    } else if(suite === 'turrets'){
      const names = ['标准','双联','长管','散弹','磁轨','镰刀','四联','重炮'];
      const seeds = (q.get('seeds') || '101,202').split(',').map(Number);
      const startWave = num('wave', 12), maxWaves = num('waves', 8), maxSeconds = num('sec', 240), diff = num('diff', 1);
      for(const seed of seeds) for(let i=0;i<8;i++){
        res.runs.push(run({ tag:'turret:' + names[i] + ':s' + seed, diff, seed, startWave, maxWaves, maxSeconds, load:{ turret:i }, loadoutName:names[i] }));
      }
    } else if(suite === 'builds'){
      const startWave = num('wave', 15), maxWaves = num('waves', 8), maxSeconds = num('sec', 240), diff = num('diff', 1);
      const seeds = (q.get('seeds') || '301,302').split(',').map(Number);
      const defs = [
        { name:'baseline', upgrades:{} },
        { name:'crit', upgrades:{ crit:5 } },
        { name:'shots', upgrades:{ shot:4 } },
        { name:'splash', upgrades:{ splash:5 } },
        { name:'rate', upgrades:{ rate:5 } },
        { name:'armor', upgrades:{ hp:4, shield:3 } }
      ];
      for(const seed of seeds) for(const d of defs){
        res.runs.push(run({ tag:'build:' + d.name + ':s' + seed, diff, seed, startWave, maxWaves, maxSeconds, upgrades:d.upgrades, loadoutName:d.name }));
      }
    } else {
      throw new Error('unknown suite: ' + suite);
    }
    // 恢复被仿真修改的全局（便于同页面复用，不影响 headless 退出）
    hurtPlayer = _hurt; revive = _revive; gameOver = _over; demo = false;
    finish(res);
  } catch(e){
    outEl.textContent = '@@SIMOUT@@' + JSON.stringify({ error: String(e) + ' | ' + (e.stack || '').split('\n').slice(0, 4).join(' | ') }) + '@@END@@';
    document.title = 'SIMERR';
  }
}, 200));
</script>
`;
const i = src.lastIndexOf('</body>');
const probeHtml = src.slice(0, i) + engine + src.slice(i);
const tmpDir = path.join(os.tmpdir(), 'dsh3dshot');
fs.mkdirSync(tmpDir, { recursive: true });
const tmpHtml = path.join(tmpDir, 'balance-sim.html');
fs.writeFileSync(tmpHtml, probeHtml, 'utf8');
const url = 'file:///' + tmpHtml.replace(/\\/g, '/') + '?suite=' + encodeURIComponent(suite) + '&' +
  Object.entries(params).map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(v)).join('&') + '&_=' + Date.now();
const chrome = process.env.CHROME || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const r = spawnSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--window-size=1280,720',
  '--virtual-time-budget=60000', '--dump-dom', url], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 600000 });
if (r.status !== 0 && !r.stdout) {
  console.error('chrome failed', r.status, r.stderr);
  process.exit(1);
}
const pm = r.stdout.match(/<pre id="simout"[^>]*>([\s\S]*?)<\/pre>/);
const m = pm ? pm[1].match(/@@SIMOUT@@([\s\S]*?)@@END@@/) : null;
if (!m) { console.error('no SIMOUT in DOM', r.stdout.slice(0, 500), r.stderr); process.exit(1); }
const data = JSON.parse(m[1]);
if (data.error) { console.error('sim error:', data.error); process.exit(1); }

// 友好摘要
const runs = data.runs || [];
console.log('suite=' + data.suite + ' runs=' + runs.length);
for (const x of runs) {
  console.log([
    (x.tag || '').padEnd(24),
    'd' + x.diff,
    'clr=' + x.cleared,
    'mode=' + x.mode,
    'sec=' + x.sec,
    'kills=' + x.kills,
    'hurts=' + x.hurts,
    'rev=' + x.revives,
    'hp=' + x.hp + '/' + x.maxhp,
    'pw=' + x.startPower + '→' + x.endPower
  ].join(' '));
}
if (out) {
  const outPath = path.resolve(root, out);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(data, null, 2), 'utf8');
  console.log('wrote ' + outPath);
}

