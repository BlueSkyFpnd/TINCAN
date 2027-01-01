# KNOWN LIMITATIONS / 已知限制 v49.2.0

> 版本：**v49.2.0 · 2027-01-02 · 已发布（2027-01-02，GitHub 上线；itch 未动）** —— 入口 `index.html` = `index.v49.2.0.html` ＝ **1,199,241 字节**，SHA-256 `9B163F80C7643DB2FBF838FE81283FC943C1721FB63CB2039CC27F55251FD8BB`，**64 个 src 模块**，scriptBytes 1,197,679（19,430 行）；发布提交 `4d5a3abe7e556ed6c319f69c846ebc61e83c7c8f`（`4d5a3ab`，5 files changed +19,471/−7）；`dist/TINCAN-v49.2.0.zip` 1,355,170 B / `89B3EFE8…FA65`（17 条目 / 3,606,872 B）；Actions `smoke` `53175213124` success、`pages build and deployment` `53175211707` success、Pages `built@4d5a3ab`（updated_at 2027-01-01T17:45:13Z）；GitHub Release `v49.2.0` Latest published 2027-01-01T17:45:37Z；线上冒烟 `ver=v49.2.0` 0 异常（r1、性能已填：r1 16 步 / 18 套件 / 1,421 条全过；性能 1 轮 60 s avgFps 235.5，与基线持平）；回填提交 `docs: record v49.2.0 release`（`eb261fe`，已 push）。上一正式版为 v49.1.1（`index.v49.1.1.html` 1,189,091 B / `74886648…F8EC4`，保留回退）；**itch 仍暂停同步**——**itch 停留 v49.1.0**（v49.1.1 与 v49.2.0 均未动 itch）。
> 本文件只列 v49.2.0 的相对变化、范围外未做项与验证边界；v49.1.1 的 R3 相机限制全部沿用（详见 `docs/KNOWN_LIMITATIONS_v49.1.1.md` §一）；v49.1.0 / v49.0.0 内容包（进化/合成 + 自定义挑战码 UGC）与 v48.1.0 / v48.0.0 及更早的完整披露见 `docs/KNOWN_LIMITATIONS_v49.1.0.md` → `v48.1.0` → `v48.0.0` → … → `v44.1.0`。
> v48.1.0 / v48.0.0 的边界**全部继承**：主题 6「霜港」仍为占位（`59-v48-themes.js`）、无周榜 / 联网 / 云同步 / 后端、挑战码不防作弊、回放不写每日记录、周常 / Boss Rush 不发 BOSS 与波次徽章、无尽不发 Heat 解锁与 `asc_*`、手柄不覆盖教程 / 引导遮罩 / `keysPanel` 改键 / 挑战码浮层、成绩卡系统字体与下载降级、`tools/qa` 本地验收不进 CI、英文 UI 未经英语母语审校、多标签页读改写覆盖等。本版**未**新增成就、设置行、按键动作、主题或既有玩法数值。

## 一、2.5D 打磨（v49.2.0 新增 / 修复）

### A. GL 定向补齐（看板 / 环境）——仅 GL 路径

- **只在 GL**：`boardRim`（4 边框）、`underMesh` / `underMat`、`baseMat` tile、`scene.fog` 全部在 WebGL 路径；**2D 回退不绘制**，2D 视觉与 v49.1.1 相同（无缝、无远景贴图）。`?gl=0` / 关闭 3D 渲染时无这些对象。
- **`floorMat.side` 改 `FrontSide`**：顶面视角被地板遮住（原 `DoubleSide`）；底面展示（180°）与水面镜像相机改由 `underMesh` 接管 —— 从底面看是 `underMesh` 的程序化金属面板（4×4 面板 + 接缝 + 铆钉 + 斜向加强筋），**不再是顶面烘焙贴图**；单面贴花 / 阴影 / 水面在底面仍不绘制（沿用 v49.1.0 底视边界）。underMesh 为朝下单面材质，顶面视角不可见（被地板遮住）。
- **`boardRim`**：`thick = 16` 世界 px、`edge = 5`，`y ∈ [−16.05, −0.05]`；布局在 `floorSig` 变化时重排 —— 边框只做「看板厚度」观感，不是碰撞体、不参与瞄准 / 射线 / `glToWorld`。
- **`underMat` 512² / `baseMat` 256² 贴图为程序化生成**（非外部资源）；`baseMat` tile 随主题 `th.base` tint、repeat 随 `W+700 / H+700` 重算 —— 不同主题观感不同，未逐主题像素签字。
- **`scene.fog = Fog(色, 1900, 5600)`**：只作用于内置标准 / 基础材质，**不影响自定义 `ShaderMaterial` FX**（粒子 / 光晕 / 炮口焰等自写着色器不受雾影响，属预期）；「近景不变」按参数（近平面 1900）保证，未做逐帧像素比对。
- **新增 5 个 Mesh**（4 rim + 1 underMesh）：未改既有 draw call 结构；**性能影响已测**（1 轮 60 s：avgFps 235.5、calls 均 85.1〔基线 82.9 / 73.5，+2.2 属同量级〕、tris 均 10,487.3、heap max 29.01 MB、pageErrors 0 → 与基线持平；`docs/perf/PERF_SUMMARY_v49.2.0.md`）；仅默认 tilt 33°、未采样 85° / 180° / 手柄相机。
- 已知：`v492BoardLayout()` 只在初始化 / `floorSig` 变化（主题、尺寸）时重排；窗口拖动 resize 走既有 `fit()` → `floorSig` 路径，未单独做极端比例核对。

