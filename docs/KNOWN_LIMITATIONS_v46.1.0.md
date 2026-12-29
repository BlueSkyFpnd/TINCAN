# KNOWN LIMITATIONS / 已知限制 v46.1.0

> 发布版本：**v46.1.0 · 2026-12-30**。入口 `index.html` = `index.v46.1.0.html`（846,193 字节，SHA-256 `F0C5FD1AADDC7B4DCAC27BA19EAAA0045A594739FFDA4677031F3DCDEC5CB2FE`）。
> 本文件只列 v46.1.0 的相对变化与残余；v46.0.0 的完整披露见 `docs/KNOWN_LIMITATIONS_v46.0.0.md`。

## 一、v46.1.0 修复后的残余

### 性能
- **已大幅改善**：换波/换主题整备阶段（between）单次最大暂停从 367–381ms 降至 **56–64ms**（3 轮 60s：3/4/5 次，总 149/192/232ms）；play 态 p99.9 33.3–37.4ms、avgFps 236.37/235.81/235.97。Lead 合并 A+C 后 1 轮：avgFps 236.08、p99.9 37.5ms、max 200.2ms（max 为 play 早期一次性项，基线同类）。
- **残余**：换波整备仍有 3–5 次、单次 56–64ms 的暂停；`play` 采样早期仍可见一次性长帧（约 184–203ms，属首次着色器编译/预热类，与基线同类，未完全消除）。性能复测仅默认画风（rustforge→forge 路径）+ wave1→6 + 本机 RTX 4060 Laptop/Chrome 159；五主题/长局/低端机/移动端未全量重测。
- **代价**：首屏预热 5 主题静态底与细节图使 loadMs 净增约 **+0.2–0.3s**；新增约 **23.5MB CPU 画布/纹理缓存**；未种子局随机序列有变化（每日挑战/`?seed=` 不变）；`?gl=0` 2D 回退不经过本次 GL 路径，未测性能。
- **画面等价**：11 波中 10 波 deco/walls/detail/材质逐字节相等；theme3 wave17 仅地面合成 1 像素 ±1 LSB（willReadFrequently 栅格舍入）；整帧 GL 差 234/128/133px（max 14/14/18）与基线自拍噪声同级（106px/max14）。`wallRust` 锈带沿用 v46.0.0 的“未乘实例色”渲染路径（去掉 `setColorAt`），观感与 v46.0.0 一致。

### 每日挑战（加固后的边界）
- 仍为纯本地记录（`tincan.daily` + `tincan.daily.hist` 最近 7 天；无排行榜/云同步）。`hist` 仅保留 7 条、升序，超过后最旧丢弃；当日相同日期重复归档会去重。
- 每日局不写 `tincan.run`（刷新即重开当日）；每日局 0 分死亡也计一次 `runs`；每日局已禁用暂停菜单与整备界面的跳波，但普通模式的跳波仍保留。
- 复制成绩依赖浏览器剪贴板权限：`navigator.clipboard.writeText` 失败时退回 `execCommand('copy')`，再失败显示提示（不中断结算）；http 非安全上下文的 `file://` 环境下可能只能走兜底，行为已测。
- 「近 7 日最佳」仅在每日结算副标题显示，不在标题按钮显示。

### 兼容 / 其他
- 新存储键：`tincan.daily.hist`；`tincan.run.S.usedRevive`。旧档缺省兼容；回退 v46.0.0 后这些字段被忽略，不影响旧版。
- `window.__v46` 测试钩子仍保留（含 `setDate` 等）；`VER='v46.1.0'`、title 同步。
- 继承 v44.1.0 的 FX WARN（muzzle 首用余量约 0.4ms、tread 冷启一次性约 +562.8ms 单次样本、damage/dash 视觉边界）与未闭合的 36run/长局/显存等项（见 v46.0.0/v44.1.0 文档）。
- 英文界面 132 项自动化 QA 通过（已适配 7-Day Best/Copy Result），仍未经英语母语者审校；`SETTINGS/PAUSED` 等既有英文标题保持原设计。
- CI 锚点：`tools/ci-smoke.mjs` 常量已为 v46.1.0 / `F0C5FD1A…B2FE` / 846193；以后每次改 `index.html` 必须同步更新，否则 CI 按设计 FAIL。
- 发布包 zip 内的文件与仓库对应文件需逐字节一致（见 RELEASE_RECORD）。
