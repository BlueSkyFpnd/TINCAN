'use strict';
/* ============================================================
   TINCAN / 铁罐  v2
   内部逻辑分辨率 960x540，30px 瓦片，26px 坦克。
   后备缓冲按设备像素整数倍渲染；地板与滤镜离屏烘焙。
   ============================================================ */
const cv  = document.getElementById('cv');
let ctx = cv.getContext('2d', { alpha:true });
const T = 30;                       // 瓦片边长（逻辑单位）
const GH_MIN = 14, GH_MAX = 21;     // 纵向行数允许范围
let W = 960, H = 540, GW = 32, GH = 18;   // 世界尺寸随屏幕比例变化
const VER = 'v47.2.0';
