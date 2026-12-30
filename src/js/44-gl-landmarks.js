/* ============================================================
   v44 P1-04b · 巨像：每主题 1 主地标 + 2 副件（纯视觉，静态合并几何）
   - 只在 GL、qlt≥1、S.mode==='play' 且波次≥10 显示；qlt=0 整体关闭；gl=0 2D 路径不创建。
   - 锚点由当前 map grid 的实心墙/砖块确定性筛选（不调用 RNG）：贴墙顶后缘、避格心/玩家/默认视野中心，
     不写入 grid、不参与碰撞/寻路/刷怪/AI/弹道；不新增灯光/阴影 pass/反射通道（layer1）。
   - 每主题 1 个 vertex-color 合并实体网格 + 1 个极小暗余烬/指示灯网格 = 2 个 draw call（≤+4）。
   - 顶点色仅低饱和主题色；无警示红粉/近白/亮琥珀；qlt0 无地标（也无新烟）。
   ============================================================ */
function glLmOffsetSpec(p, ox, oy, oz, s){
  s = s || 1;
  if(Array.isArray(p)){ const q = p.slice(); q[0] *= s; q[1] *= s; q[2] *= s; q[3] = q[3] * s + ox; q[4] = q[4] * s + oy; q[5] = q[5] * s + oz; return q; }
  const q = Object.assign({}, p);
  for(const k of ['rt','rb','h','r','w','d']) if(q[k] !== undefined) q[k] *= s;
  q.x = (p.x || 0) * s + ox; q.y = (p.y || 0) * s + oy; q.z = (p.z || 0) * s + oz; return q;
}
function glMergeColoredParts(entries){
  const pos = [], norm = [], uv = [], col = [], idx = []; let vo = 0;
  for(const e of entries){
    const geo = glSpecGeo(e.p), gp = geo.attributes.position.array, gn = geo.attributes.normal.array;
    const gu = geo.attributes.uv ? geo.attributes.uv.array : null, gi = geo.index ? geo.index.array : null;
    const c = new THREE.Color(e.c);
    for(let i = 0; i < gp.length; i++){ pos.push(gp[i]); norm.push(gn[i]); }
    const nv = gp.length / 3;
    for(let i = 0; i < nv; i++){ col.push(c.r, c.g, c.b); }
    if(gu){ for(let i = 0; i < gu.length; i++) uv.push(gu[i]); } else { for(let i = 0; i < nv * 2; i++) uv.push(0); }
    if(gi){ for(let i = 0; i < gi.length; i++) idx.push(gi[i] + vo); } else { for(let i = 0; i < nv; i++) idx.push(i + vo); }
    vo += nv; geo.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeBoundingSphere();
  return g;
}
function glLandmarkSpecs(theme){
  const out = { main:null, sub1:null, sub2:null, glowColor:'#a06038' };
  const start = (name) => { const cur = { parts:[], glow:[] }; out[name] = cur; return {
    A:(c, p) => cur.parts.push({ c:c, p:p }),
    G:(w, h, d, x, y, z, rx, ry, rz) => cur.glow.push([w, h, d, x, y, z, rx || 0, ry || 0, rz || 0])
  }; };
  let o;
  if(theme === 1){
    // ---------- 熔炉：半开炉门 + 铁水包吊架（主）；吊罐三脚架 / 换热烟道（副） ----------
    const D = '#2d343b', M = '#46525b', S = '#6f7f88', R = '#6d4737', R2 = '#855842', K = '#161a1e';
    out.glowColor = '#a25732';
    o = start('main');
    o.A(D,[34,3,14,0,1.5,0]); o.A(R,[9,4,15,-13,3.3,0]); o.A(R,[9,4,15,13,3.3,0]);
    o.A(M,[5,25,7,-13,16.5,0]); o.A(M,[5,25,7,13,16.5,0]); o.A(S,[4.4,2.0,8.0,-13,29.0,0]); o.A(S,[4.4,2.0,8.0,13,29.0,0]);
    o.A(D,[36,5,8,0,30.0,0]); o.A(S,[38,1.7,9,0,33.2,0]);
    o.A(R,[15,2.0,2.4,-7.5,13.2,0,0,0,-0.62]); o.A(R,[15,2.0,2.4,7.5,13.2,0,0,0,0.62]);
    o.A(D,{g:'cyl',rt:0.55,rb:0.55,h:11,seg:5,x:4,y:23.5,z:2}); o.A(D,{g:'cyl',rt:0.55,rb:0.55,h:9.5,seg:5,x:-2,y:24.2,z:1});
    o.A(R,{g:'cyl',rt:5.2,rb:3.6,h:8,seg:8,x:4,y:15.0,z:1}); o.A(S,{g:'cyl',rt:5.7,rb:5.7,h:1.3,seg:8,x:4,y:19.2,z:1});
    o.A(R,[13,12,8,-11,8,2]); o.A(K,[8,8,2,-11,6.8,6.5]); o.A(M,[7,8,1.4,-5.7,6.8,7.5,0,-0.65,0]); o.A(S,[15,1.5,9,-11,14.4,2]);
    o.A(D,{g:'cyl',rt:2.4,rb:3.1,h:14,seg:8,x:13,y:35.0,z:-2}); o.A(S,{g:'cyl',rt:2.9,rb:2.9,h:1.4,seg:8,x:13,y:41.0,z:-2}); o.A(K,{g:'cyl',rt:1.9,rb:1.9,h:0.6,seg:8,x:13,y:42.0,z:-2});
    o.G(5.2,0.9,0.5,-11,4.6,7.55); o.G(1.5,2.6,0.5,-13.5,6.7,7.55);
    o = start('sub1');
    o.A(D,[15,2.5,10,0,1.2,0]); o.A(M,[2.8,16,5,-5.5,9.0,0]); o.A(M,[2.8,16,5,5.5,9.0,0]); o.A(D,[16,3.2,6,0,18.0,0]); o.A(S,[17,1.2,6.6,0,19.8,0]);
    o.A(D,{g:'cyl',rt:0.5,rb:0.5,h:5,seg:5,x:0,y:15.5,z:0.5}); o.A(R,{g:'cyl',rt:4.8,rb:3.3,h:6.8,seg:8,x:0,y:10.5,z:1}); o.A(S,{g:'cyl',rt:5.1,rb:5.1,h:1.2,seg:8,x:0,y:14.1,z:1});
    o.A(R,[9,1.8,2.4,-6.4,9.2,0,0,0,-0.72]); o.A(R,[9,1.8,2.4,6.4,9.2,0,0,0,0.72]);
    o.G(4.8,0.7,0.6,0,14.2,1);
  }
  // 熔炉换热烟道副件（独立块，保持主/副1已构建引用不变）
  if(theme === 1){
    const D = '#2d343b', M = '#46525b', S = '#6f7f88', R = '#6d4737', K = '#161a1e';
    out.sub2 = { parts:[], glow:[] };
    const A2 = (c,p) => out.sub2.parts.push({ c:c, p:p });
    A2(D,[17,3,11,0,1.5,0]); A2(R,{g:'cyl',rt:5.6,rb:6.6,h:14,seg:8,x:-1.5,y:10,z:0});
    A2(K,{g:'cyl',rt:6.1,rb:6.1,h:1.4,seg:8,x:-1.5,y:6.2,z:0}); A2(S,{g:'cyl',rt:5.25,rb:5.25,h:1.2,seg:8,x:-1.5,y:14.0,z:0}); A2(K,{g:'cyl',rt:3.8,rb:4.2,h:1.2,seg:8,x:-1.5,y:17.2,z:0});
    A2(M,[8,2.4,2.4,6,7.5,0]); A2(S,[2.4,8.5,2.4,9.6,10.5,0]); A2(M,[5,1.8,6,9.6,15.0,0]); A2(R,[3,4,3,6,11.5,-3.5,0,0,-0.2]);
    out.sub2.glow.push([4.2,0.8,0.6,-1.5,15.9,5.95]);
  } else if(theme === 2){
    // ---------- 泥沼：半沉锅炉残骸+弯烟囱（主）；锈管汇 / 半沉小锅炉（副） ----------
    const TD = '#303632', R = '#5d4638', RD = '#3d3a35', V = '#4a615b', MOSS = '#53624d', I = '#374246', S = '#66777a', K = '#141b1b';
    out.glowColor = '#3f8a76';
    o = start('main');
    o.A(TD,[38,4,15,0,2,0]); o.A(MOSS,[12,2.2,6,-10,4.3,1]); o.A(MOSS,[8,1.8,4,9,4.2,-2]);
    o.A(R,{g:'cyl',rt:8.5,rb:8.5,h:26,seg:10,x:0,y:11,z:0,rz:Math.PI/2}); o.A(RD,{g:'cyl',rt:9.0,rb:9.0,h:1.8,seg:10,x:-8,y:11,z:0,rz:Math.PI/2});
    o.A(V,{g:'cyl',rt:9.0,rb:9.0,h:1.8,seg:10,x:8,y:11,z:0,rz:Math.PI/2}); o.A(I,{g:'cyl',rt:6.6,rb:7.6,h:2.2,seg:8,x:13.8,y:11,z:0,rz:Math.PI/2});
    o.A(I,{g:'cyl',rt:2.9,rb:3.8,h:22,seg:8,x:-6.5,y:28,z:-1,rz:0.07}); o.A(V,{g:'cyl',rt:3.4,rb:3.4,h:1.4,seg:8,x:-5.75,y:36.0,z:-1,rz:0.07});
    o.A(I,[8,3.2,3.4,-1.6,38.0,-1,0,0,-0.25]); o.A(R,[3.0,2.8,3.8,-3.0,40.0,-1]);
    o.A(R,[3,10,8,-11,6,0,0,0,0.26]); o.A(R,[3,10,8,11,6,0,0,0,-0.26]);
    o.A(MOSS,[9,1.2,4,4,19.3,1]); o.A(MOSS,[5,1.0,3,-7,17.3,2]); o.A(V,[4,8,2,5.5,8,8.5]);
    o.G(4,0.9,0.6,-2,14.5,8.6); o.G(1.2,2.2,0.6,3,12.2,8.6); o.G(1.4,1.4,0.6,-10,14,8.2);
    o = start('sub1');
    o.A(I,[19,2.6,10,0,1.3,0]); o.A(R,{g:'cyl',rt:2.1,rb:2.1,h:17,seg:8,x:-1,y:6,z:0,rz:Math.PI/2}); o.A(V,{g:'cyl',rt:1.7,rb:1.7,h:14,seg:8,x:-1.5,y:10.4,z:2,rz:Math.PI/2});
    o.A(I,{g:'cyl',rt:2.4,rb:2.4,h:10,seg:8,x:6,y:10,z:0}); o.A(S,{g:'cyl',rt:2.8,rb:2.8,h:1.2,seg:8,x:6,y:5.2,z:0}); o.A(S,{g:'cyl',rt:2.8,rb:2.8,h:1.2,seg:8,x:6,y:11.5,z:0}); o.A(S,{g:'cyl',rt:3.2,rb:3.2,h:1.0,seg:8,x:6,y:15.1,z:0});
    o.A(I,[9,2.5,2.5,2.5,15.6,0]); o.A(R,{g:'cyl',rt:2.8,rb:2.8,h:1.2,seg:8,x:6,y:6.3,z:2});
    o.G(3.2,0.8,0.6,0,9.8,4.0);
    o = start('sub2');
    o.A(I,[17,3,11,0,1.5,0]); o.A(V,{g:'cyl',rt:6.0,rb:7.2,h:14,seg:8,x:0,y:9.5,z:0}); o.A(I,{g:'cyl',rt:6.5,rb:6.5,h:1.5,seg:8,x:0,y:6,z:0}); o.A(R,{g:'cyl',rt:6.3,rb:6.3,h:1.3,seg:8,x:0,y:13.5,z:0});
    o.A(R,{g:'cone',r:5.8,h:4.2,seg:8,x:0,y:18.8,z:0}); o.A(S,{g:'cyl',rt:2.6,rb:2.6,h:1.6,seg:8,x:0,y:21.4,z:0}); o.A(I,{g:'cyl',rt:1.5,rb:1.8,h:5,seg:6,x:4.5,y:17.5,z:1.5,rz:0.25}); o.A(R,[4,3,8,-5.6,8,0,0,0,-0.25]);
    o.G(4.5,0.8,0.6,0,11.4,6.8);
  } else if(theme === 3){
    // ---------- 废墟：断龙门吊/斜桁架（主）；倒伏钢桁架段 / 断混凝土柱+钢筋（副） ----------
    const C = '#5f6365', CD = '#44494c', OS = '#475259', R = '#684a3c', R2 = '#805d4d', K = '#20262a';
    out.glowColor = '#995b36';
    o = start('main');
    o.A(CD,[10,4,13,-15,2,0]); o.A(CD,[10,4,13,15,2,0]);
    o.A(C,[4.6,27,7,-16,15,0,0,0,0.10]); o.A(C,[4.6,27,7,-12.8,15,0,0,0,-0.11]);
    o.A(OS,[5,17,7,15.2,10,0,0,0,-0.08]); o.A(R,[4,21,5,12.8,11.5,0,0,0,0.28]);
    o.A(OS,[36,5,8,-1,27.5,0,0,0,-0.19]); o.A(R2,[5,6.5,8.6,16.6,20.5,0,0,0,-0.19]);
    o.A(R,[15,2.2,3,-5,20.5,0,0,0,0.55]); o.A(R,[14,2.2,3,5.5,18.5,0,0,0,-0.55]);
    o.A(K,{g:'cyl',rt:0.5,rb:0.5,h:10,seg:5,x:8,y:16,z:1}); o.A(R,[4,1.4,1.4,9.8,10.8,1,0,0,-0.2]); o.A(R,[1.4,3.2,1.4,11.3,9.6,1]);
    o.A(C,[6,4,8,14,4,0,0,0.3,0.2]); o.A(C,[4,2.8,5,19,2.5,1,0,-0.25,0]); o.A(R,[3,2,4,11,4.5,-2,0,0.4,0]);
    o.G(2.4,0.8,0.5,-15.5,6.5,6.35); o.G(1.2,1.8,0.5,-17,9,6.35);
    o = start('sub1');
    o.A(CD,[24,2.8,10,0,1.4,0]); o.A(R,[23,4.6,6,0,5.2,0,0,0.06,0.14]); o.A(OS,[3,5,6.6,-7,5.8,0,0,0,0.5]); o.A(OS,[3,5,6.6,0,6.4,0,0,0,-0.45]); o.A(OS,[3,4.5,6.6,7,6.9,0,0,0,0.5]); o.A(C,[5,3,8,10.5,2.5,1,0,0.25,0.1]);
    o.G(3.6,0.6,0.5,-5,6.6,3.3);
    o = start('sub2');
    o.A(CD,[14,3,11,0,1.5,0]); o.A(C,[7.4,17,7.4,0,10,0,0,0,0.06]); o.A(C,[6.2,3.2,5.4,1.3,19.2,0,0.18,0.3,0.2]);
    o.A(R,[1.1,8,1.1,-2.2,21.5,0,0,0,-0.2]); o.A(R,[1.1,6.5,1.1,1.8,21.5,0,0,0,0.24]); o.A(R,[5,1.4,7.8,0,11.5,0,0,0,0.06]); o.A(C,[4,2.4,4.5,4.6,2.2,2,0,0.5,0.1]);
    o.G(1.2,2.2,0.5,0.2,13.8,4.1);
  } else if(theme === 4){
    // ---------- 砂岩：半埋巨兽肋骨式钢梁+旧烟囱基座（主）；歪旧烟囱 / 半埋锅炉+肋骨残段（副） ----------
    const D = '#2d2d2c', R = '#72503d', R2 = '#87614a', ST = '#5e6b70', ST2 = '#7d7565', SAND = '#8a795f', SAND2 = '#6e614e', K = '#1c2122';
    out.glowColor = '#a27146';
    o = start('main');
    o.A(D,[34,3,14,0,1.5,0]); o.A(SAND2,[30,6,13,0,4.6,0]); o.A(SAND,[12,2.0,6,-10,7.9,2,0,0.1,0]); o.A(SAND,[9,2,5,11,7.7,-1,0,-0.1,0]);
    const ribs = [[-14,19,-1,R2],[-5,27,1,ST],[4,24,-1,ST2],[13,17,2,R]];
    for(const rb of ribs){ const rx = rb[0], rh = rb[1], rz = rb[2], c = rb[3], L = rh * 1.06;
      o.A(c,[3.0,L,4.2,rx-3.0,rh*0.47,rz,0,0,-0.34]); o.A(c,[3.0,L,4.2,rx+3.0,rh*0.47,rz,0,0,0.34]); }
    o.A(R,{g:'cyl',rt:4.2,rb:5.2,h:16,seg:8,x:9.5,y:22,z:0.5,rz:0.05}); o.A(ST,{g:'cyl',rt:4.8,rb:4.8,h:1.5,seg:8,x:9.2,y:25.2,z:0.5,rz:0.05});
    o.A(R,[9.5,2.8,8.5,10.6,30.2,0.5,0.12,0.2,0.16]); o.A(K,[7,3,6,10.8,31.2,0.5,0,0.35,0.16]);
    o.A(ST,[26,2.4,3.2,0,22.5,1,0,0,-0.04]); o.A(R,[17,2.2,3.0,3,18.5,-1,0,0,0.1]); o.A(SAND,[15,1.6,7,-2,8.8,3,0,0.2,0]);
    o.G(3.6,0.85,0.5,-6,6.4,7.15); o.G(1.2,2.0,0.5,0,6.8,7.15); o.G(2.6,0.7,0.5,10,6.6,6.85);
    o = start('sub1');
    o.A(D,[15,3,12,0,1.5,0]); o.A(R,{g:'cyl',rt:4.2,rb:5.6,h:22,seg:8,x:0,y:12.5,z:0,rz:0.06}); o.A(ST,{g:'cyl',rt:4.9,rb:5.1,h:1.4,seg:8,x:0.3,y:7.2,z:0,rz:0.06}); o.A(ST,{g:'cyl',rt:4.5,rb:4.8,h:1.4,seg:8,x:0.65,y:17.2,z:0,rz:0.06});
    o.A(R,[9.5,2.4,8.4,1.4,24.4,0,0.15,0.2,0.12]); o.A(SAND,[8,1.2,7,0.5,5.3,0]); o.A(SAND2,[12,2.4,9,0,2.8,2,0,0.15,0]);
    o.G(2.6,0.7,0.6,-1.2,11.2,5.2);
    o = start('sub2');
    o.A(D,[22,3.2,12,0,1.6,0]); o.A(ST,{g:'cyl',rt:6.2,rb:6.2,h:16,seg:10,x:-1.5,y:8,z:0,rz:Math.PI/2}); o.A(R,{g:'cyl',rt:6.6,rb:6.6,h:1.6,seg:10,x:-6,y:8,z:0,rz:Math.PI/2}); o.A(R,{g:'cyl',rt:6.6,rb:6.6,h:1.6,seg:10,x:3,y:8,z:0,rz:Math.PI/2});
    o.A(R,[2.6,13,3.4,-7,9.5,0,0,0,-0.24]); o.A(R2,[2.6,12,3.4,-1,9.3,0,0,0,0.23]); o.A(R,[2.6,10.5,3.4,5,9.1,0,0,0,-0.22]); o.A(SAND,[15,1.8,8,1,1.2,3,0,0.15,0]);
    o.G(3.2,0.6,0.6,-4,5.8,6.4);
  } else {
    // ---------- 荒野：倒塌冷却塔骨架+风向标桅杆（主）；歪风向标塔 / 断冷却风管+桁架脚（副） ----------
    const D = '#1d262b', CO = '#3f4c55', CL = '#5b6c75', R = '#5e5349', CN = '#626867', FD = '#716b5e', K = '#131b20';
    out.glowColor = '#678e8a';
    o = start('main');
    o.A(CN,{g:'cyl',rt:18,rb:19,h:2.6,seg:8,x:0,y:1.3,z:0}); o.A(K,{g:'cyl',rt:13.5,rb:13.5,h:0.8,seg:8,x:0,y:2.8,z:0});
    const legs = [[-13,-6,27,0.08,-0.04],[-6,-8,32,0.14,0.02],[7,-8,29,-0.10,0.03],[13,-5,21,-0.14,-0.02],[12,6,12,-0.24,0.06],[-12,6,23,0.11,-0.05]];
    for(const lg of legs) o.A(CO,{g:'cyl',rt:1.6,rb:2.2,h:lg[2],seg:6,x:lg[0],y:lg[2]/2+2,z:lg[1],rx:lg[4],rz:lg[3]});
    o.A(CO,[27,2.3,2.8,0,16,-6,0,0,0.02]); o.A(CO,[29,2.2,2.8,0.5,16,6,0,0.02,-0.02]); o.A(CO,[25,2.2,2.8,0.5,23,-3,0.1,0.02,0.02]);
    o.A(R,[15,2.2,2.8,10.5,13,1,0,-0.28,0.2]); o.A(CO,[22,2.6,3,-3,28,-4,0,0.12,0.07]); o.A(R,[13,2.4,2.8,8.5,25,3,0,-0.35,-0.16]);
    o.A(D,[7,5,6,0,4.6,3]);
    o.A(R,{g:'cyl',rt:1.5,rb:1.9,h:35,seg:6,x:0,y:19.5,z:1,rz:-0.02}); o.A(CO,[18,1.6,1.8,0,32,0.5,0,0,0.06]); o.A(FD,[8,2.8,1.3,5,33.4,0.5,0,0.35,0.1]); o.A(R,[3.2,3.2,3.2,-8.5,33,0.5,0,0.78,0.78]); o.A(CL,[5,1.2,1.4,-10.2,33.8,0.5,0,0.4,-0.3]);
    o.A(FD,[7,2,2.6,8,10,4,0.2,0.4,0.1]); o.A(CL,[9,1.5,3,5,4.2,-4,0,0.3,0.15]);
    o.G(1.8,1.0,0.6,-1.8,5.0,6.05); o.G(1.0,1.0,0.6,1.8,5.0,6.05);
    o = start('sub1');
    o.A(D,[14,2.6,10,0,1.3,0]); o.A(CO,{g:'cyl',rt:1.8,rb:2.3,h:24,seg:6,x:-0.8,y:14,z:0,rz:-0.09}); o.A(CO,[14,1.5,1.7,0.5,23.8,0,0,0,0.12]); o.A(FD,[8,2.8,1.3,4.5,25.1,0,0,0.4,0.1]); o.A(R,[3.4,3.4,3.2,-6.3,25.4,0,0,0.78,0.78]);
    o.A(CL,[5,0.8,1.0,2.8,20.5,0,0,0.3,0]); o.A(CL,[3.2,2.4,0.8,4.1,19.6,0.9,0,0.6,0.2]); o.A(CL,[3.2,2.4,0.8,4.1,19.6,-0.9,0,-0.6,-0.2]);
    o.G(1.8,1.0,0.6,0,16.2,2.3);
    o = start('sub2');
    o.A(D,[20,2.6,11,0,1.3,0]); o.A(CO,{g:'cyl',rt:4.2,rb:4.6,h:17,seg:8,x:-3,y:6.8,z:0,rz:Math.PI/2+0.16}); o.A(CL,{g:'cyl',rt:4.8,rb:4.8,h:1.4,seg:8,x:-9,y:5.3,z:0,rz:Math.PI/2+0.16}); o.A(CL,{g:'cyl',rt:4.8,rb:4.8,h:1.4,seg:8,x:0.5,y:9.2,z:0,rz:Math.PI/2+0.16});
    o.A(CO,[4.0,17,5.0,6,8,0,0,0,-0.34]); o.A(CO,[4.0,17,5.0,10,8,0,0,0,0.34]); o.A(R,[15,2.2,3.2,8,15.5,0]); o.A(FD,[8,3,4,3,3.4,3,0,0.4,0.1]);
    o.G(2.8,0.8,0.6,-4,8.3,4.25);
  }
  return out;
}
/* 由当前 grid 的实心砖/钢墙顶确定性选 3 个锚点（主、副1、副2），纯只读；目标区域围绕默认初始视野的周边/上部背景。 */
function glLandmarkAnchors(theme){
  const z = 1.4, vw = W / z, vh = H / z;
  const vx = clamp(W / 2 - vw / 2, 0, W - vw), vy = clamp((H - 2.6 * T) - vh / 2, 0, H - vh);
  const P = (fx, fy) => [vx + vw * fx, vy + vh * fy];
  const targets = theme === 1 ? [P(0.767,0.137), P(0.32,0.275), P(0.70,0.285)]
    : theme === 2 ? [P(0.90,0.39), P(0.105,0.39), P(0.60,0.525)]
    : theme === 3 ? [P(0.80,0.31), P(0.26,0.19), P(0.20,0.39)]
    : theme === 4 ? [P(0.80,0.24), P(0.17,0.24), P(0.82,0.55)]
    : [P(0.24,0.45), P(0.75,0.45), P(0.70,0.64)];
  const vcx = W / 2, vcy = vy + vh / 2;
  const cand = [];
  for(let gy = 2; gy < GH - 2; gy++) for(let gx = 2; gx < GW - 2; gx++){
    const t = grid[gy * GW + gx]; if(t !== BRICK && t !== STEEL) continue;
    const cx = (gx + 0.5) * T, cy = (gy + 0.5) * T;
    if(cx < vx + 40 || cx > vx + vw - 40 || cy < vy + 92 || cy > vy + vh - 165) continue;
    const offx = (((gx * 7 + gy * 5 + theme * 3) % 7) - 3) * 1.1;
    const ax = cx + offx, ay = cy - 2.4;
    let pen = 0;
    if(Math.hypot(ax - vcx, ay - vcy) < 62) pen += 500;
    // 偏好有相邻实心墙/砖的格（大件支点更稳），但不强制
    let nb = 0; for(const [ddx, ddy] of [[1,0],[-1,0],[0,1],[0,-1]]) { const tt = tileIdx(gx + ddx, gy + ddy); if(tt === BRICK || tt === STEEL) nb++; }
    pen -= nb * 4;
    cand.push({ x:ax, y:ay, h:t === STEEL ? WALL_H_STEEL : WALL_H_BRICK, tx:gx, ty:gy, t:t, pen:pen });
  }
  const names = ['main','sub1','sub2'], res = [];
  const minSep = [0, 82, 76];
  for(let k = 0; k < 3; k++){
    const tg = targets[k]; let best = null, bs = 1e9;
    for(const c of cand){
      let s = Math.hypot(c.x - tg[0], c.y - tg[1]) + c.pen;
      for(let j = 0; j < res.length; j++){
        const sep = Math.hypot(c.x - res[j].x, c.y - res[j].y);
        if(sep < minSep[k]) s += (minSep[k] - sep) * 24 + 800;
      }
      if(s < bs){ bs = s; best = c; }
    }
    if(best) res.push({ piece:names[k], x:+best.x.toFixed(2), y:+best.y.toFixed(2), base:+best.h.toFixed(1), tile:'gx'+best.tx+',gy'+best.ty, solid:best.t===STEEL?'steel':'brick' });
    else res.push({ piece:names[k], x:+(vx+vw*0.5).toFixed(2), y:+(vy+vh*0.4).toFixed(2), base:WALL_H_STEEL, tile:'fallback', solid:'steel' });
  }
  return res;
}
function glUpdateLandmarks(){
  if(!GL || !GL.scene) return;
  const active = RENDER_GL && S.mode === 'play' && S.wave >= 10 && (OPT.perf | 0) >= 1;
  if(!GL.landmarkInfo){
    GL.landmarkInfo = function(){
      const L = GL.landmark;
      if(!L) return { active:false, created:false, drawCallsAdded:0, trisTotal:0 };
      return Object.assign({ active:!!L.active, created:true, visible:!!L.group.visible, drawCallsAdded:L.active ? 2 : 0 }, L.info || { trisTotal:0 });
    };
  }
  if(!active){ if(GL.landmark){ GL.landmark.active = false; GL.landmark.group.visible = false; } return; }
  if(!GL.landmark){
    const solidMat = new THREE.MeshStandardMaterial({ color:new THREE.Color(0.60,0.61,0.63), vertexColors:true, roughness:0.87, metalness:0.16, envMapIntensity:0.30 });
    solidMat.userData.cached = true;
    const glowMat = new THREE.MeshBasicMaterial({ color:0x8a5a3a });
    glowMat.userData.cached = true;
    const group = new THREE.Group(); group.name = 'landmarks'; GL.scene.add(group);
    GL.landmark = { group:group, solidMat:solidMat, glowMat:glowMat, mesh:null, glow:null, sig:'', active:true, info:null };
  }
  const L = GL.landmark; L.active = true; L.group.visible = true;
  let gh = 0; for(let i = 0; i < grid.length; i++) gh = (gh * 31 + grid[i]) | 0;
  const sig = S.theme + '|' + gh + '|' + W + 'x' + H;
  if(L.sig === sig) return;
  L.sig = sig;
  if(L.mesh){ L.group.remove(L.mesh); try{ L.mesh.geometry.dispose(); }catch(e){} L.mesh = null; }
  if(L.glow){ L.group.remove(L.glow); try{ L.glow.geometry.dispose(); }catch(e){} L.glow = null; }
  const anchors = glLandmarkAnchors(S.theme | 0), defs = glLandmarkSpecs(S.theme | 0);
  const entries = [], glows = [];
  for(const an of anchors){
    const pc = defs[an.piece]; if(!pc) continue;
    const ox = an.x - W / 2, oy = an.base, oz = an.y - H / 2;
    const sc = an.piece === 'main' ? 1.65 : 1.5;
    for(const e of pc.parts) entries.push({ c:e.c, p:glLmOffsetSpec(e.p, ox, oy, oz, sc) });
    for(const g of pc.glow) glows.push(glLmOffsetSpec(g, ox, oy, oz, sc));
  }
  if(!entries.length) return;
  const geo = glMergeColoredParts(entries);
  const mesh = new THREE.Mesh(geo, L.solidMat); mesh.name = 'landmarkSolid'; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false; mesh.layers.set(1); mesh.renderOrder = 0;
  L.group.add(mesh); L.mesh = mesh;
  let gtris = 0;
  if(glows.length){
    L.glowMat.color.set(defs.glowColor || '#8a5a3a');
    const gg = glMergeParts(glows); gtris = Math.round(gg.index.count / 3);
    const gm = new THREE.Mesh(gg, L.glowMat); gm.name = 'landmarkGlow'; gm.frustumCulled = false; gm.castShadow = false; gm.receiveShadow = false; gm.layers.set(1); gm.renderOrder = 1;
    L.group.add(gm); L.glow = gm;
  }
  const st = Math.round(geo.index.count / 3);
  L.info = { theme:S.theme | 0, themeName:TH(S.theme | 0).n, anchors:anchors, triSolid:st, triGlow:gtris, trisTotal:st + gtris, meshes:(glows.length ? 2 : 1), drawCallsAdded:(glows.length ? 2 : 1), glowLayersOn:false };
}
/* 几何模板缓存：形状只取决于外观索引/尺寸/BOSS/敌型，与颜色无关（同型敌车共用一套几何，首次出怪不卡帧） */
function glTankGeo(key, build){
  if(!GL.tankGeo) GL.tankGeo = {};
  if(!GL.tankGeo[key]) GL.tankGeo[key] = build();
  return GL.tankGeo[key];
}
function glBuildTank(base, look, size, boss, enemy, etype, variant){
  const sc = size || 1;
  const hullIdx = look ? (look.hull | 0) : 0;
  const turIdx = look ? (look.turret | 0) : 0;
  const trackIdx = look ? (look.track | 0) : 0;
  const gadgetIdx = look ? (look.gadget | 0) : 0;
  const decalIdx = look ? (look.decal | 0) : 0;
  const type = enemy ? (etype || 'grunt') : '';
  const gadgetFx = (typeof PARTS !== 'undefined' && PARTS.gadget[gadgetIdx]) ? PARTS.gadget[gadgetIdx].fx : '';
  const hf = (HULLF[hullIdx] || 1) * sc;
  const trackW = Math.max(4, TRACKW[trackIdx] || 6) * sc;
  const hullL = 30 * hf, hullWd = 20 * hf;
  const isBoss = !!boss;
  const hhS = glTankHeights(sc, isBoss), hs = hhS.hs, ts = hhS.ts;
  const HH = hullH3 * hs, TH = turretH3 * ts;
  const turSize = ((turIdx === 7 || turIdx === 3 || turIdx === 6) ? 11 : 10) * sc;
  const geoKey = [hullIdx, turIdx, trackIdx, gadgetIdx, decalIdx, sc, isBoss ? 1 : 0, type].join('|');
  const auxSpec = glGadgetSpec(gadgetFx, hullL, hullWd, hf, sc, hs, HH).aux;

  // ---------------- 几何模板（缓存；不随车辆销毁） ----------------
  const G = glTankGeo(geoKey, () => {
    const hullParts = [[hullL, HH, hullWd, 0, HH / 2, 0]];
    // G1：首上斜切装甲（前缘压低）+ 侧裙板 + 引擎盖隆起
    hullParts.push([hullL * 0.30, 2.2 * sc, hullWd * 0.84, hullL * 0.345, HH * 0.86, 0, 0, 0, -0.40]);
    for(const sgn of [-1, 1]) hullParts.push([hullL * 0.78, Math.min(6 * sc, HH * 0.50), 1.4 * sc, -0.04 * hullL, HH * 0.44, sgn * (hullWd / 2 + 0.9 * sc)]);
    hullParts.push([hullL * 0.24, 1.8 * sc, hullWd * 0.62, -hullL * 0.30, HH + 0.5 * sc, 0]);
    // 履带（本体）
    const trackParts = [];
    for(const sgn of [-1, 1]) trackParts.push([27 * hf, Math.max(2, HH - 1), trackW, 0, (HH - 1) / 2, sgn * 11 * hf]);
    // G5 履带：外侧锯齿履带板 + 负重轮/诱导轮（轴向 Z 的圆柱，沿履带外缘略凸出）
    for(const sgn of [-1, 1]){
      const zo = sgn * (11 * hf + trackW * 0.50);
      for(let i = 0; i < 7; i++) trackParts.push([2.2 * hf, 1.9 * sc, 1.3 * sc, (i - 3) * 3.9 * hf, (HH - 1) * 0.55, zo]);
      for(let i = 0; i < 3; i++) trackParts.push({ g:'cyl', rt:2.5 * sc, rb:2.5 * sc, h:1.8 * sc, seg:8, x:(i - 1) * 8.6 * hf, y:Math.max(2.5 * sc, (HH - 1) * 0.52), z:sgn * (11 * hf + trackW * 0.42), rx:Math.PI / 2 });
    }
    // 暗件：挡泥板 / 拖钩 / 排气管 / 天线 / 备用履带块 / 引擎格栅
    const darkParts = [];
    for(const sgn of [-1, 1]){
      darkParts.push([hullL * 0.94, 1.0 * sc, trackW + 2.6 * sc, 0, HH * 0.99, sgn * 11 * hf]);
      darkParts.push([2.6 * sc, 1.8 * sc, 1.8 * sc, hullL / 2 + 1.0 * sc, HH * 0.30, sgn * hullWd * 0.28]);
      darkParts.push({ g:'cyl', rt:1.15 * sc, rb:1.35 * sc, h:6.4 * sc, seg:8, x:-(hullL / 2 + 1.5 * sc), y:HH * 0.70, z:sgn * hullWd * 0.28, rz:-Math.PI / 2 });
      darkParts.push({ g:'cyl', rt:0.30 * sc, rb:0.42 * sc, h:9 * sc, seg:5, x:-hullL * 0.42, y:HH + 4.5 * sc, z:sgn * hullWd * 0.36 });
    }
    for(let i = 0; i < 4; i++) darkParts.push([1.3 * sc, 1.0 * sc, hullWd * 0.11, hullL * 0.30, HH * 0.82, (i - 1.5) * hullWd * 0.15]);
    darkParts.push([hullL * 0.16, 0.7 * sc, hullWd * 0.34, -hullL * 0.30, HH + 1.6 * sc, 0]);
    // 附件外观暗件
    for(const p of glGadgetSpec(gadgetFx, hullL, hullWd, hf, sc, hs, HH).dark) darkParts.push(p);
    // 炮塔主体（座圈 + 塔体 + 舱盖 + 尾舱）
    const turParts = [
      [15 * sc, 1.4 * hs, 15 * sc, 0, 0.7 * hs, 0],
      [turSize, TH - 1.4 * hs, turSize, 0, 1.4 * hs + (TH - 1.4 * hs) / 2, 0],
      [4 * sc, 1.4 * sc, 4 * sc, -0.5 * sc, TH + 0.6 * sc, 0],
      [turSize * 0.92, (TH - 1.4 * hs) * 0.55, 5.2 * sc, -turSize * 0.5 - 2.2 * sc, 1.4 * hs + (TH - 1.4 * hs) * 0.42, 0]
    ];
    const turDark = [
      [3.0 * sc, (TH - 1.4 * hs) * 0.62, turSize * 0.62, turSize / 2 + 1.0 * sc, 1.4 * hs + (TH - 1.4 * hs) * 0.5, 0],
      [2.6 * sc, 1.8 * sc, 2.4 * sc, 1.6 * sc, TH + 0.9 * sc, turSize * 0.30],
      [3.2 * sc, 2.0 * sc, turSize * 0.72, -turSize / 2 - 5.2 * sc, 1.4 * hs + 1.3 * sc, 0],
      { g:'cyl', rt:0.28 * sc, rb:0.40 * sc, h:8 * sc, seg:5, x:-turSize * 0.34, y:TH + 4.2 * sc, z:-turSize * 0.34 }
    ];
    // G3 敌型特征件（不靠颜色可辨）
    if(type === 'fast'){
      // P1-2：尾翼/双排气管/后扰流放大（zoom 1.4 下也能靠剪影认出 fast）
      for(const sgn of [-1, 1]){
        darkParts.push([7.2 * sc, 0.95 * sc, 4.4 * sc, -hullL * 0.42, HH + 3.2 * sc, sgn * hullWd * 0.36, 0, sgn * -0.42, 0]);
        darkParts.push({ g:'cyl', rt:1.45 * sc, rb:1.7 * sc, h:10 * sc, seg:8, x:-(hullL / 2 + 3.2 * sc), y:HH * 0.86, z:sgn * hullWd * 0.17, rz:-Math.PI / 2 });
        // P1-G：fast 剪影锚点——车尾两片高竖鳍（俯视/zoom1.4 都能与 grunt 区分）
        darkParts.push([1.15 * sc, 6.2 * sc, 3.8 * sc, -hullL * 0.40, HH + 5.2 * sc, sgn * hullWd * 0.30]);
      }
      darkParts.push([1.7 * sc, 1.0 * sc, hullWd * 0.98, -hullL * 0.47, HH + 4.5 * sc, 0]);
    } else if(type === 'sniper'){
      turDark.push([5.4 * sc, 1.5 * sc, 1.9 * sc, 1.4 * sc, TH + 1.5 * sc, turSize * 0.30]);
      turDark.push({ g:'cyl', rt:0.85 * sc, rb:0.85 * sc, h:5.6 * sc, seg:8, x:2.4 * sc, y:TH + 1.5 * sc, z:turSize * 0.30, rz:-Math.PI / 2 });
      turDark.push({ g:'cyl', rt:3.6 * sc, rb:3.3 * sc, h:0.6 * sc, seg:12, x:-turSize * 0.28, y:TH + 3.4 * sc, z:-turSize * 0.22 });
      turDark.push({ g:'cyl', rt:0.5 * sc, rb:0.7 * sc, h:3.0 * sc, seg:6, x:-turSize * 0.28, y:TH + 1.7 * sc, z:-turSize * 0.22 });
    } else if(type === 'heavy'){
      for(const sgn of [-1, 1]) darkParts.push([hullL * 0.60, 3.2 * sc, 1.8 * sc, -0.06 * hullL, HH * 0.62, sgn * (hullWd / 2 + 2.2 * sc)]);
      for(let i = 0; i < 3; i++) turDark.push([1.4 * sc, 1.2 * sc, turSize * 0.20, turSize / 2 + 1.8 * sc, 1.4 * hs + (TH - 1.4 * hs) * 0.35, (i - 1) * turSize * 0.26]);
    } else if(isBoss){
      for(const sgn of [-1, 1]) turDark.push([turSize * 0.5, (TH - 1.4 * hs) * 0.7, 2.4 * sc, -turSize * 0.15, 1.4 * hs + (TH - 1.4 * hs) * 0.5, sgn * (turSize / 2 + 1.6 * sc)]);
    }
    // G4 炮管：8 边形细长柱 + 炮口环 + 双孔/单孔制退器（后坐方向仍为 +X）
    const specs = (GL_BARRELS[turIdx] || GL_BARRELS[0]).map(b => Object.assign({}, b));
    if(type === 'sniper' && specs[0]) specs[0].len *= 1.35;
    if((type === 'heavy' || isBoss) && specs.length === 1) specs.push({ y: specs[0].y + 4.0, len: specs[0].len * 0.92, w: Math.max(4, specs[0].w * 0.85), brake: false });
    const bDark = [], bHull = [], bGlow = [];
    for(const b of specs){
      const L = b.len * sc, rad = Math.max(0.9, b.w * 0.42) * sc, Y = b.y * sc;
      bDark.push({ g:'cyl', rt:rad * 0.94, rb:rad * 1.12, h:L, seg:8, x:L / 2, y:2.0, z:Y, rz:-Math.PI / 2 });
      bDark.push({ g:'cyl', rt:rad * 1.42, rb:rad * 1.42, h:1.5 * sc, seg:8, x:L - 0.75 * sc, y:2.0, z:Y, rz:-Math.PI / 2 });
      if(b.brake){
        bHull.push([2.2 * sc, rad * 2.5 + 1.0, rad * 2.9 + 2.2 * sc, L - 4.6 * sc, 2.0, Y]);
        bHull.push([1.9 * sc, rad * 2.5 + 0.8, rad * 2.9 + 1.8 * sc, L - 1.5 * sc, 2.0, Y]);
      } else {
        bHull.push({ g:'cyl', rt:rad * 1.3, rb:rad * 1.3, h:1.8 * sc, seg:8, x:L - 3.2 * sc, y:2.0, z:Y, rz:-Math.PI / 2 });
      }
      if(b.glow) bGlow.push([L * 0.72, 0.8, rad * 1.15, L * 0.58, 2.9, Y]);
    }
    // P1b-1 可读性亮条（高度跟随 HH/TH；车体/炮塔顶缘，纯白/敌色）
    // 玩家顶缘亮条（P0-2：轮廓亮条保留纯白可读像素来源；洗白问题改由 2D 环收窄 + 玩家材质降高光解决）
    // P1b-6：玩家顶缘亮条再宽一档（4.9→6.0；炮塔 2.8→3.4）——2D 环在 ROI 之外，ROI 内亮像素主要来自这里，用来把玩家模拟抬到 ≥4.60
    const rw = (enemy ? 2.2 : 8.0) * sc, hy = HH + 0.22, hl = hullL / 2, hw = hullWd / 2;
    const rwX = rw * (enemy ? 1.0 : 1.42);   // 玩家首/尾横向亮条略厚（都在 bbox 内，可读性亮像素的主要来源）；敌车不变
    const rimHull = [
      [rwX, 0.5, hullWd * 0.90, -(hl - rwX * 0.5), hy, 0],
      [rwX, 0.5, hullWd * 0.90, +(hl - rwX * 0.5), hy, 0],
      [hullL * 0.90, 0.5, rw, 0, hy, -(hw - rw * 0.5)],
      [hullL * 0.90, 0.5, rw, 0, hy, +(hw - rw * 0.5)]
    ];
    const tw = (enemy ? 1.7 : 4.5) * sc, thy = TH + 0.25, hsT = turSize / 2;
    const rimTur = [
      [tw, 0.4, turSize * 0.90, -(hsT - tw * 0.5), thy, 0],
      [tw, 0.4, turSize * 0.90, +(hsT - tw * 0.5), thy, 0],
      [turSize * 0.90, 0.4, tw, 0, thy, -(hsT - tw * 0.5)],
      [turSize * 0.90, 0.4, tw, 0, thy, +(hsT - tw * 0.5)]
    ];
    const boss = isBoss ? glBossArtSpecs(sc, hf, hullL, hullWd, HH, TH) : null;
    return {
      hull: glMergeParts(hullParts), track: glMergeParts(trackParts), dark: darkParts.length ? glMergeParts(darkParts) : null,
      tur: glMergeParts(turParts), turDark: turDark.length ? glMergeParts(turDark) : null,
      rimHull: glMergeParts(rimHull), rimTur: glMergeParts(rimTur),
      bDark: bDark.length ? glMergeParts(bDark) : null, bHull: bHull.length ? glMergeParts(bHull) : null, bGlow: bGlow.length ? glMergeParts(bGlow) : null,
      core: isBoss ? new THREE.SphereGeometry(3.1 * sc, 10, 8) : null,
      ring: isBoss ? (() => { const rg = new THREE.TorusGeometry(4.3 * sc, 0.42 * sc, 5, 16); rg.rotateX(Math.PI / 2); return rg; })() : null,
      bossArmor: boss ? glMergeParts(boss.armor) : null,
      bossTrim: boss ? glMergeParts(boss.trim) : null,
      bossShroud: boss ? glMergeParts(boss.shroud) : null,
      decal: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
    };
  });

  // ---------------- 材质与网格（材质：P1b-2 起走 glTankMat） ----------------
  // v44 BOSS：主体替换为深铁/炭黑冷硬外壳（几何/挂点沿用）；普通敌车/玩家原材质不动
  // v47：启用的主题变体（forge/ruins）按 BOSS_IRON[variant] 取 5 组覆写色；未启用/基线沿用原 5 个 hex
  const ironHex = (isBoss && typeof variant === 'string' && BOSS_IRON[variant]) ? BOSS_IRON[variant] : null;
  const bossIron = isBoss ? {
    hull: glTankMat('hull', base.hull, true, false, new THREE.Color(ironHex ? ironHex.hull : '#415c6f')),
    dark: glTankMat('dark', base.track, true, false, new THREE.Color(ironHex ? ironHex.dark : '#14212b')),
    turret: glTankMat('turret', base.turret || base.hull, true, true, new THREE.Color(ironHex ? ironHex.turret : '#4a687b')),
    track: glTankMat('track', base.track, true, false, new THREE.Color(ironHex ? ironHex.track : '#1b2d38')),
    barrel: glTankMat('turret', base.turret || base.hull, true, true, new THREE.Color(ironHex ? ironHex.barrel : '#456579'))
  } : null;
  // 冷灰枪钢层次（仅 BOSS 独有的 overrideColor 缓存材质）：提高漫反射占比、压低过亮镜面 env，主壳成连续中深冷钢体块
  if(bossIron){
    for(const m of [bossIron.hull, bossIron.turret, bossIron.barrel]){ m.metalness = 0.38; m.roughness = 0.58; m.envMapIntensity = 0.40; }
    bossIron.dark.metalness = 0.38; bossIron.dark.roughness = 0.62; bossIron.dark.envMapIntensity = 0.28;
    bossIron.track.metalness = 0.55; bossIron.track.roughness = 0.60; bossIron.track.envMapIntensity = 0.35;
  }
  const mHull = bossIron ? bossIron.hull : glTankMat('hull', base.hull, enemy, false);
  const mDark = bossIron ? bossIron.dark : glTankMat('dark', base.track, enemy, false);
  const mTur  = bossIron ? bossIron.turret : glTankMat('turret', base.turret || base.hull, enemy, true);
  const mTrack = bossIron ? bossIron.track : glTankMat('track', base.track, enemy, false);
  const mats = [mHull, mDark, mTur, mTrack];
  const flashMats = [mHull, mDark, mTur, mTrack];
  const rimCol = enemy
    ? (isBoss ? new THREE.Color(ironHex ? ironHex.trim : '#7498b1') : new THREE.Color(base.turret || base.hull).lerp(new THREE.Color(1, 1, 1), 0.72))
    : new THREE.Color(ART.tok.rim || '#FFF4DC').multiplyScalar(1.35);   // 玩家亮条：P1b-6 1.22→1.35，使三条通道在 H 合成（ACES+白点补偿）后都到 255（此前 B 通道约 251）
  const rimMat = glTankMat('rim', null, false, false, rimCol);
  mats.push(rimMat);
  const g = new THREE.Group();
  // fx=true：可读性叠加层（亮描边/发光小件/贴花/核心）→ layer 1，主相机可见，不进水面反射与阴影 pass
  const addMesh = (parent, geo, mat, fx) => { if(!geo) return null; const m = new THREE.Mesh(geo, mat); m.castShadow = !fx; m.receiveShadow = !fx; if(fx) m.layers.set(1); parent.add(m); return m; };
  addMesh(g, G.hull, mHull);
  // 受击白闪叠加壳（每车独立材质，M4：0→1 衰减 0.1s）
  const flashMat = new THREE.MeshBasicMaterial({ color:0xffffff, transparent:true, opacity:0, depthWrite:false, blending:THREE.AdditiveBlending });
  mats.push(flashMat);
  const flashMesh = new THREE.Mesh(G.hull, flashMat);
  flashMesh.scale.set(1.025, 1.02, 1.025); flashMesh.visible = false; flashMesh.renderOrder = 3; flashMesh.layers.set(1);
  g.add(flashMesh);
  const trackMesh = addMesh(g, G.track, mTrack);
  // 履带滚动：共享材质+共享贴图，渲染前按本车 offset 写回（避免每车一份贴图/材质）
  if(trackMesh){ trackMesh.onBeforeRender = function(){ if(mTrack.map) mTrack.map.offset.x = this.userData.treadX || 0; }; }
  addMesh(g, G.dark, mDark);
  addMesh(g, G.rimHull, rimMat, true);
  // 炮塔组：枢轴仍为 (-3hf, hullH3*hs, 0)
  const tg = new THREE.Group();
  tg.position.set(-3 * hf, HH, 0);
  g.add(tg);
  addMesh(tg, G.tur, mTur);
  addMesh(tg, G.turDark, mDark);
  addMesh(tg, G.rimTur, rimMat, true);
  // 炮管子组：后坐沿局部 -X 回退
  const bg = new THREE.Group();
  tg.add(bg);
  // v44 BOSS：真实炮管（原 4 管）改用冷钢枪灰材质以便全幅可读；几何/炮口/开火挂点不变，不新增炮管
  addMesh(bg, G.bDark, bossIron ? bossIron.barrel : mDark);
  addMesh(bg, G.bHull, mHull);
  let glowMat = null;
  if(G.bGlow){
    const lowQ0 = (OPT.perf | 0) === 0;
    glowMat = GL.tankMatCache && GL._glowMat ? GL._glowMat : null;
    if(!glowMat){
      glowMat = new THREE.MeshStandardMaterial({ color:0x0a0a0a, metalness:0.3, roughness:0.4, emissive:new THREE.Color(ART.tok.energy) });
      glowMat.emissive.multiplyScalar(2.0);
      glowMat.userData.cached = true;
      if(GL.tankMatCache) GL._glowMat = glowMat;
    }
    mats.push(glowMat);
    addMesh(bg, G.bGlow, glowMat, true);
  }
  // v44 BOSS 装饰装甲（主装甲 layer0 投影/受光；冷钢镶边/罩甲 layer1 仅主场景；无新灯/无新 pass）
  let bossArt = null;
  if(isBoss && G.bossArmor){
    const mBossArmor = glBossMat('armor', variant), mBossTrim = glBossMat('trim', variant);
    const armorMesh = addMesh(g, G.bossArmor, mBossArmor, false); armorMesh.name = 'bossArmor';
    const trimMesh = addMesh(g, G.bossTrim, mBossTrim, true); trimMesh.name = 'bossTrim';
    // 两片可动罩甲合并为 1 个 InstancedMesh（2 实例）→ 二阶段含细烟相对 v43 仍 ≤+6 calls
    const shroudMesh = new THREE.InstancedMesh(G.bossShroud, mBossTrim, 2);
    shroudMesh.name = 'bossShrouds'; shroudMesh.frustumCulled = false; shroudMesh.castShadow = false; shroudMesh.receiveShadow = false; shroudMesh.layers.set(1);
    tg.add(shroudMesh);
    const shroudSides = [-1, 1], shroudState = [], sd = new THREE.Object3D();
    for(let i = 0; i < 2; i++){
      const side = shroudSides[i];
      const st = { side:side, y:TH + 3.4 * sc + 4.05, z:side * 3.55, rotX:side * 0.40 };
      shroudState.push(st);
      sd.position.set(-0.5 * sc, st.y, st.z); sd.rotation.set(st.rotX, 0, 0); sd.scale.set(1, 1, 1); sd.updateMatrix();
      shroudMesh.setMatrixAt(i, sd.matrix);
    }
    shroudMesh.instanceMatrix.needsUpdate = true;
    const tris = g0 => (g0 && g0.index) ? Math.round(g0.index.count / 3) : 0;
    GL._bossStats = { armorTris:tris(G.bossArmor), trimTris:tris(G.bossTrim), shroudTris:tris(G.bossShroud) * 2, meshes:3 };
    GL._bossStats.trisTotal = GL._bossStats.armorTris + GL._bossStats.trimTris + GL._bossStats.shroudTris;
    bossArt = { armor:armorMesh, trim:trimMesh, shrouds:shroudMesh, shroudSides:shroudSides, shroudState:shroudState, _sd:new THREE.Object3D(), coreX:-0.5 * sc, coreY:TH + 3.4 * sc, mats:[mBossArmor, mBossTrim], lowMats:bossIron ? [[mHull,0.30],[mTur,0.30],[mDark,0.12],[mTrack,0.12],[bossIron.barrel,0.30]] : null, open:0, phase:false, lastLow:null };
  }
  // BOSS 核心球 + 旋转环（高度随 TH；M4 自发光分级由 glPoseTank 驱动）
  let core = null, coreMat = null, coreC1 = null, coreC2 = null, ring = null, ringMat = null;
  if(isBoss && G.core){
    // v44：品红/玫红只留给核心与相位；一阶段柔玫粉呼吸，二阶段过载亮玫红
    const BV = (typeof variant === 'string') ? v47BossById(variant) : null;   // v47：启用变体的核心/旋转环用主题色；基线保留品红
    coreC1 = new THREE.Color(BV ? BV.col2 : '#ffb0d0');
    coreC2 = new THREE.Color(BV ? BV.col : '#ff4f9d');
    coreMat = new THREE.MeshStandardMaterial({ color:0x050505, roughness:0.6, metalness:0.0, emissive:coreC1.clone(), emissiveIntensity:0.86 });
    mats.push(coreMat);
    core = new THREE.Mesh(G.core, coreMat);
    core.position.set(-0.5 * sc, TH + 3.4 * sc, 0); core.castShadow = false; core.layers.set(1);
    tg.add(core);
    if(G.ring){
      ringMat = new THREE.MeshBasicMaterial({ color:new THREE.Color(BV ? BV.col : '#ff73ab').multiplyScalar(1.12), transparent:true, opacity:0.70 });
      mats.push(ringMat);
      ring = new THREE.Mesh(G.ring, ringMat);
      ring.position.set(-0.5 * sc, TH + 3.4 * sc, 0); ring.castShadow = false; ring.layers.set(1);
      tg.add(ring);
    }
  }
  // 附件发光小件
  let aux = null;
  if(auxSpec){
    const fb = ART.mat.fxBoost || 1;
    // v44 BOSS：原 gadget 的橙色 reactor 发光块改为受控玫红相位指示灯（暖橙留给玩家；不再出现未登记的橙/白暖块）
    const mat = new THREE.MeshBasicMaterial({ color:isBoss ? new THREE.Color(0.44, 0.14, 0.27) : new THREE.Color(auxSpec.rgb[0] * fb, auxSpec.rgb[1] * fb, auxSpec.rgb[2] * fb) });
    mats.push(mat);
    const pivot = new THREE.Group();
    pivot.position.set(auxSpec.x, auxSpec.y, auxSpec.z);
    g.add(pivot);
    const mesh = new THREE.Mesh(GL.boxGeo, mat);
    mesh.scale.set(auxSpec.sx, auxSpec.sy, auxSpec.sz);
    mesh.position.x = auxSpec.offX || 0;
    mesh.layers.set(1);
    pivot.add(mesh);
    aux = { kind:auxSpec.kind, pivot:pivot, mesh:mesh, sx:auxSpec.sx, sy:auxSpec.sy, sz:auxSpec.sz, baseY:auxSpec.y, offX:auxSpec.offX || 0, mat:mat, bossAux:isBoss };
  }
  // 徽记（前甲板平面，M5 起随光照）
  let decalMat = null;
  if(decalIdx){
    const tex = glGetDecalTex(decalIdx);
    // P1-5：徽记基色降为暖象牙 85%、roughness 0.7（随光照、不发白贴纸感）
    decalMat = new THREE.MeshStandardMaterial({ map:tex, transparent:true, depthWrite:false, opacity:0.84, roughness:0.72, metalness:0.0,
      polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2, color:(isBoss ? new THREE.Color('#93aec0') : new THREE.Color(ART.tok.ivory)).multiplyScalar(isBoss ? 0.72 : 0.66) });
    const dm = new THREE.Mesh(G.decal, decalMat);
    dm.scale.set(hullL * 0.28, 1, hullWd * 0.48);
    dm.position.set(hullL * 0.24, HH + 0.16, 0);
    dm.renderOrder = 2; dm.castShadow = false; dm.layers.set(1);
    g.add(dm);
  }
  return { group:g, turret:tg, barrels:bg, barrelBaseX:0, mats:mats, flashMats:flashMats, geos:[], trackMesh:trackMesh, flashMesh:flashMesh, flashMat:flashMat, flashT:0, core:core, coreMat:coreMat, coreC1:coreC1, coreC2:coreC2, ring:ring, ringMat:ringMat, glowMat:glowMat, size:sc, aux:aux, decalMat:decalMat, bossArt:bossArt };
}
/* G6 预热：为玩家 + 4 类敌人 + BOSS 预建几何模板/材质，避免首次出怪卡帧 */
function glPreheatTanks(){
  try{
    const jobs = [];
    const hc = PAL[(OPT.col && OPT.col.hull) | 0] || PAL[0], tc = PAL[(OPT.col && OPT.col.turret) | 0] || PAL[0], kc = PAL[(OPT.col && OPT.col.track) | 0] || PAL[0];
    jobs.push([{ hull:hc.col, turret:tc.col, track:kc.col }, OPT.load, 1, false, false, '']);
    for(const t of ['grunt', 'fast', 'sniper', 'heavy', 'boss']){
      const e = ET[t] || ET.grunt, look = ENEMY_LOOKS[t] || {};
      jobs.push([{ hull:e.col, turret:e.col2, track:e.dark }, look, e.size || 1, t === 'boss', true, t]);
    }
    for(const j of jobs){ const v = glBuildTank(j[0], j[1], j[2], j[3], j[4], j[5]); glDisposeTank(v); }
    GL.preheated = true;
  }catch(e){}
}

function glPoseTank(v, gx, gy, ang, tang, opts){
  opts = opts || {};
  v.group.position.set(gx - W/2, 0, gy - H/2);
  v.group.rotation.y = -ang;
  v.turret.rotation.y = -(tang - ang);
  // 受击白闪（M4）：每车独立叠加壳 0→1（0.1s 衰减），不再改共享材质的 emissive
  const nowT = S.t || 0;
  const dtF = Math.max(0, Math.min(0.05, nowT - (v._lastT === undefined ? nowT : v._lastT)));
  v._lastT = nowT;
  if(opts.flash && !v._wasFlash) v.flashT = 0.10;
  v._wasFlash = !!opts.flash;
  if(v.flashT > 0) v.flashT = Math.max(0, v.flashT - dtF);
  const kick = clamp((opts.kick || 0) / 0.12, 0, 1);
  v.barrels.position.x = -kick * 3.4 * (v.size || 1);
  if(v.trackMesh) v.trackMesh.userData.treadX = -(opts.tread || 0) * 0.05;
  if(v.flashMesh){
    const fa = v.flashT > 0 ? Math.min(1, (v.flashT / 0.10) * 1.25) : 0;
    v.flashMesh.visible = fa > 0.02;
    if(v.flashMesh.visible) v.flashMat.opacity = Math.min(1, fa * 0.8);
  }
  if(v.core){
    const ph = !!opts.phase2;
    if(v.coreC2){
      v.coreMat.emissive.copy(ph ? v.coreC2 : v.coreC1);
      v.coreMat.emissiveIntensity = ph ? (1.34 + 0.34 * Math.sin(S.t * 10.0)) : (0.86 + 0.11 * Math.sin(S.t * 4.0));
    }
    const k = ph ? (1 + 0.24 * Math.sin(S.t * 10)) : (1 + 0.08 * Math.sin(S.t * 4));
    v.core.scale.setScalar(k);
    if(v.ring){ v.ring.rotation.y = S.t * (ph ? 2.6 : 1.4); }
    if(v.ringMat){ v.ringMat.opacity = ph ? 0.95 : 0.70; }
  }
  if(v.bossArt){
    const B = v.bossArt, ph = !!opts.phase2;
    const p2t = Math.max(0, +opts.phase2T || 0);
    const openK = ph ? clamp(p2t / 0.26, 0, 1) : 0;
    const eo = openK * openK * (3 - 2 * openK);
    for(let i = 0; i < B.shroudState.length; i++){
      const s = B.shroudState[i];
      s.y = B.coreY + 4.05 - 1.25 * eo; s.z = s.side * (3.55 + 5.3 * eo); s.rotX = s.side * (0.40 + 1.04 * eo);
      B._sd.position.set(B.coreX, s.y, s.z); B._sd.rotation.set(s.rotX, 0, 0); B._sd.scale.set(1, 1, 1); B._sd.updateMatrix();
      B.shrouds.setMatrixAt(i, B._sd.matrix);
    }
    B.shrouds.instanceMatrix.needsUpdate = true;
    B.open = eo; B.phase = ph;
    const low = (OPT.perf | 0) === 0;
    if(B.lastLow !== low){
      B.lastLow = low;
      for(const m of B.mats){
        if(!m) continue;
        m.envMapIntensity = low ? 0 : (m.userData.bossEnv || 0.8);
        m.emissiveIntensity = low ? 2.1 : 1.0;
        m.needsUpdate = true;
      }
      if(B.lowMats){
        for(const [m, f] of B.lowMats){
          if(!m) continue;
          if(low) m.emissive.copy(m.color).multiplyScalar(f); else m.emissive.setRGB(0, 0, 0);
          m.needsUpdate = true;
        }
      }
    }
    glBossFxPose(v, ph, p2t, gx, gy, ang, opts.bossActive !== false);
  }
  if(v.glowMat) v.glowMat.emissiveIntensity = 1.05 + 0.20 * Math.sin(S.t * 4.2);
  if(v.aux){
    const a = v.aux;
    if(a.kind === 'turbo'){
      const p = 0.72 + 0.28 * Math.sin(S.t * 16 + gx * 0.05);
      a.mesh.scale.set(a.sx * (0.8 + 0.4 * p), a.sy * (0.7 + 0.6 * p), a.sz * (0.8 + 0.4 * p));
    } else if(a.kind === 'drone'){
      a.pivot.rotation.y = S.t * 1.8 + gx * 0.02;
      a.pivot.position.y = a.baseY + Math.sin(S.t * 3.2 + gy * 0.03) * 0.9;
      const p = 1 + 0.08 * Math.sin(S.t * 6);
      a.mesh.scale.set(a.sx * p, a.sy * p, a.sz * p);
    } else if(a.kind === 'radar'){
      a.pivot.rotation.y = S.t * 2.3 + gx * 0.02;
    } else if(a.kind === 'reactor' || a.kind === 'shield'){
      const p = 1 + 0.14 * Math.sin(S.t * 7 + gy * 0.04);
      if(a.bossAux){
        const k = !!opts.phase2 ? (1.08 + 0.18 * Math.sin(S.t * 10.0)) : 0.62;
        a.mesh.scale.set(a.sx * 0.50 * p, a.sy * 0.62 * p, a.sz * 0.60 * p);
        if(a.mat) a.mat.color.setRGB(0.74 * k, 0.20 * k, 0.43 * k);
      } else a.mesh.scale.set(a.sx * p, a.sy * p, a.sz * p);
    }
  }
}
function glDisposeTank(v){
  // 几何模板与共享材质常驻缓存（G6/M3）；只销毁每车独立材质（盾/核心/附件/贴花）
  for(const m of v.mats){
    if(!m) continue;
    if(m.userData && m.userData.cached) continue;
    try{ if(m.map && !(m.userData && m.userData.keepMap) && m.map !== GL.treadTex) m.map.dispose(); m.dispose(); }catch(e){}
  }
  if(v.decalMat){ try{ v.decalMat.dispose(); }catch(e){} }
}
function glUpdateTanks(){
  GL._bossFrame = (GL._bossFrame || 0) + 1;
  const active = new Set();
  if(S.mode !== 'over' || P.hp > 0){
    let v = GL.tanks.get(P);
    if(!v){
      const hc = PAL[(OPT.col && OPT.col.hull) | 0] || PAL[0];
      const tc = PAL[(OPT.col && OPT.col.turret) | 0] || PAL[0];
      const kc = PAL[(OPT.col && OPT.col.track) | 0] || PAL[0];
      v = glBuildTank({ hull:hc.col, turret:tc.col, track:kc.col }, OPT.load, 1, false, false);
      GL.tanks.set(P, v); GL.scene.add(v.group);
    }
    glPoseTank(v, P.x, P.y, P.ang, P.tang, { flash:P.flash > 0, kick:P.fireKick || 0, tread:P.tread || 0, phase2:false });
    v.group.visible = true;
    active.add(P);
  }
  for(const e of enemies){
    let v = GL.tanks.get(e);
    if(!v){
      const look = ENEMY_LOOKS[e.type] || ENEMY_LOOKS.grunt || {};
      v = glBuildTank({ hull:e.col, turret:e.col2, track:e.dark }, look, e.size || 1, e.type === 'boss', true, e.type, (e.type === 'boss' && v47BossIsVar(e)) ? e.variant : undefined);
      GL.tanks.set(e, v); GL.scene.add(v.group);
    }
    glPoseTank(v, e.x, e.y, e.ang, e.tang, { flash:e.flash > 0, kick:e.fireKick || 0, tread:e.tread || 0, phase2:!!e.phase2, phase2T:e.phase2T || 0, bossActive:!(e.spawn > 0) && !v47BossHidden(e) });
    v.group.visible = !(e.spawn > 0) && !v47BossHidden(e);   // v47.1：潜鳄下潜期间隐藏本体（只留地面白环/涟漪）
    active.add(e);
  }
  for(const [key, v] of GL.tanks){
    if(!active.has(key)){ GL.scene.remove(v.group); glDisposeTank(v); GL.tanks.delete(key); }
  }
  if(GL.bossFx && GL.bossFx.stamp !== GL._bossFrame) glBossFxClear();
}

function glUpdateBullets(){
  const dummy = GL.dummy; let nf = 0, ne = 0;
  for(const b of bullets){
    if(b.dead) continue;
    dummy.position.set(b.x - W/2, bulletZ3, b.y - H/2);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(6.2, 5.2, 6.2);
    dummy.updateMatrix();
    if(b.friendly){ if(nf < 420) GL.bf.setMatrixAt(nf++, dummy.matrix); }
    else { if(ne < 520) GL.be.setMatrixAt(ne++, dummy.matrix); }
  }
  GL.bf.count = nf; GL.be.count = ne;
  GL.bf.instanceMatrix.needsUpdate = true; GL.be.instanceMatrix.needsUpdate = true;
}

/* 动态点光：从现有 lights 数组里取最强的 4 个，真实照亮地面/墙面/坦克 */
/* W30：H 管线下非熔炉主题的灯光倍率（仅作用于受光材质：地面/墙/车体受光面；unlit 亮条/2D 环/描边/自发光不受影响）
   主题索引：0 荒野 / 1 熔炉 / 2 泥沼 / 3 废墟 / 4 砂岩；熔炉/废墟 1.0（维持原亮度） */
function glThemeLightMul(){
  if(!(GL && GL.hdr && GL.hdr.enabled && !GL.hdr.forcedOff && (OPT.perf | 0) >= 1)) return 1;
  const t = S.theme | 0;
  return t === 2 ? 0.88 : (t === 4 ? 0.91 : (t === 0 ? 0.93 : 1));
}
function glUpdatePointLights(){
  const pls = GL.pointLights; if(!pls) return;
  const LT = ART.light, thMod = (S.theme === 1 && LT.theme1) ? LT.theme1 : null;
  const pMul = LT.pointBase * (thMod ? (thMod.pointMul || 1) : 1) * glThemeLightMul();
  const arr = lights.slice().sort((a, b) => (b.life / b.max) * b.r - (a.life / a.max) * a.r);
  for(let i = 0; i < pls.length; i++){
    const L = arr[i], pl = pls[i];
    if(!L){ pl.intensity = 0; pl.position.set(0, -500, 0); continue; }
    const a = clamp(L.life / L.max, 0, 1);
    const rgb = LT.pointTints[L.tint] || LT.pointTints[0];
    pl.color.setRGB(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255);
    pl.position.set(L.x - W/2, 16, L.y - H/2);
    pl.distance = Math.max(70, L.r * 6.0 * LT.pointDistMul);
    pl.intensity = a * pMul;
  }
}
