#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
art-lowlight-v43.py — P1a 美术方向对比图 / 50% 亮度+强环境光模拟 / 对比度测量

用法（工作目录 = 仓库根）：
  python tools/art-lowlight-v43.py --dir=shots/v43_art_directions/final --out-json=reports/v43_art_readability.json

做三件事：
 1) 并排对比图 compare_{play,cards}_{rustforge,gilded,forged}.png：左 v42 基线 / 右 v43 方向，5120×(1600+96)，顶部标签条。
 2) 低亮度模拟（docs/art_directions_v43.md §2.9）：
      1. sRGB 值 × 0.73（sRGB 空间）
      2. 转线性，加 +0.06 灰（环境光反射），裁到 [0,1]
      3. 转回 sRGB 写 PNG
    输出 lowlight_rustforge_{play,cards,alerts}.png、lowlight_gilded_play.png、lowlight_forged_play.png
 3) WCAG 2.1 对比度测量（原图 + 模拟图各一套），ROI 由截图 manifest 里的页面投影给出：
    - 玩家车体亮部 vs 局部地面（bbox 内 P80+ 均值 / 外环中位）
    - 敌车亮部 vs 局部地面（对每个在场敌车）
    - HUD 正文 vs 面板（WAVE / 主题行 / SCORE 的 ROI 内：前 8% 亮部均值 vs 中位）
    - 预警：出生预警环（沿椭圆法向取最亮）与狙击瞄准虚线 vs 局部地面
    - 整图平均 CIE L*、99 分位亮度、过曝像素占比（参考）
