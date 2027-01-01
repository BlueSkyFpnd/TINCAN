function glEnsureTextures(){
  if(!GL) return;
  const th = TH(S.theme), A = ART, Tk = A.tok;
  // 材质参数（画风 token）
  GL.floorMat.metalness = A.mat.floor.metal; GL.floorMat.roughness = A.mat.floor.rough; GL.floorMat.envMapIntensity = A.mat.floor.env;
  GL.wallBrickMat.metalness = A.mat.brick.metal; GL.wallBrickMat.roughness = A.mat.brick.rough; GL.wallBrickMat.envMapIntensity = A.mat.brick.env;
  GL.wallSteelMat.metalness = A.mat.steel.metal; GL.wallSteelMat.roughness = A.mat.steel.rough; GL.wallSteelMat.envMapIntensity = A.mat.steel.env;
  // 水面 uniform
  {
    const wu = GL.waterMat.uniforms;
    const setW = (u, hex) => { const q = hexRgb(hex); u.value.set(q[0]/255, q[1]/255, q[2]/255); };
    setW(wu.uDeep, Tk.waterDeep); setW(wu.uShallow, Tk.waterShallow); setW(wu.uGlint, Tk.waterGlint);
    wu.uReflMul.value = A.water.reflMul; wu.uWave.value = A.water.wave; wu.uGlintAmt.value = A.water.glint;
    setW(wu.uHi, th.waterHi || '#E8B27E'); wu.uHiAmt.value = th.waterHiAmt || 0.06;   // WA3：主题波峰高光（低饱和、≤0.08）
  }
  if(!GL.tankTexSet){
    GL.tankTexSet = buildTankTexSet();
    GL.tankWearTex = GL.tankTexSet.color;     // 兼容旧引用
  }
  if(!GL.treadTex){
    const tt = new THREE.CanvasTexture(GL.treadCanvas);
    tt.wrapS = THREE.RepeatWrapping; tt.wrapT = THREE.RepeatWrapping;
    tt.magFilter = THREE.LinearFilter; tt.minFilter = THREE.LinearFilter;
    GL.treadTex = tt;
  }
  if(!GL.grainCv && A.post.grain > 0) GL.grainCv = buildGrainCanvas();
  // 地面（F1/F2：换波/换主题时重建烘焙底色 + 平铺细节 + W3 装饰）
  /* v46 perf P0：地面烘焙签名改用波次代次 S.wave，碎砖不再触发整图重烘焙（原先同一帧内 O(n²) 装饰重排放大 125–270ms 长帧）；被毁砖块的 5px 墙根 AO 残留至本波结束，A/B 实测最大 Δ9/255、肉眼不可见 */
  /* v46.1 perf P2：删除每帧无用的 gridH 哈希循环；重建时地面静态底/细节贴图改走缓存（见 buildArtFloorCanvas / GL.floorDetailCache），仅本波 AO/潮痕重画 */
  const floorSig = W + 'x' + H + '|' + S.theme + '|' + ART_KEY + '|' + (floorCells ? floorCells.length : 0) + '|' + 'wave' + S.wave;
  if(GL.floorSig !== floorSig){
    GL.floorSig = floorSig;
    const _hadFloorMap = !!GL.floorTex;
    const c = buildArtFloorCanvas(th);
    if(GL.floorTex) GL.floorTex.dispose();
    GL.floorTex = new THREE.CanvasTexture(c);
    GL.floorTex.magFilter = THREE.LinearFilter; GL.floorTex.minFilter = THREE.LinearMipmapLinearFilter;
    GL.floorTex.anisotropy = 4;
    GL.floorMat.map = GL.floorTex;
    if(!_hadFloorMap) GL.floorMat.needsUpdate = true;   // 首次挂 map 需重编 shader（USE_MAP）；之后只换贴图对象，uniform 自动更新，无需逐波 needsUpdate
    // F2 平铺细节贴图（1 张 = 120 世界 px = 4 格；乘在烘焙底色上）——纯主题相关，按 theme|ART_KEY 缓存 CanvasTexture 复用，不再逐波 new/dispose/重编
    GL.floorDetailCache = GL.floorDetailCache || {};
    const _dkey = (S.theme | 0) + '|' + ART_KEY;
    let _dtex = GL.floorDetailCache[_dkey];
    if(!_dtex){
      _dtex = new THREE.CanvasTexture(buildFloorDetailCanvas(S.theme | 0));
      _dtex.wrapS = THREE.RepeatWrapping; _dtex.wrapT = THREE.RepeatWrapping;
      _dtex.magFilter = THREE.LinearFilter; _dtex.minFilter = THREE.LinearMipmapLinearFilter;
      _dtex.anisotropy = 4;
      GL.floorDetailCache[_dkey] = _dtex;
    }
    GL.floorDetailTex = _dtex;
    if(GL.floorMat.userData.detail){ GL.floorMat.userData.detail.t.value = GL.floorDetailTex; GL.floorMat.userData.detail.rep.value.set(W / 120, H / 120); }
    if(!GL.wallRustMat.map) { GL.wallRustMat.map = buildRustBandTex(); GL.wallRustMat.needsUpdate = true; }
    glBuildDeco(S.theme | 0);
    GL.floorMat.color.setRGB((OPT.perf | 0) === 0 ? 1.5 : 1.0, (OPT.perf | 0) === 0 ? 1.5 : 1.0, (OPT.perf | 0) === 0 ? 1.5 : 1.0);
    GL.baseMat.color.set(th.base); GL.scene.background.set(th.base);
    if(GL.scene.fog) GL.scene.fog.color.set(th.base);   // v49.2：轻雾随主题
    GL.floorMesh.scale.set(W, H, 1); GL.baseMesh.scale.set(W+700, H+700, 1);
    if(GL.boardLayout) GL.boardLayout();   // v49.2：看板厚度/底面/远景贴图 repeat 随 W,H 布局
    GL.floorMesh.visible = true;
  }
  /* v46.1 perf P1/P2：首次进入 glEnsureTextures 后，一次性预热其余主题的静态底/细节贴图（见 _prewarmThemeCaches；仅 forge 画风） */
  if(!GL.themeCachesWarmed){
    GL.themeCachesWarmed = true;
    if(ART_KEY === 'forge') _prewarmThemeCaches();
  }
  // 焦痕（M5：Standard + polygonOffset，随光照不再自发光）
  if(!GL.decalsMesh && scorchSprite){
    const dg = new THREE.PlaneGeometry(1,1); dg.rotateX(-Math.PI/2);
    const dt = new THREE.CanvasTexture(scorchSprite);
    GL.decalMat = new THREE.MeshStandardMaterial({ map:dt, transparent:true, depthWrite:false, opacity:0.92, color:new THREE.Color(ART.scorch),
      roughness:1.0, metalness:0.0, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1 });
    GL.decalsMesh = new THREE.InstancedMesh(dg, GL.decalMat, 160);
    GL.decalsMesh.frustumCulled = false; GL.decalsMesh.count = 0; GL.decalsMesh.renderOrder = 1;
    GL.scene.add(GL.decalsMesh);
  } else if(GL.decalMat){ GL.decalMat.color.set(ART.scorch); }
  // 墙体材质贴图（W1/W2：256² 颜色+法线+粗糙度图集，2×2 四变体；钢墙另出能量缝图集）
  if(GL.wallTexSig !== ART_KEY){
    GL.wallTexSig = ART_KEY;
    for(const m of [GL.wallBrickMat, GL.wallSteelMat, GL.wallSteelGlowMat]){
      if(!m) continue;
      if(m.map) m.map.dispose();
      if(m.bumpMap) m.bumpMap.dispose();
      if(m.normalMap) m.normalMap.dispose();
      if(m.roughnessMap) m.roughnessMap.dispose();
      if(m.emissiveMap && m.emissiveMap !== GL.seamAtlas) m.emissiveMap.dispose();
    }
    const b = buildArtWallAtlas('brick'), s = buildArtWallAtlas('steel');
    GL.wallTexB = b; GL.wallTexS = s;
    if(GL.seamAtlas) GL.seamAtlas.dispose();
    GL.seamAtlas = buildSeamAtlas();
    GL.wallBrickMat.map = b.map; GL.wallBrickMat.normalMap = b.normal || null; GL.wallBrickMat.roughnessMap = b.rough || null;
    GL.wallSteelMat.map = s.map; GL.wallSteelMat.normalMap = s.normal || null; GL.wallSteelMat.roughnessMap = s.rough || null;
    GL.wallBrickMat.normalScale.set(0.6, 0.6); GL.wallSteelMat.normalScale.set(0.6, 0.6);
    GL.wallBrickMat.needsUpdate = true; GL.wallSteelMat.needsUpdate = true;
    if(GL.wallSteelGlowMat){
      GL.wallSteelGlowMat.map = s.map; GL.wallSteelGlowMat.normalMap = s.normal || null; GL.wallSteelGlowMat.roughnessMap = s.rough || null;
      // P0-1：琥珀能量色（×1.1 线性、强度 1.15），不用纯白；qlt=0 无 Bloom 下仍是暖橙
      GL.wallSteelGlowMat.emissiveMap = GL.seamAtlas;
      GL.wallSteelGlowMat.emissive.set(ART.tok.energy); GL.wallSteelGlowMat.emissive.multiplyScalar(1.1);
      GL.wallSteelGlowMat.emissiveIntensity = 1.15;
      GL.wallSteelGlowMat.normalScale.set(0.6, 0.6);
      GL.wallSteelGlowMat.needsUpdate = true;
    }
  }
  // 画质档：qlt=0 走无贴图/无环境球的省电路径（M2/M6）
  {
    const q = OPT.perf | 0, low = q === 0;
    const qs = q + '|' + ART_KEY;
    if(GL.qSig !== qs){
      GL.qSig = qs;
      GL.scene.environment = low ? null : GL.artEnv;
      for(const m of [GL.wallBrickMat, GL.wallSteelMat, GL.wallSteelGlowMat]){
        if(!m) continue;
        m.map = low ? null : (m === GL.wallBrickMat ? GL.wallTexB.map : GL.wallTexS.map);
        m.normalMap = low ? null : ((m === GL.wallBrickMat ? GL.wallTexB.normal : GL.wallTexS.normal) || null);
        m.roughnessMap = low ? null : ((m === GL.wallBrickMat ? GL.wallTexB.rough : GL.wallTexS.rough) || null);
        m.bumpMap = null;
        m.needsUpdate = true;
      }
      GL.wallBrickMat.color.set(low ? Tk.brickFace : '#ffffff');
      GL.wallSteelMat.color.set(low ? Tk.steelFace : '#ffffff');
      // qlt=0 可读性（哨兵 Gate2 FAIL 项）：低档保留烘焙地面贴图（含格块/主题细节）而不是压成最暗的 th.base；
      // 墙面/坦克仍走无贴图纯色路径（省显存）
      GL.floorMat.map = GL.floorTex;
      // qlt=0 无环境球/无 Bloom：地面烘焙图再乘 1.5 提亮（低画质下仍保持 mean L* 22–30 / 地面 20–32）
      if(low) GL.floorMat.color.setRGB(1.5, 1.5, 1.5); else GL.floorMat.color.setRGB(1.0, 1.0, 1.0);
      GL.floorMat.needsUpdate = true;
    }
  }
}
function glUpdateCamera(){
  if(!GL) return;
  const cam = GL.camera;
  const z = clamp(OPT.zoom || 1, 1.0, 2.2);
  const vw = W / z, vh = H / z;
  const cx = vx0 + vw/2 - W/2;
  const cz = vy0 + vh/2 - H/2;
  cam.left = -cv.width / (2*ZS); cam.right = cv.width / (2*ZS);
  cam.top = cv.height / (2*ZS); cam.bottom = -cv.height / (2*ZS);
  cam.near = 1; cam.far = 4600;
  const D = 1800;
  /* v49.1 俯仰 360°：相机沿过目标点的垂直大圆绕行（0°=正上方，90°/270°=贴地平线，180°=正下方），
     up 取轨道切向的连续延拓（不再固定 (0,1,0)），全程无 lookAt 退化、过顶不翻滚。 */
  const tilt = TILT;
  cam.position.set(cx + Math.sin(YAW) * Math.sin(tilt) * D, Math.cos(tilt) * D, cz + Math.cos(YAW) * Math.sin(tilt) * D);
  const cs = Math.cos(tilt), sn = Math.sin(tilt);
  cam.up.set(-cs * Math.sin(YAW), sn, -cs * Math.cos(YAW));
  cam.lookAt(cx, 0, cz);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
}