### B. FX camera-facing billboard ——只覆盖 5 类

- **纳入本档**：炮口焰（muzzle）、冲击环（ring）、火球（fire）、BOSS 烟（boss smoke）、点光光晕（overlay2d 正圆）。实例几何不再预旋转贴地；环 / 火球 `quaternion = camera.quaternion`（火球保留屏幕内 `rotateZ` 自转）；炮口焰 `camera.quaternion × qz(roll)`（roll 使焰沿炮管屏幕投影方向）；BOSS 烟 `camera.quaternion × qz(自转角)`、`scale = (sz*1.28, sz*0.92, 1)`。
- **未纳入本档（仍贴地 / 2D）**：烟 / 尘 / 余烬 / 闪光粒子池（`pAlp / pAdd` InstancedMesh）、弹壳（`48` 已自有确定性序列）、履带印、焦痕、水面 / 墙根；**2D 回退不变**。在自由视角（尤其俯仰 70–85° / 底面）下这些仍按贴地 / 平面投影呈现。
- **点光光晕**：仅 GL FX 启用时正圆（`ctx.drawImage(img, p.x − r*Z, p.y − r*Z, 2rZ, 2rZ)`）；非 GL FX 路径保持原椭圆（乘 `COS_TA`）。
- **只保证朝向相机**：billboard 不改变特效的时序 / 数量 / 生命周期 / 碰撞语义；倾斜 70° + yaw 30° 由 `v492` smoke B2 验证 `|quat·camQuat| ≈ 1`、`scale = (2rad, 2rad, 1)`；未逐角度像素比对（如 85°、180° 展示下的全部 5 类观感只做截图目检：`v492/qa/shots/v492-gl-tilt70-fx.png` 等）。
- 炮口焰 `roll` 由炮管世界方向投影得到：炮管与相机视线近乎平行时（正对炮口）`atan2(sy, sx)` 退化，roll 不稳定（视觉细节，未特判）。

### C. 随机流修复（`grnd` 共享流）——边界与影响

- **boot 兼容**：`v492BootCompat = true` 期间（`fit(); rebuildFilters();` 之前）视觉仍走 `grnd()`，以保持 v46.0.0 集成基线逐字节；`63-main-loop.js` 在 `fit(); rebuildFilters();` 之后置 `false`，启动后视觉全部走私有无状态流（`grndVis / rndV / rndiV`）。探针：load 28,141 次、+120 帧 28,426、+540 帧 29,817，与 v49.1.1 完全一致。
- **私有无状态流 `_grndVis = grndMake(0x51ED5EED)`**：种子固定、不随对局种子变化 → 不同对局的视觉随机（shade 填充 / 地板噪声 / 爆炸尘等）序列相同（观感一致、可复现）；不是玩法随机，不影响「同码同局」的玩法确定性。
- **`grnd()` 共享流本身仍存在**（boot 期与非视觉代码仍用）；本版只把**视觉消费**移出共享流。`39 / 43 / 48` 原本就自有确定性序列，未改。
- **与 v49.1.1 具体某局相比结果可能不同**：旧版视觉泄漏会消耗玩法随机数（如旧版 2D 每次 `refreshView` +1,576、每次 `rebuildFilters` +1,576 次 `grnd`；拖相机 / 缩放 / 重排即扰动）；移除后同一操作序列的随机序列改变 → 某局的具体展开不同，**属修复**。普通 Heat 0 集成基线（auto 静止）仍逐字节 === v46.0.0（`qa_v47_integration` 1.3–1.5 已通过：r1 integration 64/64）。
- **同种子 `gl=1` vs `gl=0` 初始与 +90 帧签名逐字节一致**（`v492` smoke C4）——对局中移动 / 开火不再因 GL / 画质档不同而改变玩法随机序列；但 **GL 与 2D 的渲染画面不同**属预期（只保证玩法签名一致）。
- **旧 v49.1.1 续玩档**：`tincan.run` 结构不变；读档后玩法随机流起点按新规则（私有流）运行 —— 续玩档的后续展开与「旧版继续玩」可能不同（属修复）；未做跨版本逐帧比对。

