/* ---------- 地图 ---------- */
let grid = new Uint8Array(GW*GH);
const BRICK=1, STEEL=2, GRASS=3, WATER=4;
let flowDirty = true, flowT = 0, flowDist = null, flowDirX = null, flowDirY = null;
let mapVer = 0;   /* v46.1 perf P2：网格变更计数（setTile / remapGrid / fit / newGrid 递增），供 glUpdateWalls 脏检查 */
const FLOW_DIRS = [[1,0,10],[-1,0,10],[0,1,10],[0,-1,10],[1,1,14],[1,-1,14],[-1,1,14],[-1,-1,14]];
function setTile(gx,gy,v){
  if(gx>=0&&gy>=0&&gx<GW&&gy<GH && grid[gy*GW+gx]!==v){ grid[gy*GW+gx]=v; flowDirty=true; mapVer++; }
}
function tileIdx(gx,gy){ if(gx<0||gy<0||gx>=GW||gy>=GH) return STEEL; return grid[gy*GW+gx]; }
function tileAt(x,y){ return tileIdx((x/T)|0, (y/T)|0); }
function solidTile(gx,gy){ const t=tileIdx(gx,gy); return t===BRICK||t===STEEL; }

function newGrid(){
  grid.fill(0);
  mapVer++;
  for(let x=0;x<GW;x++){ setTile(x,0,STEEL); setTile(x,GH-1,STEEL); }
  for(let y=0;y<GH;y++){ setTile(0,y,STEEL); setTile(GW-1,y,STEEL); }
}
/* 全部使用暖色系，五个主题靠色相区分而非冷暖 */
const THEMES = [
  { n:'荒野', base:'#1e1218', cell:'#33202a', grid:'rgba(240,150,140,0.10)', tint:[205, 95, 90, 0.09], fog:[34, 20, 30], light:[255,150,185] },
  { n:'熔炉', base:'#1c0c06', cell:'#331508', grid:'rgba(255,135,60,0.11)',  tint:[230, 80, 25, 0.13], fog:[30, 12, 8],  light:[255,150,80] },
  { n:'泥沼', base:'#141009', cell:'#241a0e', grid:'rgba(180,140,85,0.085)', tint:[130, 92, 45, 0.09], fog:[18, 18, 12], light:[190,220,130] },
  { n:'废墟', base:'#1a1108', cell:'#301d10', grid:'rgba(235,160,95,0.10)',  tint:[180, 95, 35, 0.11], fog:[28, 17, 10], light:[255,180,110] },
  { n:'砂岩', base:'#1d1012', cell:'#351f1e', grid:'rgba(250,170,150,0.10)', tint:[215, 120, 100, 0.10], fog:[30, 18, 20], light:[255,170,135] }
];

