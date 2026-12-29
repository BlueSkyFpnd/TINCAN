// v2e texel-exact 双哈希校验：拦截候选 putImageData 输入（原始 ImageData 字节）与读回 canvas getImageData；分别与 v2d 原始捕获/读回 oracle 比对 SHA-256。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { launchBrowser, sleep } from './cdp-lite.mjs';
const ROOT = process.cwd();
const file = process.argv[2] || 'tmp/v4401_v2e_run/fx_fx2_v2e.html';
const tag = process.argv[3] || '';
const url = pathToFileURL(path.resolve(ROOT, file)).href + '?auto=1&wave=7&ff=0&qlt=2&gl=1&zoom=1.4&tilt=33&yaw=0&seed=43&art=rustforge';
const origOracle = fs.readFileSync('reports/v4401/fx/atlas/atlas_v2d_original_imagedata.rgba');
const rtOracle = fs.readFileSync('reports/v4401/fx/atlas/atlas_v2d_canvas_getimagedata.rgba');
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const b = await launchBrowser({ headed: false, width: 2560, height: 1600, dsf: 1 });
try {
  await b.send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => { const orig = CanvasRenderingContext2D.prototype.putImageData; CanvasRenderingContext2D.prototype.putImageData = function(img){ if(img && img.width===512 && img.height===512 && !window.__fxCandInput){ window.__fxCandInput = new Uint8ClampedArray(img.data); } return orig.apply(this, arguments); }; })();` });
  await b.setViewport(2560, 1600, 1);
  await b.navigate(url, 60000);
  let ok = false; for (let i = 0; i < 100; i++) { try { ok = await b.ev(`(() => typeof GL !== 'undefined' && !!(GL && GL.fx && GL.fx.smokeAtlas))()`); } catch (e) {} if (ok) break; await sleep(100); }
  if (!ok) throw new Error('v2e atlas not ready');
  const r = await b.ev(`(() => { const F=GL.fx; const d=window.__fxCandInput; if(!d) return {error:'no captured input'}; let bin=''; const CH=0x8000; for(let i=0;i<d.length;i+=CH) bin+=String.fromCharCode.apply(null,d.subarray(i,i+CH)); const cv=F.smokeAtlas.image; const rt=cv.getContext('2d').getImageData(0,0,512,512).data; let bin2=''; for(let i=0;i<rt.length;i+=CH) bin2+=String.fromCharCode.apply(null,rt.subarray(i,i+CH)); return {inB64:btoa(bin),rtB64:btoa(bin2),runtime:{ms:F.smokeAtlasMs,mode:F.smokeAtlasMode,codec:F.smokeAtlasCodec,b64mode:F.smokeAtlasB64Mode,fallbacks:F.smokeAtlasFallbacks,fallbackCounter:window.__fxSmokeFallbackCount||0,atobMs:F.smokeAtlasAtobMs,lz4Ms:F.smokeAtlasDecodeMs,expandMs:F.smokeAtlasExpandMs,putMs:F.smokeAtlasPutMs,texMs:F.smokeAtlasTexMs,packBytes:F.smokeAtlasPackBytes,rawBytes:F.smokeAtlasRawBytes,texFilter:[F.smokeAtlas.magFilter,F.smokeAtlas.minFilter],genMips:F.smokeAtlas.generateMipmaps,flipY:F.smokeAtlas.flipY,texCount:GL.renderer.info.memory.textures,glErr:GL.renderer.getContext().getError(),res:performance.getEntriesByType('resource').length}}; })()`);
  if (r.error) throw new Error(r.error);
  const inp = Buffer.from(r.inB64, 'base64'); const rt = Buffer.from(r.rtB64, 'base64');
  const cmp = (a, c) => { let diff = 0, max = 0; for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - c[i]); if (d) { diff++; if (d > max) max = d; } } return { equal: diff === 0 && a.length === c.length, diffBytes: diff, maxDiff: max }; };
  const out = { schema: 'tincan-v4401-fx-v2e-atlas-verify-v1', generatedAt: new Date().toISOString(), file, inputVsOriginal: { sha256: sha(inp), oracleSha256: sha(origOracle), bytes: inp.length, ...cmp(inp, origOracle) }, canvasVsReadback: { sha256: sha(rt), oracleSha256: sha(rtOracle), bytes: rt.length, ...cmp(rt, rtOracle) }, runtime: r.runtime, errors: b.errors || [] };
  fs.writeFileSync('reports/v4401/qa/v2e_sentinel_atlas_verify' + (tag ? '_' + tag : '') + '.json', JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out));
} finally { await b.close(); }

