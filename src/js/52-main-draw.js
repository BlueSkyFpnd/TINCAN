/* ---------- 主绘制 ---------- */
function draw(){
  /* 只有「游戏进行中、未暂停、非触摸、非竖屏」才隐藏系统指针（改由准星代替）；
     菜单、暂停、选卡、结算等界面必须显示真实鼠标光标，否则点不准按钮。 */
  const hideCursor = (S.mode==='play' && !paused && !touchMode && !PORTRAIT && tutorialStep < 0);
  const wantCursor = hideCursor ? 'none' : 'default';
  if(cv.style.cursor !== wantCursor) cv.style.cursor = wantCursor;

  const GLMODE = RENDER_GL && !!GL;
  if(GLMODE && GL.canvas.style.display !== 'block') GL.canvas.style.display = 'block';
  ctx.setTransform(1,0,0,1,0,0);
  if(GLMODE) ctx.clearRect(0,0,cv.width,cv.height);
  else { ctx.fillStyle='#0a0810'; ctx.fillRect(0,0,cv.width,cv.height); }
  ctx.setTransform.apply(ctx, uiTf());

  if(PORTRAIT){ drawRotateHint(); return; }
  if(typeof v481GuideTick==='function') v481GuideTick();
  if(S.mode==='title'){ drawTitle(); if(v46Panel) drawV46Panel(); if(v48Modal) v48DrawModal(); if(paused) drawPause(); if(v46Toasts.length) drawV46Toasts(); if(typeof v481DrawPadFocus==='function') v481DrawPadFocus(); overlay(); return; }   // v47：标题界面也绘制 toast（Heat 解锁 / 军械库购买）；v48：模式面板/挑战码浮层画在 v46Panel 之上；v48.1：手柄焦点环
  if(S.mode==='garage'){ drawGarage(); if(paused) drawPause(); if(typeof v481DrawPadFocus==='function') v481DrawPadFocus(); overlay(); return; }

  if(GLMODE){
    glRenderWorld();
  } else {
  ctx.save();
  ctx.setTransform.apply(ctx, worldTf());

  const vb = viewBounds();
  const gx0 = Math.max(0, Math.floor(vb.x0/T)-1), gx1 = Math.min(GW-1, Math.ceil(vb.x1/T)+1);
  const gy0 = Math.max(0, Math.floor(vb.y0/T)-1), gy1 = Math.min(GH-1, Math.ceil(vb.y1/T)+1);

  // 1) 地面层（z=0，已被 worldTf 压扁）
  drawFloor();
  drawDecals();
  for(let gy=gy0;gy<=gy1;gy++) for(let gx=gx0;gx<=gx1;gx++){
    if(tileVisible(gx, gy, 12) && grid[gy*GW+gx]===WATER) drawWater(gx*T, gy*T, gx, gy);
  }

  // 1.5) 墙体投影（先于墙与实体，落在地面上）
  drawWallShadows(gx0, gx1, gy0, gy1);

  // 2) 贴地投影
  drawShadows();

  // 3) 深度排序：墙 + 敌人 + 玩家（近的 y 更大，后画）
  const dl = [];
  for(let gy=gy0;gy<=gy1;gy++) for(let gx=gx0;gx<=gx1;gx++){
    const t = grid[gy*GW+gx];
    if((t===BRICK || t===STEEL) && tileVisible(gx, gy, 45)) dl.push({ d: gy*T + T, k: 1, gx: gx, gy: gy });
  }
  for(const e of enemies){
    if(e.spawn > 0 || v47BossHidden(e)) continue;   // v47.1：潜鳄下潜期间不进入 2D 深度排序（不可见）
    dl.push({ d: e.y + 13*(e.size||1), k: 2, e: e });
  }
  if(S.mode!=='over' || P.hp>0) dl.push({ d: P.y + 13, k: 3 });
  dl.sort((a,b) => (COS_T >= 0 ? (a.d - b.d) : (b.d - a.d)));   // v49.1：俯仰 >90° 后纵深方向反转，近大远小的画家顺序反向

  for(const it of dl){
    if(it.k === 1) drawWall3(it.gx, it.gy);
    else if(it.k === 2) drawEnemy3(it.e);
    else drawPlayer3();
  }

  // 4) 敌人出现预警环
  for(const e of enemies){
    if(e.spawn>0){
      const k = 1 - e.spawn/0.85;
      const rr = 32*(1-k)+12;
      // P1-9：2D 回退预警环与 GL 叠加层同口径（填充 15% + 暗描边 + 警示色环 + 亮芯，闪烁下限 0.86）
      const lwm = Math.max(4.2, 1.9 * ZS) / ZS;
      ctx.save();
      ctx.fillStyle = cbAlertFill(0.15);
      ctx.beginPath(); ctx.ellipse(e.x, e.y, rr, rr*COS_TA, 0, 0, TAU); ctx.fill();
      ctx.globalAlpha = OPT.reduceFlash ? 0.93 : (0.86 + 0.14 * Math.abs(Math.sin(S.t*22)));
      ctx.strokeStyle = 'rgba(5,7,9,0.92)'; ctx.lineWidth = lwm + 3.6 / ZS; ctx.stroke();
      ctx.strokeStyle = ART.tok.enemyAlert; ctx.lineWidth = lwm; ctx.stroke();
      ctx.strokeStyle = ART.tok.alertHot || '#FFFFFF'; ctx.lineWidth = Math.max(2.2, lwm * 0.62 * ZS) / ZS; ctx.stroke();
      ctx.restore();
    }
  }

  // 5) 弹丸与残影
  drawBullets3();
  drawGhosts3();
  drawEnemyTelegraphs();

  // 6) 草覆盖层（保留「草遮坦克」的原设计）
  drawTiles('over');

  // 7) 主题色调
  {
    const th2 = TH(S.theme);
    const z2 = clamp(OPT.zoom||1,1,2.2);
    const amt = (OPT.themeAmt===undefined) ? 1 : OPT.themeAmt;
    if(amt > 0.001){
      const tc = th2.tint;
      ctx.fillStyle = 'rgba('+tc[0]+','+tc[1]+','+tc[2]+','+Math.min(0.5, tc[3]*amt).toFixed(3)+')';
      ctx.fillRect(vb.x0-2, vb.y0-2, vb.w+4, vb.h+4);
    }
    const wm = (OPT.warm===undefined) ? 0.65 : OPT.warm;
    if(wm > 0.52){
      ctx.fillStyle = 'rgba(255,150,60,' + ((wm-0.52)*0.36).toFixed(3) + ')';
      ctx.fillRect(vb.x0-2, vb.y0-2, vb.w+4, vb.h+4);
    } else if(wm < 0.48){
      ctx.fillStyle = 'rgba(90,150,255,' + ((0.48-wm)*0.34).toFixed(3) + ')';
      ctx.fillRect(vb.x0-2, vb.y0-2, vb.w+4, vb.h+4);
    }
  }

  // 8) 灯光、粒子、辉光
  drawLights();
  drawParticles();
  drawGlow();

  ctx.restore();
  }

  // 9) 景深雾 + 主题方向光（屏幕空间，盖在世界之上、HUD 之下）
  drawAtmosphere();
  if(GLMODE) drawGLOverlay2D();   // GL：粒子/灯光/血条/预警画在雾层之上，避免被 atmoCv 盖住
  drawScreenFx();                 // 屏幕滤镜（扫描线/暗角）只作用于世界层：UI/HUD 不参与后处理（art_directions §0.3）

  ctx.setTransform.apply(ctx, uiTf());
  drawWeather();
  drawAmbientEvents();
  for(const p of pops){
    const a = clamp(p.life/p.max,0,1);
    const dv = projectDevice(p.x, p.y, 26);
    ctx.save();
    ctx.setTransform(ZS, 0, 0, ZS, dv.x, dv.y);
    ctx.globalAlpha = a;
    txt(p.txt, 0, 0, 18, p.col, 'center');
    ctx.restore();
  }
  drawHUD();
  drawSticks();
  drawCamGesture();
  drawTutCoach();
  drawHintNow();

  if(S.mode==='cards')   drawCards();
  if(S.mode==='between') drawBetween();
  if(S.mode==='over')    drawOver();
  if(S.mode==='over' && typeof v481DrawOverCardBtn==='function') v481DrawOverCardBtn();
  if(paused) drawPause();
  if(tutorialStep >= 0) drawTutorial();

  if(S.mode==='play' && !paused && tutorialStep < 0) drawReticle();
  drawV46Toasts();                 // v46：成就解锁轻提示（画在结算/遮罩之上、最顶层 UI）
  if(typeof v491DrawCamHud==='function') v491DrawCamHud();   // v49.1：自由视角 HUD（对局内相机交互时短暂显示）
  if(typeof v481DrawPadFocus==='function') v481DrawPadFocus();
  overlay();
}

