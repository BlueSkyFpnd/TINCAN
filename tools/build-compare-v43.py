#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""build-compare-v43.py — 用 shots/v43_baseline（v42）+ shots/v43_compare（v43 终版 6b02abb）拼左右对比图册 → docs/compare/"""
import os, json, sys
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
B = os.path.join(ROOT, 'shots', 'v43_baseline'); V = os.path.join(ROOT, 'shots', 'v43_compare'); OUT = os.path.join(ROOT, 'docs', 'compare')
os.makedirs(OUT, exist_ok=True)
mb = json.load(open(os.path.join(B, 'manifest.json'), encoding='utf-8')); mv = json.load(open(os.path.join(V, 'manifest.json'), encoding='utf-8'))
sb = {s['key']: s for s in mb['shots']}; sv = {s['key']: s for s in mv['shots']}
FONT = 'C:/Windows/Fonts/msyh.ttc'; FONTB = 'C:/Windows/Fonts/msyhbd.ttc'
f_title = ImageFont.truetype(FONTB, 30); f_sub = ImageFont.truetype(FONT, 17); f_small = ImageFont.truetype(FONT, 15); f_tag = ImageFont.truetype(FONTB, 20)
TW, TH = 1024, 640; TOP = 66; BOT = 64; GAP = 0
W = TW * 2; H = TOP + TH + BOT
NAMES = {'title': 'ui_title', 'hud': 'ui_hud_wave07', 'wave07': 'wave07_regular_furnace', 'wave25': 'wave25_regular_sandstone', 'boss10': 'boss_wave10_furnace', 'boss20': 'boss_wave20_ruins', 'boss30': 'boss_wave30_wilds', 'swamp12': 'theme_swamp_wave12', 'garage': 'garage', 'cards': 'ui_cards_wave07', 'over': 'ui_over_wave07', 'qlt_mid': 'wave25_q1_mid', 'qlt_low': 'wave25_q0_low', 'gl0_wave07': 'gl0_2d_wave07', 'gl0_wave25': 'gl0_2d_wave25'}
CAT = {'title': 'UI', 'hud': 'HUD', 'wave07': '常规波', 'wave25': '常规波', 'boss10': 'BOSS', 'boss20': 'BOSS', 'boss30': 'BOSS', 'swamp12': '熔炉/泥沼·主题', 'garage': '车库', 'cards': 'UI', 'over': 'UI', 'qlt_mid': '画质档位', 'qlt_low': '画质档位', 'gl0_wave07': '2D 回退', 'gl0_wave25': '2D 回退'}


def params(q, probe):
    parts = [f'{k}={v}' for k, v in q.items()]
    s = '&'.join(parts) if parts else '（无 URL 参数）'
    if probe and probe.get('ffFrames'): s += f" · ff={probe['ffFrames']}帧({probe.get('ffSeconds')}s)"
    if probe and probe.get('settleMs'): s += f" · settle={probe['settleMs']}ms"
    return s


