/* ---------- 音频（全合成，带混响总线） ---------- */
let AC=null, master=null, comp=null, wet=null, engine=null, NB=null;

function makeIR(){
  const dur = 0.85, n = Math.floor(AC.sampleRate*dur);
  const b = AC.createBuffer(2, n, AC.sampleRate);
  for(let ch=0; ch<2; ch++){
    const d = b.getChannelData(ch);
    for(let i=0;i<n;i++){
      const t = i/n;
      d[i] = (grnd()*2-1) * Math.pow(1-t, 2.8);
    }
  }
  return b;
}

function startEngine(){
  const g = AC.createGain(); g.gain.value = 0; g.connect(master);
  const src = AC.createBufferSource(); src.buffer = NB; src.loop = true;
  const lp = AC.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value = 170; lp.Q.value = 5;
  src.connect(lp); lp.connect(g); src.start();
  const o = AC.createOscillator(); o.type='sawtooth'; o.frequency.value = 40;
  const olp = AC.createBiquadFilter(); olp.type='lowpass'; olp.frequency.value = 220;
  const og = AC.createGain(); og.gain.value = 0.04;
  o.connect(olp); olp.connect(og); og.connect(g); o.start();
  engine = { g:g, o:o, lp:lp };
}

function initAudio(){
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch(e){ return; }

  comp = AC.createDynamicsCompressor();
  comp.threshold.value = -16; comp.knee.value = 22;
  comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.25;
  comp.connect(AC.destination);

  master = AC.createGain(); master.gain.value = OPT.vol;
  // 高频搁架：削掉刺耳的齿音，整体更圆润
  const eq = AC.createBiquadFilter(); eq.type='highshelf';
  eq.frequency.value = 3400; eq.gain.value = -6;
  master.connect(eq); eq.connect(comp);

  const conv = AC.createConvolver(); conv.buffer = makeIR();
  wet = AC.createGain(); wet.gain.value = 0.30;
  wet.connect(conv); conv.connect(master);

  const n = Math.floor(AC.sampleRate*0.8), b = AC.createBuffer(1,n,AC.sampleRate), d = b.getChannelData(0);
  for (let i=0;i<n;i++) d[i] = grnd()*2-1;
  NB = b;

  startEngine();
  startPad();
  startMusic();
}

/* 低频铺底和声：每波换根音，给背景加一层和声维度 */
let pad = null;
function startPad(){
  const g = AC.createGain(); g.gain.value = 0; g.connect(master);
  const lp = AC.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value = 380; lp.Q.value = 0.8;
  lp.connect(g);
  const o1 = AC.createOscillator(); o1.type='sawtooth'; o1.frequency.value = 55;
  const o2 = AC.createOscillator(); o2.type='sawtooth'; o2.frequency.value = 55.4;
  const g2 = AC.createGain(); g2.gain.value = 0.55;
  o1.connect(lp); o2.connect(g2); g2.connect(lp);
  o1.start(); o2.start();
  const lfo = AC.createOscillator(); lfo.type='sine'; lfo.frequency.value = 0.07;
  const lg = AC.createGain(); lg.gain.value = 150;
  lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
  pad = { g:g, o1:o1, o2:o2 };
}
function padRoot(f){ if(pad){ pad.o1.frequency.value = f; pad.o2.frequency.value = f*1.007; } }
function padLevel(v){ if(pad) pad.g.gain.value = v; }
const PENTA = [55, 61.74, 65.41, 73.42, 82.41];

/* ---------- 程序化背景音乐（WebAudio 合成，无资源文件） ----------
   分层：低频 bass pulse / 琶音 arp / kick & hat / BOSS 暗色层；
   强度随波次、敌人数、BOSS 阶段、低血量、连杀与受伤脉冲自适应。 */
let musicGain = null, musicState = null, musicEnergy = 0, musicHeat = 0;
const MUSIC_PENTA = [0, 3, 5, 7, 10, 12, 15, 17];
const MUSIC_DARK  = [0, 1, 5, 6, 8, 12, 13, 18];
function musicSetVolume(){
  if(musicGain) musicGain.gain.value = (OPT.music === undefined ? 0.55 : OPT.music) * 0.55;
}
function startMusic(){
  if(!AC) return;
  musicGain = AC.createGain();
  musicSetVolume();
  musicGain.connect(master);
  musicState = { step:0, acc:0, bpm:96, rootIdx:0, wave:-1 };
}
function musicKick(v){ musicHeat = Math.min(1.6, (musicHeat || 0) + (v || 0.2)); }