### D. 手柄相机绑定（`LB` 修饰键）——边界

- **只有 `LB`（button 4）修饰键**：按住时 —— 右摇杆环绕（110°/s）/ 俯仰（55°/s，死区 0.22）；D-pad 上 / 下缩放（0.55/s 连续累积，1.0–2.0×）；`LB + B` 复位 `yaw 0° / tilt 33° / zoom 1.4×`；`LB` 按住时右摇杆**不瞄准**（`PAD.aim=false`）、`A` **不冲刺**。不按 `LB` 时右摇杆仍瞄准、D-pad / 左摇杆移动、A 冲刺等**全部与 v49.1.1 一致**。
- **没有独立手柄提示 / 新首用提示**：手柄操作相机时沿用现有 HUD（`v491HudT` 续期显示 `视角 / 倾斜 / 缩放`）；`tincan.guide.camTip` 仍为 2（不重弹）。未做手柄专用提示条或教程页。
- **不进 `OPT.keys` / 改键面板**：`LB` 为固定修饰（非 9 个可重绑定动作之一）；无新键位 / 字号。手柄映射为 **`LB` + 右摇杆 + D-pad 上 / 下 + B**；**没有**为相机单独提供「仅 LB 单独按」的其它功能（无 LB 单按行为）。
- **展示模式（`X` 进入的 180°）中的手柄**：`v491CamTick` 补调 `pollGamepad()` —— **`Start` / `Back` / `B` 退出展示**（不弹暂停、不触发其它手柄动作）；`LB + 右摇杆` 仍可转 yaw（tilt 固定 180°）；D-pad / A / RT 等其余手柄动作屏蔽。**手柄不能进入展示**（`X` 仍为键鼠；展示进入条件不变）。
- **实体手柄**：无实体手柄实测（沿用 v48.1 边界：`simPad` 注入 + 标准 Gamepad API 映射）；个别手柄 `button 4` 标的不是 LB（非标准映射）时不保证语义。
- **`padInfo()`**：新增 `camMod / camX / camY / camZoom` 为附加字段，旧字段不变（QA / 调试用）。

### E. 触屏右摇杆瞄准过 YAW 修正（`12-player.js`）

- 仅修 **右半屏瞄准方向**：`want = atan2(−dx*SIN_YAW + dy*COS_YAW, dx*COS_YAW + dy*SIN_YAW)`（与手柄 `PAD.ang` 同式）；`yaw ≠ 0` 时旧实现漏了 yaw 变换会偏离，现修正（`v492` smoke E1：`yaw=30°` → `P.tang ≈ −30°`；旧实现 0）。
- 不改触屏移动 / 冲刺 / 双指视角手势 / HUD 按钮；未做真机触屏复测（`simPad` / CDP 指针事件验证），沿用既有触屏边界。
- 已知：`P.tang` 的语义与手柄 `PAD.ang` 对齐；若既有触屏习惯在 `yaw ≠ 0` 时靠手感补偿，现在方向会「变正确」——属修复。

## 二、继承边界（v49.1.1 R3 相机等摘要）