let atmoCv = null, atmoKey = '';
function buildAtmosphere(){
  const th = TH(S.theme);
  const amt = (OPT.themeAmt===undefined) ? 1 : OPT.themeAmt;
  const key = ART_KEY + '|' + th.n + '|' + amt.toFixed(2) + '|' + cv.width + 'x' + cv.height;
  if(atmoCv && atmoKey === key) return;
  atmoKey = key;
  atmoCv = document.createElement('canvas');
  atmoCv.width = Math.max(1, Math.ceil(cv.width/2));
  atmoCv.height = Math.max(1, Math.ceil(cv.height/2));
  const g = atmoCv.getContext('2d');
  const w2 = atmoCv.width, h2 = atmoCv.height;
  // 远处（屏幕上方）沉入主题雾色，近处保持通透
  const fog = th.fogRgb || [24, 16, 24];
  const topA = ART.atmoTop, botA = ART.atmoBottom;
  const fg = g.createLinearGradient(0, 0, 0, h2);
  fg.addColorStop(0,    rgbCss(fog, topA));
  fg.addColorStop(0.38, rgbCss(fog, topA * 0.33));
  fg.addColorStop(0.72, rgbCss(fog, topA * 0.05));
  fg.addColorStop(1,    rgbCss(fog, 0));
  g.fillStyle = fg;
  g.fillRect(0, 0, w2, h2);
  // 主题方向光：左上主题色高光、右下轻微压暗
  if(amt > 0.001){
    const lt = ART.light.atmoLight || [255,200,140];
    const la = ART.light.atmoLightAmt;
    const lg = g.createLinearGradient(0, 0, w2, h2);
    lg.addColorStop(0,    rgbCss(lt, la * amt));
    lg.addColorStop(0.52, rgbCss(lt, la * 0.28 * amt));
    lg.addColorStop(1,    'rgba(0,0,0,'+(botA*amt).toFixed(3)+')');
    g.fillStyle = lg;
    g.fillRect(0, 0, w2, h2);
  }
}
function drawAtmosphere(){
  if((OPT.perf | 0) < 2) return;
  buildAtmosphere();
  ctx.save();
  ctx.setTransform(1,0,0,1,0,0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(atmoCv, 0, 0, cv.width, cv.height);
  // 胶片颗粒（C 方向）：随机像素噪声铺在 3D 世界之上、UI 之下
  // P1b-6：颗粒单源化——H 管线在 GL 合成内出颗粒（仅高档）；2D 颗粒只在 H 未启用（回退 L）且高档时铺
  const _hOn = GL && GL.hdr && GL.hdr.enabled && !GL.hdr.forcedOff && (OPT.perf | 0) >= 1;
  if(GL && GL.grainCv && ART.post.grain > 0 && !_hOn && (OPT.perf | 0) >= 2){
    const pat = ctx.createPattern(GL.grainCv, 'repeat');
    if(pat){
      ctx.globalAlpha = Math.min(0.4, ART.post.grain * 4);
      ctx.fillStyle = pat; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}