function glProjectDevice(gx, gy, z){
  if(!GL) return { x:0, y:0 };
  const v = GL.v3.set(gx - W/2, z || 0, gy - H/2).project(GL.camera);
  return { x:(v.x*0.5 + 0.5) * cv.width, y:(-v.y*0.5 + 0.5) * cv.height };
}
function glToWorld(cx, cy){
  if(!GL) return { x:0, y:0 };
  glUpdateCamera();
  const d = ptToPx(cx, cy);
  GL.ndc.set((d.x / cv.width) * 2 - 1, -((d.y / cv.height) * 2 - 1));
  GL.ray.setFromCamera(GL.ndc, GL.camera);
  const dir = GL.ray.ray.direction;
  const last = GL.lastAim || (GL.lastAim = { x:W/2, y:H/2 });
  /* v49.1.1：近地平线/相机位于板面附近（|cosT|<0.08 或射线不朝下）时，射线与 y=0 近乎平行，交点会爆到极远或打不到 → 回退上次有效瞄准点 */
  if(Math.abs(COS_T) < 0.08 || !(dir.y < -0.06)) return { x:last.x, y:last.y };
  const hit = GL.v3.set(0,0,0);
  if(GL.ray.ray.intersectPlane(GL.plane, hit)){
    const wx = hit.x + W/2, wy = hit.z + H/2;
    if(isFinite(wx) && isFinite(wy)){ last.x = wx; last.y = wy; return { x:wx, y:wy }; }
  }
  return { x:last.x, y:last.y };
}