- **v49.1.1 R3 相机语义不变**：可玩俯仰 **0–85°**（`V491_TILT_MAX=85`，不再 360° 环绕 / 270–360° 倒挂区不可达；85–90° 不可停；90° 仅进出 180° 展示的过渡经过；±2.9° 内 `cos` 夹 ±0.05 为近似）；**`X` 的 180° 看板底面展示**固定 180°（冻结对局、屏蔽玩法输入、不记成绩、不弹暂停菜单；`X` / `Esc` / 双击中键退出；展示中旋转的 yaw 在 X / Esc 退出时恢复，双击中键退出并复位；`?tilt=180` 不能打开展示）；展示期间 `OPT.tilt` 仅内存 180、`saveOpt()` 写回进入前可玩俯仰（内层 `try/catch`：加载期旧档清洗早于 62 模块执行、`v491Showcase` TDZ 时按非展示模式落盘）；旧 v49.1.0 存档 `tilt>85` 读档夹 85°；2D 回退只 0–85° + 180°（风格化近似）；`tincan.guide.camTip` 仍为 2。**本版新增**：展示中手柄 `Start / Back / B` 退出、`LB + 右摇杆` 转 yaw（tilt 固定 180°）；手柄不能进入展示。详见 `docs/KNOWN_LIMITATIONS_v49.1.1.md` §一。
- **v49.1.0 / v49.0.0 沿用**：`grnd()` 共享流（boot 期仍用，见 §一 C）；yaw 360°；缩放 1.0–2.0×；`V`（0↔40）与 Back 切视角；GL 底面光照 / 水面关反射 / 2D 风格化底面；进化只在 `clickCard` 触发 / 源线满级封存 / 含军械库卡配方受持有门控 / 无独立图鉴；自定义挑战码只编码 seed + 词缀 + 难度（20-bit 校验，**不是防伪 / 防作弊**）、无昵称 / 后端 / 排行榜 / 云同步、custom 不写续玩 / 战绩 / 成就 / 徽章、`tincan.custom` best ≤32 码、recent ≤8、浮层仍是 HTML DOM、手柄不覆盖输入与精选行点击、浮层高度 340 在极小视口可能溢出。详见 `docs/KNOWN_LIMITATIONS_v49.1.0.md` §二 与 `v49.1.1.md` §五。
- **v48.1.0 / v48.0.0 边界全部继承**（见文件头）；主题 6「霜港」未做；成绩卡系统字体与下载降级；英文 UI 未经母语审校；`tools/qa` 本地验收不进 CI。

## 三、工程 / 测试边界（候选阶段）

