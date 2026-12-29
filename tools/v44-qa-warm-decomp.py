#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v44 QA — decomposition of ruins warm-color area, as candidate口径 for 锈笔 selection.

Does not change tools/v44-qa-warm.py or its baseline report. It imports the same HSV/ROI
functions so the whole-frame reference is numerically identical, then reports brightness
strata, a brightness-gated "warm brick/ember proxy" and hue-family shares.

IMPORTANT: brightness strata / proxies are colorimetric candidates only, not a semantic
ground-vs-wall segmentation. If a true wall/object-only mask is selected, a renderer
ID-mask capture is required. Do not treat any candidate here as signed until 锈笔 confirms.
"""
import argparse, hashlib, importlib.util, json, os
from datetime import datetime, timezone
import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
spec = importlib.util.spec_from_file_location('v44warmbase', os.path.join(ROOT, 'tools', 'v44-qa-warm.py'))
warmbase = importlib.util.module_from_spec(spec); spec.loader.exec_module(warmbase)

def sha_file(p):
    return hashlib.sha256(open(p, 'rb').read()).hexdigest()

def analyze(path, mask_dir=None, tag='a'):
    im = Image.open(path).convert('RGB'); W, H = im.size
    rgb = np.asarray(im, dtype=np.uint8)
    h, s, v = warmbase.hsv_warm(rgb)
    roi, _ = warmbase.roi_mask(W, H); N = int(roi.sum())
    warm = (h >= 0.0) & (h <= 50.0) & (s >= 0.25) & (v >= 0.15)
    def pct(mask): return round(100.0 * float((roi & mask).sum()) / N, 4)
    out = {
        'image': os.path.relpath(os.path.abspath(path), ROOT).replace('\\', '/'), 'sha256': sha_file(path),
        'size': [W, H], 'roi_pixels': N,
        'A_whole_frame_proposed_hsv_warm_percent': pct(warm),
        'warm_value_strata_percent_of_roi': [
            {'V_band': '[0.15,0.25)', 'percent_roi': pct(warm & (v < 0.25))},
            {'V_band': '[0.25,0.35)', 'percent_roi': pct(warm & (v >= 0.25) & (v < 0.35))},
            {'V_band': '[0.35,0.45)', 'percent_roi': pct(warm & (v >= 0.35) & (v < 0.45))},
            {'V_band': '[0.45,0.60)', 'percent_roi': pct(warm & (v >= 0.45) & (v < 0.60))},
            {'V_band': '[0.60,1.00]', 'percent_roi': pct(warm & (v >= 0.60))},
        ],
        'warm_bright_proxy_percent_roi': [],
        'hue_families_chromatic_percent_of_roi': [],
        'cool_steel_candidates_percent_roi': [],
        'runtime_object_counts_reference': None,
    }
    for vv in [0.15, 0.20, 0.25, 0.30, 0.35, 0.40, 0.45, 0.50, 0.55, 0.60]:
        out['warm_bright_proxy_percent_roi'].append({'H': '[0,50]', 'S_min': 0.25, 'V_min': vv, 'percent_roi': pct(warm & (v >= vv))})
    chrom = (s >= 0.15) & (v >= 0.15)
    for name, cond in [
        ('orange_amber_0_50', (h <= 50)),
        ('yellow_green_50_90', (h > 50) & (h <= 90)),
        ('green_90_160', (h > 90) & (h <= 160)),
        ('cyan_blue_160_260', (h > 160) & (h <= 260)),
        ('purple_magenta_260_340', (h > 260) & (h < 340)),
        ('red_magenta_340_360', (h >= 340)),
    ]:
        out['hue_families_chromatic_percent_of_roi'].append({'family': name, 'percent_roi': pct(chrom & cond)})
    out['hue_families_chromatic_percent_of_roi'].append({'family': 'low_chroma_S_lt_0.15_or_dark_V_lt_0.15', 'percent_roi': pct(~chrom)})
    for name, cond in [
        ('cool_cyan_blue_H170_260_S.ge.10_V.ge.15', (h >= 170) & (h <= 260) & (s >= 0.10) & (v >= 0.15)),
        ('cool_cyan_blue_H170_260_S.ge.15_V.ge.20', (h >= 170) & (h <= 260) & (s >= 0.15) & (v >= 0.20)),
        ('neutral_gray_S.lt.0.15_V.ge.0.25_anyH', (s < 0.15) & (v >= 0.25)),
        ('warm_highvalue_V.ge.0.45_OR_cool_steel_candidates', (warm & (v >= 0.45)) | ((h >= 170) & (h <= 260) & (s >= 0.10) & (v >= 0.15))),
    ]:
        out['cool_steel_candidates_percent_roi'].append({'category': name, 'percent_roi': pct(cond)})
    if mask_dir:
        os.makedirs(mask_dir, exist_ok=True)
        vis = (rgb.astype(np.float32) * 0.16).astype(np.uint8)
        # warm low value: dark orange; warm mid: amber; warm bright: pale yellow
        vis[roi & warm & (v < 0.25)] = (150, 72, 24)
        vis[roi & warm & (v >= 0.25) & (v < 0.35)] = (220, 110, 35)
        vis[roi & warm & (v >= 0.35) & (v < 0.45)] = (255, 155, 45)
        vis[roi & warm & (v >= 0.45)] = (255, 230, 110)
        cool = (h >= 170) & (h <= 260) & (s >= 0.10) & (v >= 0.15)
        vis[roi & cool & ~warm] = (60, 130, 255)
        vis[roi & chrom & ~warm & ~cool] = (90, 190, 170)
        vis[~roi] = (25, 25, 25)
        mp = os.path.join(mask_dir, 'warm_decomp_ruins_v43_' + tag + '.png')
        Image.fromarray(vis).save(mp)
        out['mask_preview'] = os.path.relpath(mp, ROOT).replace('\\', '/')
        out['mask_legend'] = 'dark orange=V[.15,.25); orange=V[.25,.35); bright orange=V[.35,.45); pale yellow=warm & V>=.45; blue=cool cyan/blue candidate; teal=other chromatic; dark gray=excluded/neutral'
    return out

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--image', action='append', required=True); ap.add_argument('--out-json', default='reports/v44/qa/v43_ruins_warm_decomposition.json'); ap.add_argument('--masks-dir', default='reports/v44/qa/masks'); a = ap.parse_args()
    recs = []
    for i, p in enumerate(a.image):
        apath = p if os.path.isabs(p) else os.path.join(ROOT, p)
        r = analyze(apath, os.path.join(ROOT, a.masks_dir) if a.masks_dir else None, 'a' if i == 0 else 'b'); recs.append(r)
    obj = {
        'schema': 'tincan-v44-warm-decomposition-v1', 'generatedAt': datetime.now(timezone.utc).isoformat(timespec='seconds'),
        'tool': 'tools/v44-qa-warm-decomp.py', 'toolSha256': sha_file(os.path.abspath(__file__)), 'baseTool': 'tools/v44-qa-warm.py', 'baseToolSha256': sha_file(os.path.join(ROOT, 'tools', 'v44-qa-warm.py')),
        'status': 'PROPOSED CANDIDATES ONLY — awaiting 锈笔 choice; no candidate here is a signed 35% gate',
        'sharedHSVROI': 'identical to tools/v44-qa-warm.py: H in [0,50], S>=.25,V>=.15; calm frame; exclude y<192, y>=1408, player box x[1100,1460),y[1180,1408)',
        'candidateA_whole_frame_hsv': 'Whole background incl warm-tinted ground: v43 ~84%. Lead/Chief feedback: likely counts ground, not 锈笔 original brick-vs-steel intent; keep as reference only, NOT proposed gate.',
        'candidateB_bright_warm_proxy': 'Colorimetric proxy for non-ground warm brick/ember/amber objects = base warm mask AND V>=0.40 (or 0.45). NOT semantic segmentation; threshold must be chosen by 锈笔. v43 values in results.',
        'candidateC_hue_family_distribution': 'Chromatic pixels (S>=.15,V>=.15) by hue family over ROI, plus low-chroma/dark share. No arbitrary 35% chosen until art director sets target.',
        'results': recs,
    }
    out = os.path.join(ROOT, a.out_json) if not os.path.isabs(a.out_json) else a.out_json
    os.makedirs(os.path.dirname(out), exist_ok=True); open(out, 'w', encoding='utf-8').write(json.dumps(obj, ensure_ascii=False, indent=2) + '\n')
    for r in recs:
        print('\n' + r['image']);
        for x in r['warm_value_strata_percent_of_roi']: print('  warm V', x['V_band'], str(x['percent_roi']) + '%')
        print('  bright proxies:', ', '.join('V>=%.2f:%.3f%%' % (x['V_min'], x['percent_roi']) for x in r['warm_bright_proxy_percent_roi']))
        print('  hue families:', ', '.join('%s:%.3f%%' % (x['family'], x['percent_roi']) for x in r['hue_families_chromatic_percent_of_roi']))
        print('  cool/gray:', ', '.join('%s:%.4f%%' % (x['category'], x['percent_roi']) for x in r['cool_steel_candidates_percent_roi']))
    print('wrote', out)

if __name__ == '__main__':
    main()