function glUpdateDecals(){
  if(!GL.decalsMesh) return;
  const dummy = GL.dummy; let n = 0;
  for(const d of decals){
    if(n >= 150) break;
    dummy.position.set(d.x - W/2, 0.075, d.y - H/2);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(d.r * 2, 1, d.r * 2);
    dummy.updateMatrix();
    GL.decalsMesh.setMatrixAt(n++, dummy.matrix);
  }
  GL.decalsMesh.count = n;
  GL.decalsMesh.instanceMatrix.needsUpdate = true;
}

function glUpdateWalls(){
  if(!GL) return;
  /* v46.1 perf P2：脏检查——仅在网格(mapVer)/世界尺寸/主题/画质/画风变化时重建墙体+水面实例；
     原先每帧全量扫描 ~2600 格并重写全部 InstancedMesh（常态帧成本主项之一）。主题进签名是因为废墟主题会把部分砖墙改画为钢/旧钢包覆，且墙根锈带概率随主题变化。 */
  const _wsig = mapVer + '|' + GW + 'x' + GH + '|' + (S.theme | 0) + '|' + (OPT.perf | 0) + '|' + ART_KEY + '|' + (GL.wallsSteelGlow ? 1 : 0) + (GL.wallRust ? 1 : 0);
  if(GL.wallsSig === _wsig) return;
  GL.wallsSig = _wsig;
  const dummy = GL.dummy;
  if(!GL.wallCol) GL.wallCol = new THREE.Color();
  const setOff = (geo, idx, v) => {
    const a = geo && geo.attributes && geo.attributes.aUvOff; if(!a) return;
    a.array[idx * 2] = (v & 1) * 0.5; a.array[idx * 2 + 1] = ((v >> 1) & 1) * 0.5;
  };
  let nb = 0, ns = 0, nw = 0, ng = 0, nr = 0;
  const RUST_P = [0.55, 0.68, 0.50, 0.35, 0.90];   // 墙根锈带出现概率：荒野/熔炉/泥沼/废墟/砂岩（废墟最重、砂岩最轻）
  for(let gy = 1; gy < GH - 1; gy++) for(let gx = 1; gx < GW - 1; gx++){
    const t = grid[gy*GW + gx]; if(!t) continue;
    const px = (gx + 0.5) * T - W/2, pz = (gy + 0.5) * T - H/2;
    if(t === BRICK || t === STEEL){
      const h = (t === BRICK) ? WALL_H_BRICK : WALL_H_STEEL;
      dummy.position.set(px, h/2, pz); dummy.rotation.set(0, 0, 0); dummy.scale.set(T, h, T); dummy.updateMatrix();
      // per-instance 亮度 ±5% 风化差异（instanceColor 乘在贴图色上）
      const vk = 0.95 + 0.10 * _ar(gx * 3.13 + gy * 7.71 + (t === STEEL ? 11 : 0));
      GL.wallCol.setRGB(vk, vk, vk);
      // W2：顶面/侧面 4 变体（破损/污渍/铆钉/磨亮）按 hash 选象限；相邻墙不重复
      // v44 P0-03b：砖墙破损变体权重 ≤1/8（0 仅 12.5%，其余 87.5% 走干净/积尘/磨旧三变体）；钢墙保持原四变体
      const vvSteel = Math.floor(_ar(gx * 2.17 + gy * 5.53 + 4.1) * 4) & 3;
      const _brickH = _ar(gx * 2.17 + gy * 5.53 + 9.3);
      const vv = (t === BRICK) ? (_brickH < 0.095 ? 0 : 1 + (Math.floor(_ar(gx * 4.37 + gy * 1.91 + 2.7) * 3) % 3)) : vvSteel;
      if(t === BRICK){
        // v44 P0-03b 废墟冷稳定件：废墟主题下确定性把约 38% 砖墙单元改为既有冷色钢/旧钢包覆段（同一 wallsSteel 网格/材质，不新增 draw call/tri/纹理）；D-ID 用默认 --cool-keys=wallsSteel,wallsSteelGlow 即可计入
        if(S.theme === 3 && _ar(Math.floor(gx / 3) * 7.13 + Math.floor(gy / 2) * 3.77 + 17.3) < 0.36){
          if(ns < 4096){
            // 冷件两态：多数中性风化旧钢/混凝土压舱（S<0.15），约 28% 带冷青蓝氧化皮（S≥0.10,H≈200°，C 冷青蓝有彩量）；均由既有钢材质+实例色得到，不新增贴图
            const _tintCool = _ar(gx * 3.31 + gy * 1.27 + 5.5) < 0.13;
            setOff(GL.wallsSteel.geometry, ns, vvSteel); GL.wallsSteel.setMatrixAt(ns, dummy.matrix);
            GL.wallsSteel.setColorAt(ns, _tintCool ? GL.wallCol.setRGB(vk * 0.66, vk * 0.78, vk * 0.86) : GL.wallCol.setRGB(vk * 0.80, vk * 0.795, vk * 0.785)); ns++;
          }
        } else if(nb < 4096){ setOff(GL.wallsBrick.geometry, nb, vv); GL.wallsBrick.setMatrixAt(nb, dummy.matrix); GL.wallsBrick.setColorAt(nb, GL.wallCol); nb++; }
      } else if(_ar(gx * 5.31 + gy * 9.17 + 3.7) < 0.078 && GL.wallsSteelGlow && ng < 4096){
        // P0-1：阈值 0.078（实测 wave25 26/(229+26)=10.2% → 降到约 8–9%，确保计数 ≤10%）；缝位用同一 hash 变体错开高度
        setOff(GL.wallsSteelGlow.geometry, ng, vvSteel); GL.wallsSteelGlow.setMatrixAt(ng++, dummy.matrix);
      } else if(ns < 4096){
        setOff(GL.wallsSteel.geometry, ns, vvSteel); GL.wallsSteel.setMatrixAt(ns, dummy.matrix); GL.wallsSteel.setColorAt(ns, GL.wallCol); ns++;
      }
      // P1-4 墙根锈带：每格按 hash 变宽/变高/浓淡（不再整排等高橙线；不可见的由 GA 面片自然遮挡）
      if(GL.wallRust && nr < 4096){
        const pr = t === STEEL ? (RUST_P[S.theme | 0] !== undefined ? RUST_P[S.theme | 0] : 0.6) : 0.16;
        const hr = _ar(gx * 3.77 + gy * 6.31 + 5.9);
        if(hr < pr){
          const rw2 = T * (0.35 + 0.60 * _ar(gx * 1.93 + gy * 4.17));
          const rh2 = 2.0 + 5.8 * _ar(gx * 2.71 + gy * 1.37 + (t === STEEL ? 3 : 7));
          const rx0 = px + (_ar(gx * 5.17 + gy * 2.03) - 0.5) * (T - rw2);
          const rz0 = pz + (_ar(gx * 7.13 + gy * 3.91 + 1.7) - 0.5) * (T - rw2);
          const rb = 0.30 + 0.62 * _ar(gx * 4.13 + gy * 7.37 + 2.2);
          /* v49.1.1：锈带四向（南 +Z / 北 -Z / 东 +X / 西 -X 各一片，向外偏 0.35）——原仅 +Z 朝南，|yaw|>90° 被背面剔除看不见 */
          for(let side = 0; side < 4 && nr < 4096; side++){
            if(side === 0){ dummy.position.set(rx0, rh2 * 0.5, pz + T * 0.5 + 0.35); dummy.rotation.set(0, 0, 0); }
            else if(side === 1){ dummy.position.set(rx0, rh2 * 0.5, pz - T * 0.5 - 0.35); dummy.rotation.set(0, Math.PI, 0); }
            else if(side === 2){ dummy.position.set(px + T * 0.5 + 0.35, rh2 * 0.5, rz0); dummy.rotation.set(0, Math.PI / 2, 0); }
            else { dummy.position.set(px - T * 0.5 - 0.35, rh2 * 0.5, rz0); dummy.rotation.set(0, -Math.PI / 2, 0); }
            dummy.scale.set(rw2, rh2, 1); dummy.updateMatrix();
            GL.wallRust.setMatrixAt(nr++, dummy.matrix);
          }
          /* v46.1 perf 修复（wallRust 渲染差异）：不写 per-instance 颜色、不创建 instanceColor。
             v46.0.0 基线运行时实际渲染为「未乘实例色」的均匀锈带（rb 变量在基线画面中不生效）；候选若乘实例色（rb 0.30–0.92）锈带会暗约 30%。
             为与 v46.0.0 画面逐像素一致，这里保持与基线相同的渲染路径（rb 仍计算但不再写入；去掉此行可恢复「明暗变化」的未发布观感）。 */
        }
      }
    } else if(t === WATER){
      // WA2：水面改 PlaneGeometry 实例（2 tri），y=0.06 + polygonOffset 防 z-fighting
      const _aSh = GL.water.geometry.attributes.aShore;
      if(_aSh){
        const _k = nw * 4, _isWater = (x, y) => x >= 0 && y >= 0 && x < GW && y < GH && grid[y * GW + x] === WATER;
        _aSh.array[_k] = _isWater(gx - 1, gy) ? 0 : 1; _aSh.array[_k + 1] = _isWater(gx + 1, gy) ? 0 : 1;
        _aSh.array[_k + 2] = _isWater(gx, gy + 1) ? 0 : 1; _aSh.array[_k + 3] = _isWater(gx, gy - 1) ? 0 : 1;
      }
      dummy.position.set(px, 0.06, pz); dummy.rotation.set(0, 0, 0); dummy.scale.set(T, 1, T); dummy.updateMatrix();
      GL.water.setMatrixAt(nw++, dummy.matrix);
    }
  }
  GL.wallsBrick.count = Math.min(nb, 4096); GL.wallsSteel.count = Math.min(ns, 4096); GL.water.count = Math.min(nw, 4096);
  if(GL.wallsSteelGlow){ GL.wallsSteelGlow.count = Math.min(ng, 4096); GL.wallsSteelGlow.instanceMatrix.needsUpdate = true; }
  GL.wallsBrick.instanceMatrix.needsUpdate = true; GL.wallsSteel.instanceMatrix.needsUpdate = true; GL.water.instanceMatrix.needsUpdate = true;
  if(GL.water.geometry.attributes.aShore) GL.water.geometry.attributes.aShore.needsUpdate = true;
  if(GL.wallsBrick.instanceColor) GL.wallsBrick.instanceColor.needsUpdate = true;
  if(GL.wallsSteel.instanceColor) GL.wallsSteel.instanceColor.needsUpdate = true;
  for(const m of [GL.wallsBrick, GL.wallsSteel, GL.wallsSteelGlow]){
    const a = m && m.geometry && m.geometry.attributes.aUvOff; if(a) a.needsUpdate = true;
  }
  if(GL.wallRust){
    GL.wallRust.count = Math.min(nr, 4096); GL.wallRust.instanceMatrix.needsUpdate = true;
    if(GL.wallRust.instanceColor) GL.wallRust.instanceColor.needsUpdate = true;
  }
}