- **`v492/qa/v492-smoke.mjs` 不在 CI**：位于仓库外 `v492/qa/`（需 Node ≥ 22 + 本机 Chrome/Edge）；**15 条（A1 / B1 / B2 / C1–C4 / D1–D5 / E1 / E2 / Z）15/15 PASS**（`v492/v492-smoke-r3.log`：`SUMMARY: pass=15 fail=0 total=15`）。`v491/qa/freelook-smoke.mjs` 旧 68 条在 v49.2.0 仍 **68/68 PASS**（`v492/freelook-v492.log`：`pass=68 fail=0 total=68`）。CI 仍只跑 `build --check` + `build.test`（T1–T5）+ `tools/ci-smoke.mjs`（13 项）；`npm run qa` 仍为本地验收（daily2 112 + modes 122），不含 v49 / v49.1 / v49.2 的新 QA。
- **全套回归 r1（已填）**：`v492/run-qa.mjs r1` **16 步 / 18 套件 / 1,421 条全过，`allOk=true`**（日志 `v492/run-qa-r1.log`、`v492/logs-r1/`）：verify-v491 ALL PASS（qa_daily 89/89、qa_i18n 132/132、ci-smoke 13/13）；freelook 68/68；v492 15/15；pad 98/98；access 47/47；boss3 94/94；elite 58/58；armory2 99/99；integration 64/64（1.3–1.5 普通 Heat 0 逐字节 === v46.0.0 仍过）；extra 26/26；qa_v48_daily2 112/112；qa_v48_modes 122/122；test-pad481 112/112；test-ux481 58/58；qa_v49_evolve 88/88；qa_v49_custom 126/126；合计 1,421。适配：v49 harness 副本版本锚 `v49.1.1` → `v49.2.0`（12 个 `.mjs`，备份 `v492/qa-backup-v49.1.1/`）；`v491/release` 刷新；旧断言零改动；r1 无失败、无代码改动。
- **性能（已填）**：v49.2.0 已采样 **1 轮 60 s**（`v49.2-final-a-r1`；`v46.1/perf/perf-spike.mjs`，2560×1600 / qlt=2 / gl=1 / yaw=40 / demo=1 / wave=1 / art=rustforge；日志 `v492/perf/perf-a.log`、原始 `v492/perf/raw/v49.2-final-a-r1.*`；`docs/perf/PERF_SUMMARY_v49.2.0.md`）：avgFps **235.5**、dt p50/p95/p99/p99.9/max **4.2 / 4.3 / 4.3 / 33.4 / 175.1 ms**、work mean **1.57 ms**、calls 均 **85.1**（p50 75 / p95 171 / max 200）、tris 均 **10,487.3**（max 25,190）、heap max **29.01 MB**、longtasks **3**、pageErrors 0 / probeErrors 0 / ltErr null、loadMs 4,990、elapsed 67.74 s、wave 1–6（finalState wave 6）。对比 v49.1.0 官方两轮 avgFps **232.72 / 237.05**、calls 均 82.9 / 73.5、tris 均 10,961 / 9,465、work mean 1.59 / 1.38 ms、heap max 28.25 / 29.87、longtasks 6 / 2 → **持平、无明显回归**（calls 均 +2.2 属同量级）；**仅 1 轮、仅默认 tilt 33°、不移动相机**；85° / 180° / 手柄相机未采样；v49.1.1 未重采样。
- **发布信息（已回填）**：发布提交 **`4d5a3abe7e556ed6c319f69c846ebc61e83c7c8f`**（`4d5a3ab`，5 files changed +19,471/−7；push `65e73b6..4d5a3ab main -> main`）；Actions `smoke` run `53175213124` success、`pages build and deployment` run `53175211707` success、Pages `built@4d5a3ab`（updated_at 2027-01-01T17:45:13Z）；GitHub Release `v49.2.0` Latest published 2027-01-01T17:45:37Z（target `4d5a3ab`，body 18,070 字符，资产 digest `sha256:89b3efe8…fa65`）；线上 curl：`index.html` / `index.v49.2.0.html` 200 / 1,199,241 B / `9B163F80…D8BB`、`index.v49.1.1.html` 200 / 1,189,091 B / `74886648…F8EC4`、`index.v49.1.0.html` 200 / 1,180,252 B / `09CC96E8…9C8674`、`manifest.json` 200 / 1,406 B（`TINCAN 铁罐 v49.2.0`）、`sw.js` 200 / 1,063 B（`tincan-v49.2.0`）、`package.json` 200 / 448 B（`49.2.0`）、`dist/TINCAN-v49.2.0.zip` 200 / 1,355,170 B / `89B3EFE8…FA65`；线上真机冒烟 `ver=v49.2.0` / `title="TINCAN v49.2.0"` / `renderGL=true` / `sw=true` / `tiltMax=85` / 0 异常（含结构探测与展示 180 / 退出验证）；`index.v49.2.0.html` 1,199,241 B；根 PWA 三件已切 v49.2.0（1,406 / 1,063 / 448 B）；回填提交 `docs: record v49.2.0 release`（`eb261fe`，已 push）。完整明细见 `docs/project/RELEASE_RECORD_v49.2.0.md`。
- **itch 仍暂停**：v49.2.0 只发 GitHub；**itch 停留 v49.1.0**（v49.1.1 与 v49.2.0 均未动 itch）；itch 无包 / 描述 / 安装说明 / Devlog / 截图更新。见 [docs/ITCH_PAGE.md](ITCH_PAGE.md) §25（与 §24）。

## 四、未覆盖验证

- **实体手柄 / 触屏**：手柄相机只用 `simPad` 注入 + 标准映射验证（无实体手柄）；手柄 `LB` 多键组合（LB+右摇杆+摇杆 D-pad 同时）只覆盖冒烟 D1–D5；触屏 yaw 修正仅 E1（`yaw=30°`）单元验证，**未做真机触屏复测**。
- **GL 观感 / 像素级**：A 的 rim / underMesh / base tile / fog 与 B 的 5 类 billboard 仅由 `v492` smoke 的断言 + 截图目检（`v492/probe/shots/v492-gl-{default33,fx,tilt70,tilt85,showcase180}.png`、`v492-2d-default33.png`、`v492/qa/shots/v492-gl-tilt70-fx.png`、`v492/qa/shots/v492-2d-default33.png`），**未逐主题 / 逐角度像素比对**；底面 180° 展示下 underMesh 与 v49.1.1 的差异未做回退对照截图；雾只作用于内置材质的效果未逐帧核。
- **性能**：仅 1 轮 60 s（默认 tilt 33°）；新增对象对长局 / 低端机 / 移动端 / 2D 回退（应无变化）/ 85° · 180° 展示 / 手柄相机操作未测。
- **随机流**：C1–C4 覆盖 refreshView / rebuildFilters / buildFloorCells / 爆炸 / 炮口 / 履带尘 / gl1 vs gl0 签名；**未做**跨版本（v49.1.1→v49.2.0）某局逐帧对照（属预期：旧泄漏移除后结果可能不同）；续玩档跨版本随机流同样未对照。
- **展示模式中的手柄**：D5 只验证 Start 退出（paused=false、tilt 回可玩带）；Back / B 退出与 LB+右摇杆转 yaw、D-pad/A 屏蔽为代码路径断言（`v492` smoke 的 D 组 / `v491` 68 条），未做全套组合。
- **极端视口 / 多标签页**：HUD pill 宽度、滑条精度沿用既有边界；多标签页 `tincan.guide.camTip` / `tincan.opt` 读改写后写覆盖（与既有键同口径）。

