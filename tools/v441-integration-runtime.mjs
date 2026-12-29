#!/usr/bin/env node
/* v44.1 integrated runtime gate probe (adapted from v4401-integrated-runtime; read-only candidate, writes v441 reports only). */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { launchBrowser, sleep, GPU_PROBE_EXPR, classifyGpu } from './cdp-lite.mjs';

const ROOT = process.cwd();
const A = {};
for (const a of process.argv.slice(2)) { if (!a.startsWith('--')) continue; const s = a.slice(2); const i = s.indexOf('='); if (i >= 0) A[s.slice(0, i)] = s.slice(i + 1); else A[s] = true; }
const CAND = A.file || 'candidates/v441/integrated_v441_v1.html';
const BASE = 'index.v43.html';
const OUT = A.out || 'reports/v441/integration/runtime_gates_chief_v1.json';
const EXPECT_VER = A['expect-ver'] || null;
const W = 1600, H = 1000;
const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(path.resolve(ROOT, p))).digest('hex').toUpperCase();
const HOLD_SRC = `(() => {
  window.__V44Q = []; window.__V44E = [];
  window.requestAnimationFrame = function(cb){ window.__V44Q.push(cb); return window.__V44Q.length; };
  window.cancelAnimationFrame = function(id){ if(id >= 1) window.__V44Q[id - 1] = null; };
  window.__V44_PUMP = function(n, dt){ let t = performance.now(); for(let i=0;i<n;i++){ t += dt; const q = window.__V44Q; window.__V44Q = []; let live=0; for(const cb of q){ if(!cb) continue; live++; try{ cb(t); }catch(e){ window.__V44E.push(String((e && e.stack) || e)); } } if(!live) break; } return window.__V44Q.length; };
  window.addEventListener('error', function(e){ window.__V44E.push('error:' + String(e.message || e.error)); });
  window.addEventListener('unhandledrejection', function(e){ window.__V44E.push('rejection:' + String(e.reason)); });
})();`;
const SNAP = `(() => { try {
  const prim = (o) => { if(!o || typeof o !== 'object') return null; const r = {}; for(const k of Object.keys(o)){ const v=o[k]; if(v===null || ['number','string','boolean'].includes(typeof v)) r[k]=v; } return r; };
  const G = (typeof GL !== 'undefined') ? GL : null;
  const F = G && G.fx ? G.fx : null;
  const rawAtt = G && G.water && G.water.geometry && G.water.geometry.attributes ? G.water.geometry.attributes.aShore : null;
  let shoreNonzero = null; if(rawAtt && rawAtt.array){ let n=0; for(let i=0;i<rawAtt.array.length;i++) if(rawAtt.array[i] > 0) n++; shoreNonzero = n; }
  const lm = G && G.landmark ? G.landmark : null;
  const info = lm && lm.info ? lm.info : null;
  const gctx = G && G.renderer ? G.renderer.getContext() : null;
  let gpu = null; try { const ext = gctx && gctx.getExtension('WEBGL_debug_renderer_info'); gpu = gctx && ext ? gctx.getParameter(ext.UNMASKED_RENDERER_WEBGL) : null; } catch(e){}
  const r3 = (typeof R3A_STATE !== 'undefined' && R3A_STATE && typeof R3A_STATE === 'object') ? prim(R3A_STATE) : null;
  return {
    VER: (typeof VER !== 'undefined' ? VER : null), mode: (typeof S !== 'undefined' ? S.mode : null), wave: (typeof S !== 'undefined' ? S.wave : null), theme: (typeof S !== 'undefined' ? S.theme : null),
    player: (typeof P !== 'undefined' ? { hp:P.hp, inv:P.inv, x:+P.x.toFixed(2), y:+P.y.toFixed(2), flash:P.flash } : null),
    errors: window.__V44E ? window.__V44E.slice(0,10) : [],
    glPresent: !!G, hasRenderer: !!(G && G.renderer), hdrEnabled: G && G.hdr ? !!G.hdr.enabled : null,
    glError: gctx ? gctx.getError() : null, contextLost: gctx ? gctx.isContextLost() : null, gpu,
    render: G && G.renderer ? { calls:G.renderer.info.render.calls, triangles:G.renderer.info.render.triangles, frame:G.renderer.info.render.frame } : null,
    memory: G && G.renderer ? { textures:G.renderer.info.memory.textures, geometries:G.renderer.info.memory.geometries } : null,
    fx: F ? { enabled:!!F.enabled, smokeAtlas:!!F.smokeAtlas, smokeAtlasMs:(typeof F.smokeAtlasMs==='number'?F.smokeAtlasMs:null), trail:F.trail ? prim(F.trail) : null, trailExists:!!F.trail, casings:F.casings ? prim(F.casings) : null, casingsExists:!!F.casings, pAlpAtlasIsSmoke:!!(F.pAlp && F.pAlp.uniforms && F.pAlp.uniforms.uSmokeAtlas), keys:Object.keys(F).slice(0,40) } : null,
    bossFx: G && G.bossFx ? { keys:Object.keys(G.bossFx).slice(0,30), scalars:prim(G.bossFx), mesh:!!G.bossFx.mesh } : null,
    bossArtInfo: G && G.bossArtInfo ? prim(G.bossArtInfo) : null,
    bossStats: G && G._bossStats ? prim(G._bossStats) : null,
    deco: G && G.deco ? { n:(typeof G.deco.n==='number'?G.deco.n:null), glow:!!G.deco.glow, glowCount:(G.deco.glow && typeof G.deco.glow.count==='number'?G.deco.glow.count:null), shadow:!!G.deco.shadow, shadowCount:(G.deco.shadow && typeof G.deco.shadow.count==='number'?G.deco.shadow.count:null), fxOn:!!G.deco.fxOn, extraCalls:(typeof G.deco.extraCalls==='number'?G.deco.extraCalls:null), anchors:Array.isArray(G.deco.anchors)?G.deco.anchors.length:null, minPair:(typeof G.deco.minPair==='number'?G.deco.minPair:null), tier:(typeof G.deco.tier==='string'?G.deco.tier:null), keys:Object.keys(G.deco).slice(0,40) } : null,
    wallsSteelCount: G && G.wallsSteel ? G.wallsSteel.count : null, wallsSteelGlowCount: G && G.wallsSteelGlow ? G.wallsSteelGlow.count : null,
    seamAtlas: !!(G && G.seamAtlas), water: !!(G && G.water), waterShoreAttr: !!rawAtt, waterShoreNonzero: shoreNonzero,
    landmarkPresent: !!lm, landmarkActive: lm ? !!lm.active : null, landmarkVisible: lm && lm.group ? !!lm.group.visible : null, landmarkInfo: info ? { theme:info.theme, trisTotal:info.trisTotal, drawCallsAdded:info.drawCallsAdded, meshes:info.meshes, anchors:info.anchors } : null,
    landmarkInfoCached: !!(G && G.landmarkInfo),
    r3aDebug: r3, windowDbgPresent: (typeof window.__R3A_DBG !== 'undefined') || ('__R3A_DBG' in window),
    canvases: [...document.querySelectorAll('canvas')].map(c=>({ id:c.id, display:getComputedStyle(c).display, width:c.width, height:c.height })),
    bodyChildren: [...document.body.children].map(e=>e.id || e.tagName),
    styleCount: document.querySelectorAll('style').length
  };
} catch(e) { return { snapshotError:String(e), stack:String(e && e.stack || '').split('\\n').slice(0,4) }; } })()`;