function musicNote(freq, dur, type, vol, when, cutoff){
  if(!AC || !musicState) return;
  const t0 = AC.currentTime + (when || 0.008);
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type || 'triangle';
  o.frequency.setValueAtTime(freq, t0);
  let node = o;
  if(cutoff){
    const f = AC.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.setValueAtTime(cutoff, t0); f.Q.value = 1.1;
    o.connect(f); node = f;
  }
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  node.connect(g); g.connect(musicGain);
  o.start(t0); o.stop(t0 + dur + 0.03);
}
function musicNoise(dur, vol, freq, q, when){
  if(!AC || !NB || !musicState) return;
  const t0 = AC.currentTime + (when || 0.008);
  const src = AC.createBufferSource(); src.buffer = NB; src.loop = true;
  const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1;
  const g = AC.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f); f.connect(g); g.connect(musicGain);
  src.start(t0); src.stop(t0 + dur + 0.03);
}
function musicKickDrum(when, vol){
  if(!AC || !musicState) return;
  const t0 = AC.currentTime + (when || 0.008);
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(148, t0);
  o.frequency.exponentialRampToValueAtTime(44, t0 + 0.12);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);
  o.connect(g); g.connect(musicGain);
  o.start(t0); o.stop(t0 + 0.2);
}
function musicPlayStep(step, lvl, dark, driving){
  const s16 = ((step % 16) + 16) % 16;
  const root = PENTA[musicState.rootIdx] || 55;
  const scale = dark ? MUSIC_DARK : MUSIC_PENTA;
  const arpRoot = root * 2;
  const v = 0.55 + lvl * 0.45;
  // bass pulse：每拍根音；高能量时加切分音
  if(s16 % 4 === 0 || (lvl > 0.62 && (s16 === 6 || s16 === 14))){
    musicNote(root, 0.24, 'triangle', (0.10 + 0.055*lvl) * v, 0.008, 260);
  }
  // 琶音：8 分音符，高能量时 16 分音符补音
  const arpOn = driving ? (s16 % 2 === 0 || lvl > 0.72) : (s16 % 4 === 0);
  if(arpOn){
    const seq = dark ? [0,2,1,4,3,5,4,6,5,3,2,4,1,2,3,0] : [0,2,4,1,5,3,6,2,4,5,3,7,4,2,5,1];
    const oct = (lvl > 0.78 && s16 % 4 === 2) ? 1 : 0;
    const semi = scale[seq[(s16 + (musicState.rootIdx||0)*3) % 16] % scale.length] + oct * 12;
    const freq = arpRoot * Math.pow(2, semi / 12);
    musicNote(freq, 0.15, lvl > 0.55 ? 'square' : 'triangle', (0.032 + 0.036*lvl) * v, 0.008, 950 + lvl*900);
  }
  if(!driving) return;
  // drums
  if(s16 % 8 === 0) musicKickDrum(0.008, (0.13 + 0.08*lvl) * v);
  else if(lvl > 0.68 && s16 === 10) musicKickDrum(0.008, (0.07 + 0.05*lvl) * v);
  if(s16 % 8 === 4 && lvl > 0.34) musicNoise(0.085, (0.035 + 0.035*lvl) * v, 1700, 0.9, 0.008);
  if(s16 % 2 === 1 && lvl > 0.3) musicNoise(0.032, (0.016 + 0.022*lvl) * v, 6200, 2.2, 0.008);
  // BOSS 暗色层：额外的锯齿低音/重拍
  if(dark){
    if(s16 % 8 === 2 || s16 % 8 === 7) musicNote((root * 0.5) * Math.pow(2, (s16 % 4 === 2 ? 0 : 1) / 12), 0.28, 'sawtooth', (0.055 + 0.035*lvl) * v, 0.008, 320);
    if(s16 % 16 === 12) musicKickDrum(0.008, (0.08 + 0.05*lvl) * v);
  }
}
function musicUpdate(dt){
  if(!AC || !musicState) return;
  const waveNow = (S.mode === 'play' || S.mode === 'over') ? (S.wave || 1) : 0;
  if(waveNow !== musicState.wave){
    musicState.wave = waveNow;
    musicState.rootIdx = Math.max(0, waveNow - 1) % PENTA.length;
  }
  const boss = enemies.find(e => e.type === 'boss');
  let target = 0.10;
  if(S.mode === 'play') target = 0.38 + Math.min(0.28, (S.wave || 1) * 0.01) + Math.min(0.16, enemies.length * 0.01);
  else if(S.mode === 'cards' || S.mode === 'between') target = 0.22;
  if(paused) target *= 0.32;
  if(tutorialStep >= 0) target *= 0.55;
  if(document.hidden) target = 0;
  if(boss){ target += 0.16; if(boss.phase2) target += 0.18; }
  if(P.hp <= 1 && S.mode === 'play') target += 0.18;
  if(S.combo > 1) target += Math.min(0.12, S.combo * 0.01);
  musicEnergy += (clamp(target, 0, 1.25) - musicEnergy) * Math.min(1, dt * 1.8);
  musicHeat *= Math.exp(-dt * 1.4);
  const lvl = clamp(musicEnergy + musicHeat * 0.35, 0, 1);
  const dark = !!boss || ((S.wave || 1) % 10 === 0 && S.mode === 'play');
  const wantBpm = clamp(90 + Math.min(22, (S.wave || 1) * 0.55) + lvl * 22 + (dark ? 8 : 0), 84, 162);
  musicState.bpm += (wantBpm - musicState.bpm) * Math.min(1, dt * 1.6);
  const stepDur = 60 / musicState.bpm / 4;
  musicState.acc += Math.min(dt, 0.12);
  let guard = 0;
  while(musicState.acc >= stepDur && guard++ < 4){
    musicState.acc -= stepDur;
    musicPlayStep(musicState.step++, lvl, dark, S.mode === 'play' && !paused && !document.hidden);
  }
}