## 五、继承边界（v48.1.0 / v48.0.0 摘要）

- 主题 6「霜港」未做（`59-v48-themes.js` 占位）；周榜 / 联网 / 云同步 / 账号 / 后端防作弊无；挑战码（每日码）只编码日期（20 bit 校验）。
- v48 模式边界：每日带 1 条词缀、回放不写每日记录 / 连续 / 徽章、周常 / Boss Rush 不发 BOSS 与波次徽章、无尽不发 Heat 解锁与 `asc_*`、`tight_draft` 换一批限次只约束常规清波抽卡、深潜 50 波后启动、200 波封顶。
- 界面 / 输入：`M` 固定快捷键不进 `OPT.keys`；手柄不覆盖教程 / 引导遮罩、`keysPanel` 改键、挑战码输入浮层；640×360 下焦点提示 pill 与底部文字可能轻微重叠；焦点不随鼠标点击清除。
- 成绩卡：系统字体无嵌入、`<a download>` 被拦截 / `toDataURL` 失败降级为失败 toast、无 Web Share / 剪贴板贴图、仅本机生成。
- 解锁进度 `bestWave` 为稳健口径；`tincan.guide` 仅一次性引导标记。
- 平衡：v48.1 仅测量未改数值（Boss Rush bot 0/32 与 AIM 4/32 全在简单难度、B/C 档无样本）；真人校准仍待玩家反馈。
- v47.2 / v47.1 / v47.0 / v46.1 / v46.0 / v44.1 的未闭合项（色弱只重映射 `enemyAlert` 一族、减少闪屏覆盖 10 处、设置 19 行小屏偏密、wilds 极端构筑观察项、mire Easy +13.3% 偏上沿、精英悬赏无持久悬赏环、新底盘 3D 无专属贴饰、新 BOSS 色值未经美术签字、FX 已知 WARN、36 局 / 长局 / 显存未闭合、换波整备 56–64 ms 停顿、约 23.5 MB 画布缓存等）全部继承，详见 `docs/KNOWN_LIMITATIONS_v48.1.0.md` 与 `docs/KNOWN_LIMITATIONS_v48.0.0.md`。

## 六、未做（留待后续）

- 档位 1 第二段其余视觉项：烟 / 尘 / 余烬 / 闪光粒子池（`pAlp / pAdd`）、弹壳、履带印、焦痕、水面 / 墙根 billboard 化；2D 回退 GL 化。
- ~~性能采样与 `PERF_SUMMARY_v49.2.0.md` 数字、全套回归 r1 逐套件结果~~ —— 已填（见 §三）；发布类字段已回填（发布提交 `4d5a3ab`）；85° / 180° 展示、手柄相机操作、长局 / 低端机 / 移动端性能未测。
- 手柄相机的 `zoom` 以外的映射（如 LB 单按 / 方向键组合）/ 手柄专用提示；实体手柄实测；触屏展示绑定（仍无）。
- 主题 6「霜港」；进化图鉴 / 配方说明屏；自定义挑战排行榜 / 云同步 / 反作弊；任何既有数值 / 阈值 / 公式调整；真人平衡校准；新成就 / 新设置行 / 新按键动作（保持 11 / 19 / 9）。
- itch 同步（**仍暂停**，v49.1.0 停留；待用户另行说明）；~~发布与线上回填~~ —— 已于 2027-01-02 完成（发布提交 `4d5a3ab`；GitHub Pages / Release `v49.2.0` 上线；**itch 未动**）；回填提交 `docs: record v49.2.0 release` 已由 Lead commit/push（`eb261fe`）。