function attach(browser, errors, warns) {
  browser.on('Runtime.exceptionThrown', p => errors.push(String(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || 'exception')));
  browser.on('Runtime.consoleAPICalled', p => { const txt=(p.args||[]).map(a=>String(a.value!==undefined?a.value:a.description||'')).join(' '); if(p.type==='error') errors.push('console.error:'+txt); else if(p.type==='warning') warns.push(txt); });
}
const makeUrl = (file, params) => pathToFileURL(path.resolve(ROOT, file)).href + '?' + Object.entries(params).map(([k,v])=>`${k}=${encodeURIComponent(v)}`).join('&');
async function waitReady(browser, file, tries=140) {
  for(let i=0;i<tries;i++){ let ok=false; try { ok = await browser.ev(`(()=>{try{return typeof S!=='undefined' && S && S.mode==='play'}catch(e){return false}})()`); } catch(e){} if(ok) return true; await sleep(80); }
  return false;
}
async function openManual(file, params, pumps=10, shotPath=null) {
  const errors=[], warns=[];
  const browser = await launchBrowser({ width:W, height:H, dsf:1 });
  attach(browser, errors, warns);
  await browser.send('Page.addScriptToEvaluateOnNewDocument',{source:HOLD_SRC});
  await browser.setViewport(W,H,1);
  await browser.navigate(makeUrl(file,params),60000);
  const ready = await waitReady(browser,file);
  if(!ready) throw new Error('not ready: '+file+' '+JSON.stringify(params));
  for(let k=0;k<pumps;k++) await browser.ev(`(()=>{try{return window.__V44_PUMP(1,1000/60)}catch(e){return 'ERR:'+e}})()`);
  let state;
  try { state = await browser.ev(SNAP); } catch(e) { await browser.close(); throw new Error('SNAP failed after pumps='+pumps+': '+String(e && e.message || e)); }
  if(shotPath){ const s=await browser.send('Page.captureScreenshot',{format:'png'}); const buf=Buffer.from(s.data,'base64'); fs.mkdirSync(path.dirname(path.resolve(ROOT,shotPath)),{recursive:true}); fs.writeFileSync(path.resolve(ROOT,shotPath),buf); state.screenshot={file:shotPath,bytes:buf.length}; }
  let gpuProbe = null; try { gpuProbe = await browser.ev(GPU_PROBE_EXPR); } catch(e) { gpuProbe = {error:String(e && e.message || e)}; }
  await browser.close();
  return { file, params, width:W, height:H, ready, pumps, cdpErrors:errors, cdpWarns:warns.slice(0,12), gpuProbe, state };
}
async function realPlayR3A(file) {
  const params={auto:1,wave:7,ff:240,qlt:2,gl:0,zoom:1.4,tilt:33,yaw:0,seed:43,art:'rustforge'};
  const errors=[], warns=[];
  const browser=await launchBrowser({width:2560,height:1600,dsf:1});
  attach(browser,errors,warns);
  await browser.setViewport(2560,1600,1);
  await browser.navigate(makeUrl(file,params),60000);
  const ready=await waitReady(browser,file,160);
  const samples=[]; let found=null, preHitCalmSeen=false;
  const t0=Date.now();
  while(Date.now()-t0 < 7000){
    const r=await browser.ev(`(()=>{try{const d=(typeof R3A_STATE!=='undefined'&&R3A_STATE)||null; let o=null; if(d){o={};for(const k of Object.keys(d)){const v=d[k];if(v===null||['number','string','boolean'].includes(typeof v))o[k]=v;}} return {ms:Math.round(performance.now()),windowDbgPresent:(typeof window.__R3A_DBG!=='undefined')||('__R3A_DBG' in window),mode:S.mode,inv:P.inv,hp:P.hp,parts:(typeof parts!=='undefined'?parts.length:null),dbg:o};}catch(e){return {err:String(e)}}})()`);
    if(r && !r.err){
      if((r.inv||0)<=0 && !r.dbg) preHitCalmSeen=true;
      if(r.dbg || (r.inv||0)>0) samples.push(r);
      if(r.dbg && typeof r.dbg.fadeSmN==='number' && r.dbg.fadeSmN>0){
        found={ms:r.ms,inv:r.inv,hp:r.hp,parts:r.parts,fadeSmN:r.dbg.fadeSmN,fadeSmMin:r.dbg.fadeSmMin,hot:r.dbg.hot,hotBright:r.dbg.hotBright,shBase:r.dbg.shBase};
        let s=null; try{s=await browser.send('Page.captureScreenshot',{format:'png'});}catch(e){}
        if(s){const buf=Buffer.from(s.data,'base64'); const p='reports/v441/integration/integrated_v4401_r3a_fade32.png'; fs.mkdirSync(path.dirname(path.resolve(ROOT,p)),{recursive:true}); fs.writeFileSync(path.resolve(ROOT,p),buf); found.screenshot={file:p,bytes:buf.length};}
        break;
      }
    }
    await sleep(25);
  }
  await browser.close();
  // Keep evidence compact: unique-ish samples around hit, omitting hundreds of steady repeats.
  samples.sort((a,b)=>a.ms-b.ms); const pick=[]; for(const s of samples){ if(!pick.length || pick[pick.length-1].dbg?.fadeSmN!==s.dbg?.fadeSmN || pick[pick.length-1].inv>0!==s.inv>0) pick.push(s); }
  return {file,params,width:2560,height:1600,ready,preHitCalmDbgNull:preHitCalmSeen,found,samplesCompressed:pick.slice(0,30),errors,warns:warns.slice(0,12)};
}