function engineLevel(v){
  if (!engine) return;
  const k = clamp(v,0,1);
  engine.g.gain.value = 0.010 + k*0.055;
  engine.o.frequency.value = 38 + k*48;
  engine.lp.frequency.value = 150 + k*280;
}

function beep(f,dur,type,vol,to,send){
  if(!AC) return;
  const o=AC.createOscillator(), g=AC.createGain();
  o.type=type||'square'; o.frequency.setValueAtTime(f,AC.currentTime);
  if(to) o.frequency.exponentialRampToValueAtTime(Math.max(24,to), AC.currentTime+dur);
  g.gain.setValueAtTime(0.0001,AC.currentTime);
  g.gain.linearRampToValueAtTime(vol||0.18, AC.currentTime+0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime+dur);
  o.connect(g); g.connect(master); if(send&&wet) g.connect(wet);
  o.start(); o.stop(AC.currentTime+dur+0.03);
}
function nz(dur,vol,freq,q,send){
  if(!AC||!NB) return;
  const s=AC.createBufferSource(); s.buffer=NB;
  const f=AC.createBiquadFilter(); f.type='bandpass'; f.frequency.value=freq||900; f.Q.value=q||1;
  const g=AC.createGain();
  g.gain.setValueAtTime(vol||0.25, AC.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime+dur);
  s.connect(f); f.connect(g); g.connect(master); if(send&&wet) g.connect(wet);
  s.start(); s.stop(AC.currentTime+dur+0.03);
}

const SFX = {
  shoot(){
    beep(280,0.10,'triangle',0.075,105);
    nz(0.06,0.11,1500,1.1);
    nz(0.03,0.045,2400,1.4);
  },
  ping(){                       // 钢墙跳弹
    beep(1500,0.10,'triangle',0.050,900);
    nz(0.05,0.055,2400,3.5);
  },
  brick(){                      // 砖墙碎裂
    nz(0.13,0.15,820,0.8);
    nz(0.07,0.075,2100,2.2);
    beep(160,0.10,'triangle',0.055,75);
  },
  hit(){ beep(700,0.05,'triangle',0.055,1050); nz(0.04,0.06,2200,3); },
  kill(){
    nz(0.42,0.26,190,0.7,true);
    beep(72,0.40,'sawtooth',0.15,26,true);
    nz(0.10,0.13,1500,1);
  },
  hurt(){
    beep(150,0.32,'sawtooth',0.19,45);
    nz(0.26,0.17,420,0.9,true);
  },
  revive(){
    beep(240,0.45,'triangle',0.13,760,true);
    setTimeout(()=>beep(760,0.30,'triangle',0.09,1200), 90);
    nz(0.40,0.09,3200,1.2);
  },
  pick(){
    beep(700,0.06,'triangle',0.10,900);
    setTimeout(()=>beep(1050,0.08,'triangle',0.09,1350), 60);
    setTimeout(()=>beep(1400,0.10,'triangle',0.07,1750), 120);
  },
  wave(){
    beep(392,0.10,'square',0.075,523);
    setTimeout(()=>beep(523,0.12,'square',0.075,659),110);
    setTimeout(()=>beep(784,0.18,'square',0.065,784),230);
  },
  clear(){
    beep(523,0.13,'triangle',0.085);
    setTimeout(()=>beep(659,0.13,'triangle',0.080), 95);
    setTimeout(()=>beep(784,0.34,'triangle',0.070,null,true), 190);
  },
  combo(n){
    const f = 520 + Math.min(n,10)*72;
    beep(f,0.05,'triangle',0.055,f*1.5);
  },
  dash(){
    nz(0.16,0.075,1150,0.8);
    beep(430,0.13,'triangle',0.040,150);
    beep(110,0.11,'sine',0.045,58);
  },
  ui(){ beep(520,0.04,'square',0.055,720); }
};

