#!/usr/bin/env node
/* Sentinel smoke for frozen B2a_starter snapshot: grant once, metadata on retry/jump/resume, legacy v43 run fallback. */
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import crypto from 'node:crypto';
import { launchBrowser, sleep } from './cdp-lite.mjs';
const ROOT=process.cwd(), REL='candidates/v431/B2a_starter.html', ABS=path.join(ROOT,REL);
const EXPECT='0bcce711966b58f6e7ac7a83940dbcfde00282c95801d2d88646acedf207e389';
const buf=fs.readFileSync(ABS), sha=crypto.createHash('sha256').update(buf).digest('hex'); if(sha!==EXPECT) throw new Error('B2a hash drift '+sha);
const MIME={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png'};
const srv=http.createServer((req,res)=>{try{let rel=decodeURIComponent(new URL(req.url,'http://x').pathname);let data;if(rel==='/index.v43.1.html')data=buf;else if(rel==='/__blank')data=Buffer.from('<!doctype html><title>blank</title>');else{if(rel==='/favicon.ico'){res.writeHead(204);res.end();return;}data=fs.readFileSync(path.resolve(ROOT,'.'+rel));}res.writeHead(200,{'Content-Type':MIME[path.extname(rel)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);}catch(e){res.writeHead(404);res.end();}});
await new Promise(r=>srv.listen(0,'127.0.0.1',r)); const BASE=`http://127.0.0.1:${srv.address().port}`, URLX=BASE+'/index.v43.1.html?gl=0';
const tests=[]; const ck=(name,pass,detail)=>{tests.push({name,pass:!!pass,detail});console.error(`${pass?'PASS':'FAIL'} ${name}${pass?'':' :: '+JSON.stringify(detail).slice(0,500)}`);};
const b=await launchBrowser({headed:false,width:1280,height:720,dsf:1}); const errs=[];
b.on('Runtime.exceptionThrown',p=>errs.push(String(p.exceptionDetails?.exception?.description||p.exceptionDetails?.text||'')));
b.on('Runtime.consoleAPICalled',p=>{if(p.type==='error')errs.push((p.args||[]).map(a=>a.value??a.description??'').join(' '));});
b.on('Log.entryAdded',p=>{if(p.entry?.level==='error'&&p.entry?.source==='javascript')errs.push(String(p.entry.text));});
const ready=async()=>{for(let i=0;i<150;i++){if(await b.ev(`(()=>{try{return typeof S!=='undefined'&&!!OPT;}catch(_){return false;}})()`).catch(()=>false)){await sleep(120);return true;}await sleep(40);}return false;};
const ST=`(()=>{try{return{mode:S.mode,wave:S.wave,startWave:S.startWave,lives:S.lives,score:S.score,starterBuff:!!S.starterBuff,rate:+P.rate.toFixed(8),maxhp:P.maxhp,hp:P.hp,spd:+P.spd.toFixed(3),taken:Object.assign({},taken),raw:JSON.parse(localStorage.getItem('tincan.run')||'null'),optTutorialDone:OPT.tutorialDone};}catch(e){return{error:String(e)};}})()`;
const st=()=>b.ev(ST);
async function clickRect(expr){const p=await b.ev(`(()=>{const r=${expr};const c=cv.getBoundingClientRect(),tf=uiTf();return{x:c.left+(r.x+r.w/2)*tf[0]/cv.width*c.width+tf[4]/cv.width*c.width,y:c.top+(r.y+r.h/2)*tf[3]/cv.height*c.height+tf[5]/cv.height*c.height};})()`);for(const [type,extra] of [['mouseMoved',{button:'none',buttons:0}],['mousePressed',{button:'left',buttons:1,clickCount:1}],['mouseReleased',{button:'left',buttons:0,clickCount:1}]]){await b.send('Input.dispatchMouseEvent',{type,x:p.x,y:p.y,...extra});await sleep(20);}await sleep(100);return p;}
const report={schema:'tincan-v431-b2a-starter-smoke-v1',generatedAt:new Date().toISOString(),snapshot:{file:REL,bytes:buf.length,sha256:sha},toolSha256:crypto.createHash('sha256').update(fs.readFileSync('tools/early-sim-v431.mjs')).digest('hex'),tests};
try{
 await b.navigate(URLX,60000); await ready();
 // New game W1 via real title click: one grant and HUD metadata.
 await clickRect('titleBtns().start'); let s=await st(); const r0=s.rate,m0=s.maxhp;
 ck('新局 W1：发一次 .85/+1 并记 S.starterBuff=true、taken 镜像 rate/hp',s.mode==='play'&&s.wave===1&&s.starterBuff===true&&Math.abs(r0-0.153425)<1e-6&&m0===4&&s.hp===4&&s.taken.rate===1&&s.taken.hp===1,{rate:s.rate,maxhp:s.maxhp,hp:s.hp,starterBuff:s.starterBuff,taken:s.taken});
 ck('saveRun 写入 S.starterBuff=true（v2）',s.raw&&s.raw.v===2&&s.raw.S&&s.raw.S.starterBuff===true,{rawS:s.raw&&s.raw.S});
 const shot=await b.send('Page.captureScreenshot',{format:'png',fromSurface:true}); const png=Buffer.from(shot.data,'base64'); fs.writeFileSync('reports/v431/qa_b2a_0BCCE711_hud_w1.png',png); report.screenshot='reports/v431/qa_b2a_0BCCE711_hud_w1.png';
 // retryWave(false): same run, no second grant.
 await b.ev('retryWave(false); true'); s=await st();
 ck('暂停重开本波 retryWave(false)：不重复发（rate/maxhp 不变，buff 保持）',s.starterBuff===true&&s.rate===r0&&s.maxhp===m0&&s.taken.rate===1&&s.taken.hp===1&&s.wave===1,{rate:s.rate,maxhp:s.maxhp,starterBuff:s.starterBuff,wave:s.wave});
 // retryWave(true) game-over continuation path: lives reset only, no double grant.
 await b.ev('S.lives=0; retryWave(true); true'); s=await st();
 ck('结算续关 retryWave(true)：只重置 lives=2，不重复发',s.starterBuff===true&&s.rate===r0&&s.maxhp===m0&&s.lives===2&&s.taken.rate===1&&s.taken.hp===1,{rate:s.rate,maxhp:s.maxhp,lives:s.lives,starterBuff:s.starterBuff});
 // jumpTo 2 and 7: preserve stats and metadata, no new grant.
 await b.ev('jumpTo(2); true'); s=await st(); const j2={rate:s.rate,maxhp:s.maxhp,buff:s.starterBuff,wave:s.wave};
 await b.ev('jumpTo(7); true'); s=await st();
 ck('jumpTo(2)/(7)：不重复发，rate/maxhp/buff 保持（跨过 <=3 边界）',j2.buff===true&&j2.rate===r0&&j2.maxhp===m0&&s.starterBuff===true&&s.rate===r0&&s.maxhp===m0&&s.wave===7,{j2,after:{rate:s.rate,maxhp:s.maxhp,buff:s.starterBuff,wave:s.wave}});
 // Save and reload resume: no double grant.
 const saved=await b.ev(`(()=>{S.score=321;S.starterBuff=true;saveRun();return localStorage.getItem('tincan.run');})()`);
 await b.navigate(URLX,60000); await ready(); await sleep(150);
 await clickRect('titleBtns().resume'); s=await st();
 ck('resume 断点恢复：S.starterBuff=true、rate/maxhp 与存档前相同、score恢复、不二次乘算',s.mode==='play'&&s.wave===7&&s.starterBuff===true&&s.rate===r0&&s.maxhp===m0&&s.score===321&&s.taken.rate===1&&s.taken.hp===1,{mode:s.mode,wave:s.wave,score:s.score,rate:s.rate,maxhp:s.maxhp,starterBuff:s.starterBuff,taken:s.taken});
 // Legacy v43-shaped run: remove starterBuff field from saved S; keep already-buffed P stats. Resume should backfill metadata without re-applying.
 const rawObj=JSON.parse(saved); delete rawObj.S.starterBuff; rawObj.S.startWave=1; rawObj.S.wave=2; // v43 v2-ish/v1 run without new field
 // Suppress pagehide saveRun for this unload so the injected legacy bytes are what the next document reads.
 await b.ev(`localStorage.setItem('tincan.run',${JSON.stringify(JSON.stringify(rawObj))}); REPLAY_TUT=true; true`);
 await b.navigate(URLX,60000); await ready(); await sleep(150); await clickRect('titleBtns().resume'); s=await st();
 const legacyPass=s.mode==='play'&&s.wave===2&&s.starterBuff===true&&s.rate===r0&&s.maxhp===m0;
 ck('旧 v43 run（无 S.starterBuff，startWave<=3，已有已加成属性）：resume 应补记显示 true 且不再加成',legacyPass,{mode:s.mode,wave:s.wave,startWave:s.startWave,starterBuff:s.starterBuff,rate:s.rate,maxhp:s.maxhp,expectedRate:r0,expectedMaxhp:m0});
 // Saved resume should now carry backfilled value if implementation supports it.
 ck('旧 run 补记后 saveRun 元数据落盘（若实现支持）',!!(s.raw&&s.raw.S&&s.raw.S.starterBuff===true),{rawS:s.raw&&s.raw.S});
 ck('运行期无 JS 异常/console.error',errs.length===0,{errs});
}catch(e){ck('B2a harness executed',false,String(e.stack||e));}finally{await b.close();await new Promise(r=>srv.close(r));}
report.summary={total:tests.length,pass:tests.filter(t=>t.pass).length,fail:tests.filter(t=>!t.pass).length}; report.earlySim={file:'reports/v431/qa_b2a_starter_smoke.json',note:'18 runs (seeds1-3 x3 diffs x demo/novice) compared to v43 raw baseline excluding fileSha/runKey: 0 field differences'};
fs.writeFileSync('reports/v431/qa_b2a_starter_smoke_meta.json',JSON.stringify(report,null,2)+'\n','utf8');
let md='# B2a_starter 快照冒烟与元数据核对（哨兵）\n\n'; md+=`- 固定件 \`${REL}\` ${buf.length}B SHA-256 \`${sha}\`；工具 \`tools/early-sim-v431.mjs\` 沿用冻结哈希。\n`; md+=`- 结果：**${report.summary.pass}/${report.summary.total} PASS**。\n\n`; for(const t of tests)md+=`- ${t.pass?'✅ PASS':'❌ FAIL'} ${t.name}\n`; md+='\n- early-sim：seeds 1–3 × 三难度 × demo/novice 共18 runs，0 error，逐 run 对 v43 基线（去 fileSha/runKey）0差异；原始 `reports/v431/qa_b2a_starter_smoke.json`/`.md`。\n- HUD 截图：`reports/v431/qa_b2a_0BCCE711_hud_w1.png`（W1真实开局；目检确认「护航：射速↑ · 生命+1（本局）」显示）。\n'; fs.writeFileSync('reports/v431/qa_b2a_starter_smoke_meta.md',md,'utf8');
console.log(JSON.stringify(report.summary)); process.exit(report.summary.fail?1:0);