const result={schema:'tincan-v441-integrated-runtime-v1',generatedAt:new Date().toISOString(),expectedVer:EXPECT_VER,candidate:{file:CAND,bytes:fs.statSync(path.resolve(ROOT,CAND)).size,sha256:sha256(CAND)},checks:{},cases:{}};
try {
  result.cases.gl1_q2 = await openManual(CAND,{auto:1,wave:10,ff:240,qlt:2,gl:1,zoom:1.4,tilt:33,yaw:0,seed:43,art:'rustforge'},12,'reports/v441/integration/integrated_v4401_gl1_q2.png');
  result.cases.gl1_q0 = await openManual(CAND,{auto:1,wave:10,ff:240,qlt:0,gl:1,zoom:1.4,tilt:33,yaw:0,seed:43,art:'rustforge'},10,null);
  result.cases.gl0_calm = await openManual(CAND,{auto:1,wave:7,ff:120,qlt:2,gl:0,zoom:1.4,tilt:33,yaw:0,seed:43,art:'rustforge'},4,null);
  result.cases.r3a_hit_normalplay = await realPlayR3A(CAND);
  const a=result.cases.gl1_q2.state, q=result.cases.gl1_q0.state, c=result.cases.gl0_calm.state, h=result.cases.r3a_hit_normalplay;
  const noErr = (x)=>x.cdpErrors.length===0 && (!x.state || x.state.errors.length===0);
  result.checks.gl1_q2_gl_ok = !!(a.hasRenderer && a.glError===0 && a.contextLost===false && a.gpu && /RTX|NVIDIA|ANGLE/i.test(a.gpu));
  result.checks.gl1_q2_errors_zero = noErr(result.cases.gl1_q2);
  result.checks.gl1_q2_fx_active = !!(a.fx && a.fx.smokeAtlas && a.fx.trailExists && a.fx.casingsExists);
  result.checks.gl1_q2_surface_active = !!(a.seamAtlas && a.water && a.waterShoreAttr && a.waterShoreNonzero>0 && a.wallsSteelCount>0);
  result.checks.gl1_q2_deco_active = !!(a.deco && a.deco.glow && a.deco.shadow && a.deco.fxOn && a.deco.extraCalls===2 && a.deco.anchors>=2);
  result.checks.gl1_q2_landmark_active = !!(a.landmarkActive && a.landmarkVisible && a.landmarkInfo && a.landmarkInfo.drawCallsAdded===2);
  result.checks.gl1_q2_bossfx_present = !!(a.bossFx && a.bossFx.mesh);
  result.checks.gl1_q2_r3a_not_entered = a.r3aDebug===null;
  result.checks.gl1_q2_dom_baseline_two_canvases = JSON.stringify(a.canvases.map(x=>x.id))===JSON.stringify(['glcv','cv']) && a.styleCount===1;
  result.checks.gl1_q0_lazy_atlas = !!(q.fx && q.fx.smokeAtlas===false && !q.fx.trailExists && !q.fx.casingsExists);
  result.checks.gl1_q0_landmarks_inactive = !(q.landmarkActive && q.landmarkVisible);
  result.checks.gl1_q0_r3a_not_entered = q.r3aDebug===null;
  result.checks.gl1_q0_errors_zero = noErr(result.cases.gl1_q0) && q.glError===0;
  result.checks.gl0_calm_gl_not_created = !!(c.glPresent===false && c.hasRenderer===false);
  result.checks.gl0_calm_no_r3a_branch = !!(c.r3aDebug===null && c.player && c.player.inv<=0);
  result.checks.gl0_calm_errors_zero = noErr(result.cases.gl0_calm);
  const cv = c.canvases.find(x=>x.id==='cv'), gcv = c.canvases.find(x=>x.id==='glcv');
  result.checks.gl0_calm_canvas_fallback = !!(c.canvases.length===2 && gcv && gcv.display==='none' && cv && cv.display==='block' && cv.width===W && cv.height===H);
  result.checks.r3a_normalplay_hit_found = !!(h.ready && h.found && h.found.fadeSmN>0 && Math.abs(h.found.fadeSmMin-0.78)<0.015);
  result.checks.r3a_normalplay_hit1_fadeN32_min078 = !!(h.found && h.found.fadeSmN===32 && Math.abs(h.found.fadeSmMin-0.78)<0.001);
  result.checks.r3a_normalplay_calm_dbg_null = h.preHitCalmDbgNull===true;
  result.checks.r3a_normalplay_errors_zero = h.errors.length===0;
  if(EXPECT_VER){
    result.checks.expected_ver_gl1_q2 = a.VER===EXPECT_VER;
    result.checks.expected_ver_gl1_q0 = q.VER===EXPECT_VER;
    result.checks.expected_ver_gl0_calm = c.VER===EXPECT_VER;
  }
  result.summary={passed:Object.values(result.checks).filter(Boolean).length,total:Object.keys(result.checks).length,allPass:Object.values(result.checks).every(Boolean)};
} catch(e) {
  result.fatal={error:String(e),stack:String(e&&e.stack||'').split('\n').slice(0,8)};
  result.summary={passed:0,total:0,allPass:false};
}
fs.mkdirSync(path.dirname(path.resolve(ROOT,OUT)),{recursive:true});
fs.writeFileSync(path.resolve(ROOT,OUT),JSON.stringify(result,null,1));
console.log(JSON.stringify({summary:result.summary,fatal:result.fatal||null,checks:result.checks,cases:Object.keys(result.cases)},null,1));
process.exit(result.summary.allPass?0:1);