rows = []
for k, name in NAMES.items():
    if k not in sb or k not in sv:
        print('missing', k); continue
    b, v = sb[k], sv[k]
    canvas = Image.new('RGB', (W, H), (10, 12, 16)); d = ImageDraw.Draw(canvas)
    d.rectangle([0, 0, W, TOP], fill=(16, 20, 27))
    d.text((22, 10), 'v42 基线  index.v42.html', font=f_title, fill=(255, 176, 120))
    d.text((TW + 22, 10), 'v43 终版  index.v43.html @ 6b02abb', font=f_title, fill=(120, 214, 255))
    d.text((22, 42), f"场景：{b['name']}  ·  2560×1600 → 各缩至 {TW}×{TH}（1:1 保持宽高比）", font=f_sub, fill=(190, 198, 210))
    ib = Image.open(os.path.join(B, b['file'])).convert('RGB').resize((TW, TH), Image.LANCZOS)
    iv = Image.open(os.path.join(V, v['file'])).convert('RGB').resize((TW, TH), Image.LANCZOS)
    canvas.paste(ib, (0, TOP)); canvas.paste(iv, (TW, TOP))
    d.rectangle([0, TOP + TH, W, H], fill=(14, 17, 23))
    d.text((22, TOP + TH + 6), 'v42 参数：' + params(b.get('urlParams') or {}, b.get('probe')), font=f_small, fill=(170, 178, 190))
    d.text((TW + 22, TOP + TH + 6), 'v43 参数：' + params(v.get('urlParams') or {}, v.get('probe')), font=f_small, fill=(170, 178, 190))
    d.text((22, TOP + TH + 28), f"v42 场景：mode={b['scene'].get('mode')} wave={b['scene'].get('wave')} theme={b['scene'].get('theme')} 敌={b['scene'].get('enemies')} GL={b['scene'].get('renderGL')} qlt={b['viewport'].get('perfOpt')}", font=f_small, fill=(130, 138, 150))
    d.text((TW + 22, TOP + TH + 28), f"v43 场景：mode={v['scene'].get('mode')} wave={v['scene'].get('wave')} theme={v['scene'].get('theme')} 敌={v['scene'].get('enemies')} GL={v['scene'].get('renderGL')} qlt={v['viewport'].get('perfOpt')}", font=f_small, fill=(130, 138, 150))
    outn = f'compare_{name}.png'; canvas.save(os.path.join(OUT, outn), optimize=True)
    rows.append({'key': k, 'name': b['name'], 'cat': CAT.get(k, ''), 'out': outn, 'v42': os.path.relpath(os.path.join(B, b['file']), ROOT).replace('\\', '/'), 'v43': os.path.relpath(os.path.join(V, v['file']), ROOT).replace('\\', '/'), 'params': params(v.get('urlParams') or {}, v.get('probe')), 'v42scene': b['scene'], 'v43scene': v['scene']})
    print('composed', outn, os.path.getsize(os.path.join(OUT, outn)) // 1024, 'KB')

# index.md
L = []
L.append('# TINCAN v42 → v43 对比图册（docs/compare/）')
L.append('')
L.append('- 生成时间：' + __import__('datetime').datetime.now().astimezone().isoformat(timespec='seconds'))
L.append('- **左 = v42 基线**（`index.v42.html`，`shots/v43_baseline/`）；**右 = v43 终版**（`index.v43.html` @ `6b02abb`，`shots/v43_compare/`，采集于只读快照 `tmp/gate6_base/`）。')
L.append('- **方法**：用同一工具 `tools/shots-v43.mjs` 对两版重跑同一清单（`--file=<页面> --outdir=<目录>`），同视口 2560×1600/DPR1、同一硬件 GPU（RTX 4060，`ANGLE (NVIDIA, … Direct3D11 vs_5_0 ps_5_0, D3D11)`）、同一固定种子注入（mulberry32(1)）、同一快进帧数/准备步骤/冻结流程；每张记录 URL 参数、GPU、viewport、scene。')
L.append('- **近似说明**：v42 没有 `?seed`/`?art`/`?hdr` 参数，也没有 v43 的三套美术方向（默认 A 锈炉余烬）、H 管线与 FX；v42 的随机序列由探针注入同款 mulberry32(1) 对齐，但两版初始化阶段消耗随机数的位置不同（v43 另有独立 `grnd()` 流），因此地图/敌人位置只是“同参数近似机位”，不追求逐像素一致。v43 在 `yaw=40` 下与 v42 同机位；v43 的默认渲染为 H 管线（HalfFloat RT + ACES/染色/暗角/颗粒 + 3 级 Bloom + FXAA），另有 FX1/FX2/FX3 特效。')
L.append('- 每张对比图：上栏为两版标签与场景；画面左 v42 / 右 v43；下栏标注两版 URL 参数与场景状态。')
L.append('- 原始全尺寸帧：v42 在 `shots/v43_baseline/`（15 张 2560×1600）；v43 采集输出在 `shots/v43_compare/`（工作区，命令行可复现，未入库）；对比图为 2048×770 PNG（各侧 1024×640 等比缩放 + 标签栏）。')
L.append('')
L.append('| # | 类别 | 场景 | 对比图 | 参数（v43 与 v42 相同项） |')
L.append('|---|---|---|---|---|')
for i, r in enumerate(rows, 1):
    L.append(f"| {i} | {r['cat']} | {r['name']} | [{r['out']}]({r['out']}) | `{r['params']}` |")
L.append('')
L.append('## 覆盖检查（要求：常规波、BOSS、熔炉/泥沼、车库、UI 五类）')
L.append('')
cats = {}
for r in rows: cats.setdefault(r['cat'], []).append(r['out'])
for c, v in cats.items(): L.append(f'- **{c}**：' + '、'.join(v))
L.append('- 附加：画质档位（qlt=1 中 / qlt=0 低，wave25）与 `?gl=0` 2D 回退（wave7 / wave25）。')
L.append('')
L.append('## 差异速记（详见 reports/v43_final_verification.md）')
L.append('- 常规波：v43 地面新增主题烘焙细节/平铺细节/装饰锚点、墙面四变体图集、水面 Fresnel+波纹反射、H 管线 ACES/Bloom/FXAA、FX1–FX3 特效；v42 为纯色地面+旧 L 管线。')
L.append('- BOSS wave10/20/30：v43 增加 D7 高度（hullH 17.55 / turretH 6.075 / 核心球对齐）、护盾泡与血条对齐、装甲/材质分层；v42 为扁平化模型。')
L.append('- 熔炉/泥沼：v43 泥沼水面改 PlaneGeometry+4-tap 反射+波纹；主题地面亮度按 H 主题灯光倍率校准（泥沼 0.88 等），保持 mean L* 22–30°/地面 20–32。')
L.append('- 车库/选卡/结算/标题：v43 全量切角面板+双线框+按钮反馈（P1b-5 UI）；对比图展示 v42 旧 UI 形态（标题/车库为 2D 画布界面）。')
L.append('- 中/低画质：v43 qlt=1 走 H 2 级 Bloom（无 FXAA/颗粒），qlt=0 为 LDR 直接渲染（地面烘焙图×1.5、车体自发光）；v42 为旧 L 管线/无低档可读性补光。')
L.append('- 2D 回退：v43 Canvas2D 路径补齐亮描边/预警三层描边/主题色格块；v42 为旧 2D 绘制。')
open(os.path.join(OUT, 'index.md'), 'w', encoding='utf-8').write('\n'.join(L) + '\n')
json.dump({'generatedAt': __import__('datetime').datetime.now().astimezone().isoformat(timespec='seconds'), 'rows': rows, 'v42Dir': 'shots/v43_baseline', 'v43Dir': 'shots/v43_compare', 'codeHead': '6b02abb'}, open(os.path.join(OUT, 'manifest.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('wrote docs/compare/index.md +', len(rows), 'compare images')