"""
import sys, os, json, argparse, datetime
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
DIR_DEFAULT = os.path.join(ROOT, 'shots', 'v43_art_directions', 'final')

def srgb_to_lin(c):
    c = np.asarray(c, dtype=np.float32)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4).astype(np.float32)

def lin_to_srgb(l):
    l = np.clip(np.asarray(l, dtype=np.float32), 0.0, 1.0)
    return np.where(l <= 0.0031308, l * 12.92, 1.055 * np.power(np.maximum(l, 1e-8), 1 / 2.4) - 0.055).astype(np.float32)

def rel_lum(rgb_u8):
    c = rgb_u8.astype(np.float32) / 255.0
    lin = srgb_to_lin(c)
    return (0.2126 * lin[..., 0] + 0.7152 * lin[..., 1] + 0.0722 * lin[..., 2]).astype(np.float32)

def load_rgb(path):
    return np.asarray(Image.open(path).convert('RGB'), dtype=np.uint8)

def simulate(rgb_u8):
    """§2.9：sRGB×0.73 → 线性空间 +0.06 → 回 sRGB"""
    c = rgb_u8.astype(np.float32) / 255.0
    s1 = c * 0.73
    lin = srgb_to_lin(s1)
    lin2 = np.clip(lin + 0.06, 0.0, 1.0)
    out = lin_to_srgb(lin2)
    return np.clip(np.round(out * 255.0), 0, 255).astype(np.uint8)

def contrast(a, b):
    return float((a + 0.05) / (b + 0.05))

def lstar_of(Y):
    Y = np.asarray(Y, dtype=np.float32)
    return np.where(Y > 0.008856, 116.0 * np.cbrt(np.maximum(Y, 1e-9)) - 16.0, 903.3 * Y)

def clamp_rect(rect, H, W):
    x0 = int(max(0, min(W - 1, round(rect[0])))); y0 = int(max(0, min(H - 1, round(rect[1]))))
    x1 = int(max(x0 + 1, min(W, round(rect[0] + rect[2])))); y1 = int(max(y0 + 1, min(H, round(rect[1] + rect[3]))))
    return x0, y0, x1, y1

def text_panel_contrast(Y, rect, text_pct=92.0):
    H, W = Y.shape
    x0, y0, x1, y1 = clamp_rect(rect, H, W)
    v = Y[y0:y1, x0:x1].ravel()
    if v.size < 16: return None
    bg = float(np.median(v))
    thr = float(np.percentile(v, text_pct))
    txt = float(v[v >= thr].mean())
    return {'contrast': round(contrast(txt, bg), 2), 'textY': round(txt, 4), 'panelY': round(bg, 4), 'pixels': int(v.size), 'rect': [x0, y0, x1 - x0, y1 - y0]}

def subject_ground(Y, bbox, inset=0.15, pct=80.0, ring=0.30):
    """bbox 内缩 inset 的区域：亮部(P{pct}+ 均值)/中位；bbox 外扩 ring 环带（排除 bbox 内部）中位作为地面"""
    H, W = Y.shape
    x0, y0, x1, y1 = bbox
    w = x1 - x0; h = y1 - y0
    if w < 8 or h < 8: return None
    ix0 = int(round(x0 + w * inset)); ix1 = int(round(x1 - w * inset)); iy0 = int(round(y0 + h * inset)); iy1 = int(round(y1 - h * inset))
    ix0 = max(0, min(W - 1, ix0)); ix1 = max(ix0 + 1, min(W, ix1)); iy0 = max(0, min(H - 1, iy0)); iy1 = max(iy0 + 1, min(H, iy1))
    v = Y[iy0:iy1, ix0:ix1].ravel()
    if v.size < 16: return None
    hi = float(v[v >= np.percentile(v, pct)].mean())
    med = float(np.median(v))
    ex0 = int(max(0, np.floor(x0 - w * ring))); ex1 = int(min(W, np.ceil(x1 + w * ring)))
    ey0 = int(max(0, np.floor(y0 - h * ring))); ey1 = int(min(H, np.ceil(y1 + h * ring)))
    reg = Y[ey0:ey1, ex0:ex1]
    yy, xx = np.mgrid[ey0:ey1, ex0:ex1]
    outside = (xx < x0) | (xx > x1) | (yy < y0) | (yy > y1)
    g = reg[outside]
    if g.size < 32: return None
    ground = float(np.median(g))
    return {'contrast_hi': round(contrast(hi, ground), 2), 'contrast_median': round(contrast(med, ground), 2),
            'hiY': round(hi, 4), 'medianY': round(med, 4), 'groundY': round(ground, 4), 'pixels_inside': int(v.size), 'pixels_ring': int(g.size),
            'hiLstar': round(float(lstar_of(np.float32(hi))), 1), 'groundLstarMean': round(float(lstar_of(g).mean()), 1), 'groundLstarMedian': round(float(lstar_of(np.float32(ground))), 1),
            'bbox': [round(float(t), 1) for t in bbox]}

def ring_contrast(Y, a):
    """出生预警环：沿椭圆法向 r∈[0.88,1.12] 取最亮像素，2° 步进；地面取 r∈{1.30,1.45,0.60,0.72} 的中位"""
    H, W = Y.shape
    cx, cy, rx, ry = a['cx'], a['cy'], a['rx'], a['ry']
    if rx < 4 or ry < 2: return None
    best = []; grd = []
    for deg in range(0, 360, 2):
        th = np.deg2rad(deg); ux, uy = np.cos(th), np.sin(th)
        bv = []
        for rs in np.linspace(0.88, 1.12, 17):
            x = cx + rx * rs * ux; y = cy + ry * rs * uy
            if 1 <= x < W - 2 and 1 <= y < H - 2:
                bv.append(float(Y[int(round(y)), int(round(x))]))
        if bv: best.append(max(bv))
        gv = []
        for rs in (1.30, 1.45, 0.60, 0.72):
            x = cx + rx * rs * ux; y = cy + ry * rs * uy
            if 1 <= x < W - 2 and 1 <= y < H - 2:
                gv.append(float(Y[int(round(y)), int(round(x))]))
        if gv: grd.append(float(np.median(gv)))
    if len(best) < 20 or len(grd) < 20: return None
    stroke = float(np.percentile(best, 70)); ground = float(np.median(grd))
    return {'contrast': round(contrast(stroke, ground), 2), 'strokeY': round(stroke, 4), 'groundY': round(ground, 4), 'angles': len(best), 'type': a.get('type')}

def sniper_contrast(Y, a):
    """狙击瞄准虚线：沿线 12%–90% 每 1px 采样，法向 ±3px 取最亮；地面取法向 10–16px 两侧中位"""
    H, W = Y.shape
    x0, y0, x1, y1 = a['cx'], a['cy'], a['ex'], a['ey']
    L = float(np.hypot(x1 - x0, y1 - y0))
    if L < 40: return None
    nx, ny = -(y1 - y0) / L, (x1 - x0) / L
    best = []; grd = []
    step = 1.0
    for t in np.arange(L * 0.12, L * 0.90, step):
        px = x0 + (x1 - x0) * t / L; py = y0 + (y1 - y0) * t / L
        bv = []
        for o in range(-3, 4):
            x = px + nx * o; y = py + ny * o
            if 1 <= x < W - 2 and 1 <= y < H - 2:
                bv.append(float(Y[int(round(y)), int(round(x))]))
        if bv: best.append(max(bv))
        gv = []
        for o in (-15, -12, 12, 15):
            x = px + nx * o; y = py + ny * o
            if 1 <= x < W - 2 and 1 <= y < H - 2:
                gv.append(float(Y[int(round(y)), int(round(x))]))
        if gv: grd.append(float(np.median(gv)))
    if len(best) < 20 or len(grd) < 20: return None
    stroke = float(np.percentile(best, 75)); ground = float(np.median(grd))
    return {'contrast': round(contrast(stroke, ground), 2), 'strokeY': round(stroke, 4), 'groundY': round(ground, 4), 'samples': len(best)}

def image_stats(rgb_u8):
    Y = rel_lum(rgb_u8)
    eps = 0.008856; kappa = 903.3
    Lstar = np.where(Y > eps, 116.0 * np.cbrt(np.maximum(Y, 1e-9)) - 16.0, kappa * Y)
    c = rgb_u8.astype(np.float32) / 255.0
    over = float(np.mean(np.any(c >= 0.98, axis=-1)))
    return {'meanLstar': round(float(Lstar.mean()), 2), 'p50Lstar': round(float(np.percentile(Lstar, 50)), 2), 'p99Lstar': round(float(np.percentile(Lstar, 99)), 2),
            'meanY': round(float(Y.mean()), 4), 'p99Y': round(float(np.percentile(Y, 99)), 4), 'sRGB_p99': round(float(np.percentile(c, 99)), 3),
            'overexposed_frac_ge0.98': round(over, 5), 'pixels': int(Y.size)}

# ---------------- 读 manifest ----------------
def load_manifest(d):
    with open(os.path.join(d, 'manifest.json'), 'r', encoding='utf-8') as f:
        return json.load(f)

def get_rec(man, key):
    for r in man['shots']:
        if r.get('key') == key: return r
    return None

def bd(b):
    """bbox dict {x0,y0,x1,y1} → [x0,y0,x1,y1]"""
    if isinstance(b, dict): return [b['x0'], b['y0'], b['x1'], b['y1']]
    return list(b)

# ---------------- 拼对比图 ----------------
def compose_compare(left_path, right_path, out_path, left_label, right_label, bar=96, bg=(10, 13, 17)):
    a = Image.open(left_path).convert('RGB'); b = Image.open(right_path).convert('RGB')
    W = a.width + b.width; H = max(a.height, b.height) + bar
    canvas = Image.new('RGB', (W, H), bg)
    canvas.paste(a, (0, bar)); canvas.paste(b, (a.width, bar))
    dr = ImageDraw.Draw(canvas)
    font = None
    for fp in ('C:/Windows/Fonts/msyhbd.ttc', 'C:/Windows/Fonts/msyh.ttc', 'C:/Windows/Fonts/arialbd.ttf'):
        if os.path.exists(fp):
            try: font = ImageFont.truetype(fp, 44); break
            except Exception: pass
    if font is None: font = ImageFont.load_default()
    dr.line([(a.width, 0), (a.width, H)], fill=(255, 170, 70), width=4)
    dr.text((36, bar // 2), left_label, font=font, fill=(232, 228, 220), anchor='lm')
    dr.text((a.width + 36, bar // 2), right_label, font=font, fill=(255, 214, 150), anchor='lm')
    canvas.save(out_path, optimize=False)

# ---------------- 主流程 ----------------
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dir', default=DIR_DEFAULT)
    ap.add_argument('--out-json', default=os.path.join(ROOT, 'reports', 'v43_art_readability.json'))
    ap.add_argument('--no-compare', action='store_true')
    ap.add_argument('--no-sim', action='store_true')
    args = ap.parse_args()
    D = os.path.abspath(args.dir)
    man = load_manifest(D)
    DIRS = [('rustforge', 'A · 锈炉余烬 RUSTFORGE'), ('gilded', 'B · 熔金黎明 GILDED FOUNDRY'), ('forged', 'C · 铸钢写实 FORGED REALISM')]
    result = {'schema': 'tincan-art-readability-v1', 'generatedAt': datetime.datetime.now().astimezone().isoformat(timespec='seconds'),
              'dir': os.path.relpath(D, ROOT).replace('\\', '/'), 'simMethod': 'sRGB*0.73 → linear: +0.06 → sRGB (docs/art_directions_v43.md §2.9)',
              'measure': 'WCAG 2.1 contrast = (L1+0.05)/(L2+0.05), L = 0.2126R+0.7152G+0.0722B (linearized sRGB)', 'compares': [], 'simFiles': [], 'measurements': {}}

    # 1) 并排对比
    if not args.no_compare:
        for key, _ in DIRS:
            for kind in ('play', 'cards'):
                L = get_rec(man, 'v42_' + kind); R = get_rec(man, key + '_' + kind)
                if not L or not R: print('skip compare (missing rec)', key, kind); continue
                out = os.path.join(D, f'compare_{kind}_{key}.png')
                compose_compare(os.path.join(D, L['file']), os.path.join(D, R['file']), out,
                                'v42 基线 · index.v42.html · wave7 ff240 qlt2 yaw0（同参数近似机位）',
                                f'v43 {key} · index.v43.html · art={key} · wave7 ff240 qlt2 yaw0 seed43')
                result['compares'].append({'file': os.path.basename(out), 'dir': key, 'kind': kind, 'left': L['file'], 'right': R['file'], 'width': 5120, 'height': 1600 + 96})
                print('compare ->', os.path.basename(out))

    # 2) 低亮度模拟
    sim_jobs = [('rustforge_play', 'lowlight_rustforge_play.png'), ('rustforge_cards', 'lowlight_rustforge_cards.png'),
                ('rustforge_alerts', 'lowlight_rustforge_alerts.png'), ('gilded_play', 'lowlight_gilded_play.png'), ('forged_play', 'lowlight_forged_play.png')]
    for key, fname in sim_jobs:
        rec = get_rec(man, key)
        if not rec: print('skip sim (missing rec)', key); continue
        rgb = load_rgb(os.path.join(D, rec['file']))
        sim = simulate(rgb)
        out = os.path.join(D, fname)
        Image.fromarray(sim).save(out, optimize=False)
        result['simFiles'].append({'file': fname, 'source': rec['file'], 'width': int(sim.shape[1]), 'height': int(sim.shape[0])})
        print('simulate ->', fname, sim.shape[1], 'x', sim.shape[0])

    # 3) 测量
    meas = result['measurements']
    meas['play'] = {}; meas['cards'] = {}; meas['alerts'] = {}
    sim_cache = {}
    def get_pair(key):
        rec = get_rec(man, key)
        p = os.path.join(D, rec['file'])
        sp = os.path.join(D, 'lowlight_' + rec['file'].split('seed43_')[-1] if False else '')
        return rec, p
    # 预先构建 simulated 数组（内存友好：按需）
    def load_pair(rec):
        p = os.path.join(D, rec['file'])
        orig = load_rgb(p)
        simf = None
        for s in result['simFiles']:
            if s['source'] == rec['file']: simf = os.path.join(D, s['file'])
        sim = load_rgb(simf) if simf else simulate(orig)
        return orig, sim

    for key, label in DIRS:
        rec = get_rec(man, key + '_play')
        if not rec: continue
        orig, sim = load_pair(rec)
        Yo, Ys = rel_lum(orig), rel_lum(sim)
        rois = rec['rois']
        entry = {'label': label, 'file': rec['file'], 'scene': rec['scene'], 'imageStats': image_stats(orig), 'simImageStats': image_stats(sim)}
        # 玩家
        for tag, Y in (('orig', Yo), ('sim', Ys)):
            entry.setdefault('player', {})[tag] = subject_ground(Y, bd(rois['player']['bbox']), inset=0.15, pct=80.0, ring=0.30)
        # 敌车
        ens = []
        for e in rois.get('enemies', []):
            b = e['bbox']
            if b['x0'] < 6 or b['y0'] < 6 or b['x1'] > orig.shape[1] - 6 or b['y1'] > orig.shape[0] - 6: continue
            r = {'type': e['type'], 'col': e.get('col'), 'bbox': [b['x0'], b['y0'], b['x1'], b['y1']]}
            for tag, Y in (('orig', Yo), ('sim', Ys)):
                r[tag] = subject_ground(Y, bd(b), inset=0.15, pct=80.0, ring=0.30)
            ens.append(r)
        entry['enemies'] = ens
        entry['groundLstar'] = {'orig': (entry.get('player', {}).get('orig') or {}).get('groundLstarMean'), 'sim': (entry.get('player', {}).get('sim') or {}).get('groundLstarMean')}
        for tag in ('orig', 'sim'):
            cs = [e[tag]['contrast_hi'] for e in ens if e.get(tag)]
            entry.setdefault('enemySummary', {})[tag] = {'n': len(cs), 'min': min(cs) if cs else None, 'median': float(np.median(cs)) if cs else None, 'max': max(cs) if cs else None}
        # HUD 正文 vs 面板
        hud = {}
        for name in ('waveText', 'waveNum', 'themeLine', 'scoreLabel', 'scoreNum'):
            rect = rois['hud'][name]
            hud[name] = {'orig': text_panel_contrast(Yo, [rect['x'], rect['y'], rect['w'], rect['h']], 92.0),
                         'sim': text_panel_contrast(Ys, [rect['x'], rect['y'], rect['w'], rect['h']], 92.0)}
        entry['hud'] = hud
        meas['play'][key] = entry
        print(f"[play/{key}] L*={entry['imageStats']['meanLstar']} player orig={entry['player']['orig']['contrast_hi']} sim={entry['player']['sim']['contrast_hi']} | enemy min orig={entry['enemySummary']['orig']['min']} sim={entry['enemySummary']['sim']['min']} | HUD waveText orig={hud['waveText']['orig']['contrast']} sim={hud['waveText']['sim']['contrast']} theme orig={hud['themeLine']['orig']['contrast']} sim={hud['themeLine']['sim']['contrast']}")

    # cards（仅 A 做图像统计）
    for key, label in DIRS:
        rec = get_rec(man, key + '_cards')
        if not rec: continue
        orig = load_rgb(os.path.join(D, rec['file']))
        meas['cards'][key] = {'label': label, 'file': rec['file'], 'scene': rec['scene'], 'imageStats': image_stats(orig)}

    # alerts（A）
    rec = get_rec(man, 'rustforge_alerts')
    if rec:
        orig, sim = load_pair(rec)
        Yo, Ys = rel_lum(orig), rel_lum(sim)
        rings = []; snipers = []
        for a in rec['rois'].get('alerts', []):
            if a['kind'] == 'spawn':
                rings.append({'orig': ring_contrast(Yo, a), 'sim': ring_contrast(Ys, a), 'geom': a})
            elif a['kind'] == 'sniper':
                snipers.append({'orig': sniper_contrast(Yo, a), 'sim': sniper_contrast(Ys, a), 'geom': a})
        meas['alerts']['rustforge'] = {'file': rec['file'], 'rings': rings, 'snipers': snipers, 'alertsSeen': rec['rois'].get('alerts', []),
                                       'imageStats': image_stats(orig), 'prepResult': rec.get('prepResult')}
        print('[alerts/rustforge] rings:', [(r['orig'] and r['orig']['contrast'], r['sim'] and r['sim']['contrast']) for r in rings],
              'sniper:', [(s['orig'] and s['orig']['contrast'], s['sim'] and s['sim']['contrast']) for s in snipers])

    os.makedirs(os.path.dirname(os.path.abspath(args.out_json)), exist_ok=True)
    with open(args.out_json, 'w', encoding='utf-8') as f:
        json.dump(result, f, ensure_ascii=False, indent=2)
    print('wrote', args.out_json)

if __name__ == '__main__':
    main()
