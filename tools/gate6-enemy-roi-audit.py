#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""gate6-enemy-roi-audit.py — 核对 gate6 calm1 敌车 bbox/ROI 与冻结渲染帧是否对齐。
用色相/亮度掩膜找出画面里真实的 fast 车体（亮黄绿：R,G 高、B 低）连通域，与 manifest 上报 bbox 比较中心/尺寸偏移；
统计上报 bbox 内 hiY/亮度/颜色（车体 or 地面）；对照 Gate5 calm1 与 gate6 calm2。
输出 reports/v43_gate6_enemy_roi_audit.json + shots/v43_p1b/gate6/audit_*.png
"""
import os, sys, json, collections
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
OUT = os.path.join(ROOT, 'reports', 'v43_gate6_enemy_roi_audit.json')
AUD = os.path.join(ROOT, 'shots', 'v43_p1b', 'gate6')
sys.dont_write_bytecode = True
import importlib.util
_spec = importlib.util.spec_from_file_location('artll', os.path.join(ROOT, 'tools', 'art-lowlight-v43.py')); ll = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(ll)


def rgb_u8(path): return np.asarray(Image.open(path).convert('RGB')).astype(np.float32) / 255.0


def fast_mask(a):
    """亮黄绿 fast 车体：R>0.45, G>0.45, R-B>0.14, G-B>0.14, 且 G>=R-0.08（排除琥珀/红色）。"""
    R, G, B = a[..., 0], a[..., 1], a[..., 2]
    return (R > 0.45) & (G > 0.45) & ((R - B) > 0.14) & ((G - B) > 0.14) & (G >= R - 0.08) & (np.abs(R - G) < 0.22)


def components(mask, min_px=40):
    """4-邻域 BFS 连通域（在 mask 上），返回 bbox/面积/质心。"""
    H, W = mask.shape; seen = np.zeros_like(mask, dtype=bool); out = []
    ys, xs = np.where(mask)
    for y0, x0 in zip(ys.tolist(), xs.tolist()):
        if seen[y0, x0]: continue
        q = collections.deque([(y0, x0)]); seen[y0, x0] = True; pts = []
        while q:
            y, x = q.popleft(); pts.append((y, x))
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                yy, xx = y + dy, x + dx
                if 0 <= yy < H and 0 <= xx < W and mask[yy, xx] and not seen[yy, xx]:
                    seen[yy, xx] = True; q.append((yy, xx))
        if len(pts) >= min_px:
            py = np.array([p[0] for p in pts]); px = np.array([p[1] for p in pts])
            out.append({'n': len(pts), 'x0': int(px.min()), 'y0': int(py.min()), 'x1': int(px.max()), 'y1': int(py.max()), 'cx': round(float(px.mean()), 1), 'cy': round(float(py.mean()), 1)})
    out.sort(key=lambda c: -c['n'])
    return out


def ground_stats(Y, bbox):
    """与 art-lowlight-v43.subject_ground 同法（bbox 内缩 15% P80+ 亮部均值；bbox 外扩 30% 环带中位地面）。"""
    x0, y0, x1, y1 = bbox; w = x1 - x0; h = y1 - y0
    ix0 = int(round(x0 + w * 0.15)); ix1 = int(round(x1 - w * 0.15)); iy0 = int(round(y0 + h * 0.15)); iy1 = int(round(y1 - h * 0.15))
    inner = Y[max(0, iy0):iy1, max(0, ix0):ix1].ravel()
    hi = float(inner[inner >= np.percentile(inner, 80)].mean())
    H, W = Y.shape
    ex0 = int(max(0, x0 - w * 0.30)); ex1 = int(min(W, x1 + w * 0.30)); ey0 = int(max(0, y0 - h * 0.30)); ey1 = int(min(H, y1 + h * 0.30))
    reg = Y[ey0:ey1, ex0:ex1]; yy, xx = np.mgrid[ey0:ey1, ex0:ex1]; g = reg[(xx < x0) | (xx > x1) | (yy < y0) | (yy > y1)]
    gr = float(np.median(g))
    return {'inner_meanY': round(float(inner.mean()), 4), 'inner_p50Y': round(float(np.percentile(inner, 50)), 4), 'inner_p80plus_meanY': round(hi, 4), 'hiY': round(hi, 4), 'groundY': round(gr, 4), 'contrast_hi': round((hi + 0.05) / (gr + 0.05), 3), 'inner_px': int(inner.size)}


def analyze(name, img_path, bbox, fast_search_box=None):
    a = rgb_u8(img_path); Y = ll.rel_lum((a * 255).astype(np.uint8)) if False else (0.2126 * a[..., 0] ** 2.2 + 0.7152 * a[..., 1] ** 2.2 + 0.0722 * a[..., 2] ** 2.2)
    # 用与 ll.rel_lum 一致的线性化近似：ll.rel_lum 接收 u8
    Y = ll.rel_lum((a * 255).astype(np.uint8))
    m = fast_mask(a)
    if fast_search_box:
        sx0, sy0, sx1, sy1 = [int(v) for v in fast_search_box]
        mm = np.zeros_like(m); mm[max(0, sy0):sy1, max(0, sx0):sx1] = m[max(0, sy0):sy1, max(0, sx0):sx1]; msearch = mm
    else:
        msearch = m
    comps = components(msearch, min_px=60)
    # 上报 bbox 中心与像素统计
    cx = (bbox[0] + bbox[2]) / 2; cy = (bbox[1] + bbox[3]) / 2
    gs = ground_stats(Y, bbox)
    # bbox 内 fast 掩膜占比与 P80+ 像素颜色
    bx0, by0, bx1, by1 = [int(v) for v in bbox]
    sub = a[max(0, by0):by1, max(0, bx0):bx1]; subm = m[max(0, by0):by1, max(0, bx0):bx1]
    frac_fast = float(subm.mean()) if subm.size else 0.0
    # bbox 内最亮 20% 像素的 RGB 均值
    lsub = Y[max(0, by0):by1, max(0, bx0):bx1]; thr = np.percentile(lsub, 80); sel = lsub >= thr
    rgb_hi = [round(float(sub[..., i][sel].mean()), 3) for i in range(3)] if sel.any() else None
    rgb_mean = [round(float(sub[..., i].mean()), 3) for i in range(3)] if sub.size else None
    # 找与上报 bbox 最接近的连通域（中心距离 / bbox 重叠），并给出偏移
    best = None
    for c in comps[:14]:
        d = ((c['cx'] - cx) ** 2 + (c['cy'] - cy) ** 2) ** 0.5
        if best is None or d < best['dist']: best = {**c, 'dist': round(d, 1)}
    return {'name': name, 'reportedBbox': bbox, 'reportedCenter': [round(cx, 1), round(cy, 1)], 'bboxStats': gs, 'fastMaskFracInBbox': round(frac_fast, 4), 'bboxHiRgb': rgb_hi, 'bboxMeanRgb': rgb_mean,
            'nearestFastCluster': best, 'clusterCount': len(comps), 'topClusters': comps[:6], 'offsetCenterClusterMinusBbox': ([round(best['cx'] - cx, 1), round(best['cy'] - cy, 1)] if best else None)}


def main():
    out = {}
    # ---- gate6 calm1 ----
    G6 = os.path.join(ROOT, 'shots', 'v43_p1b', 'gate6'); m6 = json.load(open(os.path.join(G6, 'manifest.json'), encoding='utf-8')); s6 = {s['key']: s for s in m6['shots']}
    c1 = s6['g6_play_calm1']; img1 = os.path.join(G6, c1['file']); b1 = [e for e in c1['rois']['enemies'] if e['bbox']['x0'] >= 6 and e['bbox']['y0'] >= 6 and e['bbox']['x1'] <= 2554 and e['bbox']['y1'] <= 1594]
    out['gate6_calm1'] = {'file': c1['file'], 'simT_scene': c1['scene']['simT'], 'sceneAfter': c1.get('sceneAfter'), 'playerBbox': c1['rois']['player']['bbox'], 'playerState': {'hp': c1['rois']['player'].get('hp'), 'inv': c1['rois']['player'].get('inv')},
                          'enemies': [analyze(f'g6_calm1_e{i+1}', img1, [e['bbox']['x0'], e['bbox']['y0'], e['bbox']['x1'], e['bbox']['y1']], [max(0, e['bbox']['x0'] - 160), max(0, e['bbox']['y0'] - 160), min(2560, e['bbox']['x1'] + 160), min(1600, e['bbox']['y1'] + 160)]) for i, e in enumerate(b1)]}
    # 也做一次全帧 fast 连通域（找两个大块）
    a = rgb_u8(img1); comps = components(fast_mask(a), min_px=400)
    out['gate6_calm1']['fullFrameFastClusters'] = comps[:10]
    # 裁切：上报 bbox 与真实连通域（同一 crop）
    im = Image.open(img1).convert('RGB'); dr = ImageDraw.Draw(im)
    for e in b1: dr.rectangle([e['bbox']['x0'], e['bbox']['y0'], e['bbox']['x1'], e['bbox']['y1']], outline=(255, 60, 60), width=4)
    for c in comps[:6]: dr.rectangle([c['x0'], c['y0'], c['x1'], c['y1']], outline=(60, 255, 90), width=3)
    im.crop((1180, 1040, 2060, 1480)).save(os.path.join(AUD, 'audit_g6_calm1_bbox_vs_fastmask.png'))

    # ---- gate5 calm1（对照）----
    G5 = os.path.join(ROOT, 'shots', 'v43_p1b', 'gate5'); m5 = json.load(open(os.path.join(G5, 'manifest.json'), encoding='utf-8')); s5 = {s['key']: s for s in m5['shots']}
    c5 = s5['g5_play_calm1']; img5 = os.path.join(G5, c5['file']); b5 = [e for e in c5['rois']['enemies'] if e['bbox']['x0'] >= 6 and e['bbox']['y0'] >= 6 and e['bbox']['x1'] <= 2554 and e['bbox']['y1'] <= 1594]
    out['gate5_calm1'] = {'file': c5['file'], 'simT_scene': c5['scene']['simT'], 'playerBbox': c5['rois']['player']['bbox'],
                          'enemies': [analyze(f'g5_calm1_e{i+1}', img5, [e['bbox']['x0'], e['bbox']['y0'], e['bbox']['x1'], e['bbox']['y1']], [max(0, e['bbox']['x0'] - 160), max(0, e['bbox']['y0'] - 160), min(2560, e['bbox']['x1'] + 160), min(1600, e['bbox']['y1'] + 160)]) for i, e in enumerate(b5)]}
    im5 = Image.open(img5).convert('RGB'); d5 = ImageDraw.Draw(im5)
    for e in b5: d5.rectangle([e['bbox']['x0'], e['bbox']['y0'], e['bbox']['x1'], e['bbox']['y1']], outline=(255, 60, 60), width=4)
    im5.crop((1180, 1040, 2060, 1480)).save(os.path.join(AUD, 'audit_g5_calm1_bbox.png'))

    # ---- gate6 calm2/calm3（交叉）----
    for k in ('g6_play_calm2', 'g6_play_calm3'):
        c = s6[k]; im_k = os.path.join(G6, c['file']); bk = [e for e in c['rois']['enemies'] if e['bbox']['x0'] >= 6 and e['bbox']['y0'] >= 6 and e['bbox']['x1'] <= 2554 and e['bbox']['y1'] <= 1594]
        out[k] = {'file': c['file'], 'simT_scene': c['scene']['simT'], 'enemies': [analyze(f'{k}_e{i+1}', im_k, [e['bbox']['x0'], e['bbox']['y0'], e['bbox']['x1'], e['bbox']['y1']], [max(0, e['bbox']['x0'] - 160), max(0, e['bbox']['y0'] - 160), min(2560, e['bbox']['x1'] + 160), min(1600, e['bbox']['y1'] + 160)]) for i, e in enumerate(bk)]}

    json.dump(out, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    for grp in ('gate6_calm1', 'gate5_calm1', 'g6_play_calm2', 'g6_play_calm3'):
        g = out[grp]; print('\n==', grp, 'simT', g.get('simT_scene'), '==')
        for e in g['enemies']:
            print(' ', e['name'], 'bbox', [round(v) for v in e['reportedBbox']], '-> hiY', e['bboxStats']['hiY'], 'groundY', e['bboxStats']['groundY'], 'contrast', e['bboxStats']['contrast_hi'], 'fastFrac', e['fastMaskFracInBbox'], 'hiRGB', e['bboxHiRgb'], '| nearest cluster', (e['nearestFastCluster'] or {}).get('cx'), (e['nearestFastCluster'] or {}).get('cy'), 'n', (e['nearestFastCluster'] or {}).get('n'), 'offset', e['offsetCenterClusterMinusBbox'])
    print('\nfullFrameFastClusters (calm1):', [(c['cx'], c['cy'], c['n'], c['x0'], c['y0'], c['x1'], c['y1']) for c in out['gate6_calm1']['fullFrameFastClusters']])


if __name__ == '__main__':
    main()
