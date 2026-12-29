#!/usr/bin/env node
/* v44 QA-only ID-mask capture for D-ID ruins warm/cool visible-wall metric.
 * Read-only candidate. Renders an extra offscreen ID buffer via MeshBasicMaterial overrides,
 * restores every material/renderer field in finally, and never changes normal gameplay pixels.
 * Writes only shots/v44_qa/... and a JSON summary; classification is QA-only.
 *
 * Usage:
 *   node tools/v44-qa-idmask.mjs --file=index.v43.html --tag=v43 --out=shots/v44_qa/v43_idmask_baseline \
 *     --advances=0,12 [--brick-keys=wallsBrick] [--cool-keys=wallsSteel,wallsSteelGlow] [--ground-keys=floorMesh,baseMesh,water]
 */
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url'; import { launchBrowser, GPU_PROBE_EXPR, classifyGpu, sleep } from './cdp-lite.mjs';
const ROOT=process.cwd(); const A={}; for(const a of process.argv.slice(2)){if(!a.startsWith('--'))continue;const s=a.slice(2),i=s.indexOf('=');if(i>=0)A[s.slice(0,i)]=s.slice(i+1);else A[s]=true;}
const FILE=A.file||'index.v43.html', TAG=A.tag||'v43', OUT=path.resolve(ROOT,A.out||('shots/v44_qa/'+TAG+'_idmask_baseline'));
const ADV=String(A.advances||'0,12').split(',').map(Number); const W=2560,H=1600;
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const cfg={wave:17,ff:240,auto:1,qlt:2,gl:1,zoom:1.4,tilt:33,yaw:0,seed:43,art:'rustforge'};
const brickKeys=String(A['brick-keys']||'wallsBrick').split(',').filter(Boolean); const coolKeys=String(A['cool-keys']||'wallsSteel,wallsSteelGlow').split(',').filter(Boolean); const groundKeys=String(A['ground-keys']||'floorMesh,baseMesh,water').split(',').filter(Boolean);
const HOLD=`(() => { window.__Q=[],window.__QE=[]; const r=window.requestAnimationFrame.bind(window); window.__QA_REALRAF=r; window.requestAnimationFrame=function(cb){window.__Q.push(cb);return window.__Q.length;}; window.cancelAnimationFrame=function(id){if(id>=1)window.__Q[id-1]=null;}; window.__P=(n,dt)=>{let t=performance.now(); for(let i=0;i<n;i++){t+=dt;const q=window.__Q;window.__Q=[];for(const cb of q){if(!cb)continue;try{cb(t);}catch(e){window.__QE.push(String(e&&e.stack||e));}}}return window.__Q.length;}; window.addEventListener('error',e=>window.__QE.push('error:'+String(e.message||e.error))); window.addEventListener('unhandledrejection',e=>window.__QE.push('rejection:'+String(e.reason))); })();`;
function pngInfo(buf){return {width:buf.readUInt32BE(16),height:buf.readUInt32BE(20),bytes:buf.length,sha256:sha(buf)};}
async function cap(advance,idx){
  const b=await launchBrowser({headed:false,width:W,height:H,dsf:1}); const pageErrors=[],consoleErrors=[];
  try{
    await b.setViewport(W,H,1); await b.send('Page.addScriptToEvaluateOnNewDocument',{source:HOLD}); await b.send('Log.enable');
    b.on('Runtime.exceptionThrown',p=>pageErrors.push(String(p.exceptionDetails?.exception?.description||p.exceptionDetails?.text||'')));
    b.on('Runtime.consoleAPICalled',p=>{if(p.type==='error')consoleErrors.push((p.args||[]).map(a=>a.value??a.description??'').join(' '));});
    b.on('Log.entryAdded',p=>{if(p.entry?.level==='error'&&!/manifest|ERR_FAILED/.test(p.entry.text||''))pageErrors.push('log:'+p.entry.text);});
    const qs=Object.entries(cfg).map(([k,v])=>k+'='+encodeURIComponent(v)).join('&'); const url=pathToFileURL(path.resolve(ROOT,FILE)).href+'?'+qs;
    await b.navigate(url,60000); let ready=false; for(let i=0;i<160;i++){ready=await b.ev(`(()=>{try{return typeof S!=='undefined'&&!!S.mode&&typeof GL!=='undefined'&&!!GL;}catch(e){return false;}})()`);if(ready)break;await sleep(100);} if(!ready)throw new Error('not ready '+url+' pageErrors='+JSON.stringify(pageErrors)+' console='+JSON.stringify(consoleErrors));
    const gpu=await b.ev(GPU_PROBE_EXPR); const cls=classifyGpu(gpu); if(!cls.hardware)throw new Error('non-hardware GPU '+gpu.renderer);
    if(advance>0) await b.ev(`window.__P(${advance},1000/60)`);
    const before=await b.ev(`(()=>{try{const st={mode:S.mode,wave:S.wave,theme:S.theme,t:+S.t.toFixed(6),hp:P.hp,inv:+P.inv.toFixed(3),kills:S.kills,enemies:enemies.length,parts:parts.length,hpT:+S.waveT.toFixed(6)}; update=function(){}; window.__P(4,1000/60); return {ok:true,state:st,errs:window.__QE.slice(0,5)};}catch(e){return {ok:false,err:String(e),stack:String(e.stack||'').slice(0,600)};}})()`);
    if(!before.ok)throw new Error('freeze failed '+JSON.stringify(before)); await sleep(400);
    const shotBefore=await b.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false}); const bufBefore=Buffer.from(shotBefore.data,'base64');
    const idres=await b.ev(`(()=>{
      const info={ok:false,cfg:${JSON.stringify({brickKeys,coolKeys,groundKeys})}}; let rt=null, mats=[]; const saved=[];
      const old={target:GL.renderer.getRenderTarget(),autoClear:GL.renderer.autoClear,outEnc:GL.renderer.outputEncoding,tone:GL.renderer.toneMapping,clear:new THREE.Color()}; GL.renderer.getClearColor(old.clear); old.clearAlpha=GL.renderer.getClearAlpha();
      try{
        const rw=GL.renderer.domElement.width,rh=GL.renderer.domElement.height;
        const rows=rw*rh*4; info.renderSize=[rw,rh]; if(rw!==${W}||rh!==${H}) throw new Error('render size '+rw+'x'+rh);
        rt=new THREE.WebGLRenderTarget(rw,rh,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,format:THREE.RGBAFormat,type:THREE.UnsignedByteType,depthBuffer:true,stencilBuffer:false});
        const idColors=[[0,0,0],[1,0,0],[0,1,0],[0,0,0.9]];
        const meshMat=idColors.map(c=>{const m=new THREE.MeshBasicMaterial({toneMapped:false,fog:false,transparent:false,opacity:1,depthTest:true,depthWrite:true,blending:THREE.NoBlending}); m.color.setRGB(c[0],c[1],c[2]); mats.push(m); return m;});
        const meshMatDouble=idColors.map(c=>{const m=new THREE.MeshBasicMaterial({toneMapped:false,fog:false,transparent:false,opacity:1,depthTest:true,depthWrite:true,blending:THREE.NoBlending,side:THREE.DoubleSide}); m.color.setRGB(c[0],c[1],c[2]); mats.push(m); return m;});
        const ptsMat=idColors.map(c=>{const m=new THREE.PointsMaterial({size:2,sizeAttenuation:false,toneMapped:false,fog:false,transparent:false,depthTest:true,depthWrite:true}); m.color.setRGB(c[0],c[1],c[2]); mats.push(m); return m;});
        const lineMat=idColors.map(c=>{const m=new THREE.LineBasicMaterial({toneMapped:false,fog:false,transparent:false,depthTest:true,depthWrite:true}); m.color.setRGB(c[0],c[1],c[2]); mats.push(m); return m;});
        const sets=[[],[],[]]; for(const k of info.cfg.brickKeys){if(GL[k]&&GL[k].isObject3D)sets[0].push(GL[k]);} for(const k of info.cfg.coolKeys){if(GL[k]&&GL[k].isObject3D)sets[1].push(GL[k]);} for(const k of info.cfg.groundKeys){if(GL[k]&&GL[k].isObject3D)sets[2].push(GL[k]);}
        info.sets=sets.map(s=>s.map(o=>o.name||o.type)); info.counts=sets.map(s=>s.map(o=>o.count??null));
        GL.scene.traverse(o=>{
          if(!(o.isMesh||o.isPoints||o.isLine||o.isSprite))return;
          saved.push({o,mat:o.material,inst:o.isInstancedMesh?o.instanceColor:undefined});
          let id=3; if(sets[0].includes(o))id=1; else if(sets[1].includes(o))id=2; else if(sets[2].includes(o))id=0;
          if(o.userData&&o.userData.qaWarmId!==undefined&&id===3)id=o.userData.qaWarmId|0;
          if(o.isPoints)o.material=ptsMat[id]; else if(o.isLine)o.material=lineMat[id]; else if(o.isSprite)o.material=meshMatDouble[id]; else o.material=(id===1?meshMat:meshMatDouble)[id];
          if(o.isInstancedMesh)o.instanceColor=null;
        });
        const r=GL.renderer; r.autoClear=true; r.outputEncoding=THREE.LinearEncoding; r.toneMapping=THREE.NoToneMapping; r.setRenderTarget(rt); r.setClearColor(0x000000,1); r.clear(true,true,true); r.render(GL.scene,GL.camera);
        const raw=new Uint8Array(rw*rh*4); r.readRenderTargetPixels(rt,0,0,rw,rh,raw);
        const hist={0:0,1:0,2:0,3:0,other:0}; for(let i=0;i<raw.length;i+=4){const R=raw[i],G=raw[i+1],B=raw[i+2]; let id='other'; if(R<8&&G<8&&B<8)id=0; else if(R>240&&G<12&&B<12)id=1; else if(R<12&&G>240&&B<12)id=2; else if(R<12&&G<12&&B>180)id=3; hist[id]++;}
        info.fullFramePixels=hist;
        const top=new Uint8ClampedArray(rw*rh*4); for(let y=0;y<rh;y++){const src=(rh-1-y)*rw*4,dst=y*rw*4;for(let x=0;x<rw*4;x++)top[dst+x]=raw[src+x];}
        const c=document.createElement('canvas'); c.width=rw;c.height=rh; c.getContext('2d').putImageData(new ImageData(top,rw,rh),0,0); info.pngBase64=c.toDataURL('image/png').split(',')[1]; info.ok=true;
      }catch(e){info.err=String(e)+' | '+String(e.stack||'').slice(0,800);} finally{
        try{for(const s of saved){s.o.material=s.mat;if(s.o.isInstancedMesh)s.o.instanceColor=s.inst;}}catch(e){}
        try{const r=GL.renderer;r.setRenderTarget(old.target);r.autoClear=old.autoClear;r.outputEncoding=old.outEnc;r.toneMapping=old.tone;r.setClearColor(old.clear,old.clearAlpha);}catch(e){}
        try{for(const m of mats)m.dispose();}catch(e){} try{if(rt)rt.dispose();}catch(e){}
      }
      info.restored={target:GL.renderer.getRenderTarget()===old.target,autoClear:GL.renderer.autoClear===old.autoClear,outputEncoding:GL.renderer.outputEncoding===old.outEnc,toneMapping:GL.renderer.toneMapping===old.tone}; return info;
    })()`);
    if(!idres.ok||!idres.pngBase64)throw new Error('ID render failed '+JSON.stringify({err:idres.err,restored:idres.restored}));
    await sleep(180); const shotAfter=await b.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false}); const bufAfter=Buffer.from(shotAfter.data,'base64');
    await b.ev(`window.__P(1,1000/60); 'ok'`); const post=await b.ev(`(()=>({t:+S.t.toFixed(6),mode:S.mode,wave:S.wave,hp:P.hp,errors:window.__QE.length}))()`);
    const tag='ruins_'+String.fromCharCode(97+idx); const normalFile=`${TAG}_${tag}_normal.png`, idFile=`${TAG}_${tag}_idmask.png`;
    fs.mkdirSync(OUT,{recursive:true}); fs.writeFileSync(path.join(OUT,normalFile),bufBefore); fs.writeFileSync(path.join(OUT,idFile),Buffer.from(idres.pngBase64,'base64'));
    const rec={frame:tag,file:normalFile,normalPng:pngInfo(bufBefore),idFile,idPng:pngInfo(Buffer.from(idres.pngBase64,'base64')),url,params:cfg,advanceFrames:advance,gpu:gpu.renderer,hardware:cls.hardware,state:before.state,post,timing:before.errs||[],pageErrors,consoleErrors,normalBeforeAfterIdentical:sha(bufBefore)===sha(bufAfter),normalAfterSha256:sha(bufAfter),idRender:{renderSize:idres.renderSize,sets:idres.sets,counts:idres.counts,fullFramePixels:idres.fullFramePixels,restored:idres.restored}};
    fs.writeFileSync(path.join(OUT,`${TAG}_${tag}_meta.json`),JSON.stringify(rec,null,2)+'\n'); console.log(tag,'normal',rec.normalPng.bytes,'id',rec.idPng.bytes,'state',JSON.stringify(rec.state),'idPixels',JSON.stringify(idres.fullFramePixels),'normalSame',rec.normalBeforeAfterIdentical,'restored',JSON.stringify(idres.restored),'errors',pageErrors.length+consoleErrors.length); return rec;
  }finally{await b.close();}
}
const results=[]; for(let i=0;i<ADV.length;i++)results.push(await cap(ADV[i],i));
const meta={schema:'tincan-v44-qa-idmask-capture-v1',generatedAt:new Date().toISOString(),tool:'tools/v44-qa-idmask.mjs',toolSha256:sha(fs.readFileSync(new URL(import.meta.url))),file:FILE,fileSha256:sha(fs.readFileSync(path.resolve(ROOT,FILE))),config:{...cfg,brickKeys,coolKeys,groundKeys},results}; fs.mkdirSync(OUT,{recursive:true}); fs.writeFileSync(path.join(OUT,'_run.json'),JSON.stringify(meta,null,2)+'\n'); console.log('wrote',path.relative(ROOT,path.join(OUT,'_run.json')),'frames',results.length);
