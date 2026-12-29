#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v44 QA — reproducible warm-hue area metric (proposed for P0-03b ruins ≤35% gate).

Reads original 2560x1600 calm-play screenshots only; never edits source images.
Usage (repo root):
  <bundled python> tools/v44-qa-warm.py --image=path1.png --image=path2.png \
      --out-json=reports/v44/qa/warm_color_baseline.json --masks-dir=reports/v44/qa

Domain (proposed, pending 锈笔 alignment):
  sRGB normalized -> standard HSV hexcone.
  warm := 0° <= H <= 50° and S >= 0.25 and V >= 0.15.
  ROI := full frame minus top 12% H, bottom 12% H, and a generous player/ivory-ring box
         x ∈ [1100/2560, 1460/2560)W, y ∈ [1180/1600, 1408/1600)H.
  Only calm play frames with no warning/alert overlays are eligible.
"""
import argparse, hashlib, json, os, sys
from datetime import datetime, timezone
import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))

def sha256_file(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''):
            h.update(b)
    return h.hexdigest()

def hsv_warm(rgb_u8):
    rgb = rgb_u8.astype(np.float32) / 255.0
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mx = rgb.max(axis=2); mn = rgb.min(axis=2); d = mx - mn
    h = np.zeros(mx.shape, dtype=np.float32)
    nz = d > 1e-8
    m = nz & (mx == r); h[m] = ((g - b)[m] / d[m]) % 6.0
    m = nz & (mx == g); h[m] = ((b - r)[m] / d[m]) + 2.0
    m = nz & (mx == b); h[m] = ((r - g)[m] / d[m]) + 4.0
    h *= 60.0
    s = np.where(mx > 0, d / np.maximum(mx, 1e-8), 0.0)
    v = mx
    return h, s, v

def roi_mask(W, H):
    roi = np.ones((H, W), dtype=bool)
    y_top = int(round(0.12 * H)); y_bot = int(round(0.88 * H))
    roi[:y_top, :] = False; roi[y_bot:, :] = False
    x0 = int(round((1100.0 / 2560.0) * W)); x1 = int(round((1460.0 / 2560.0) * W))
    py0 = int(round((1180.0 / 1600.0) * H)); py1 = y_bot
    roi[py0:py1, x0:x1] = False
    return roi, {'top_excluded_rows': y_top, 'bottom_from_row': y_bot, 'player_box_xyxy': [x0, py0, x1, py1]}

def measure(path, masks_dir=None, sensitivity=False):
    im = Image.open(path).convert('RGB')
    W, H = im.size
    rgb = np.asarray(im, dtype=np.uint8)
    h, s, v = hsv_warm(rgb)
    roi, roi_meta = roi_mask(W, H)
    warm = (h >= 0.0) & (h <= 50.0) & (s >= 0.25) & (v >= 0.15)
    n_roi = int(roi.sum()); n_warm = int((roi & warm).sum()); n_all_warm = int(warm.sum())
    rec = {
        'image': os.path.relpath(os.path.abspath(path), ROOT).replace('\\', '/'),
        'sha256': sha256_file(path), 'bytes': os.path.getsize(path), 'width': W, 'height': H,
        'expected_original_size': [2560, 1600], 'native_size_ok': [W, H] == [2560, 1600],
        'roi_pixels': n_roi, 'roi_fraction': round(n_roi / float(W * H), 8),
        'warm_pixels_in_roi': n_warm, 'warm_fraction_roi': round(n_warm / float(n_roi), 8),
        'warm_percent_roi': round(100.0 * n_warm / float(n_roi), 4),
        'reference_full_frame_percent_no_exclusions': round(100.0 * n_all_warm / float(W * H), 4),
        'roi_mask': roi_meta,
        'breakdown_roi_percent': {
            'warm': round(100.0 * n_warm / n_roi, 4),
            'neutral_low_saturation': round(100.0 * float((roi & (s < 0.25)).sum()) / n_roi, 4),
            'dark_low_value_with_sat': round(100.0 * float((roi & (s >= 0.25) & (v < 0.15)).sum()) / n_roi, 4),
            'other_hue': round(100.0 * float((roi & (s >= 0.25) & (v >= 0.15) & ~((h >= 0.0) & (h <= 50.0))).sum()) / n_roi, 4),
        },
    }
    if sensitivity:
        srows = []
        for sat, val in [(0.15, 0.08), (0.20, 0.10), (0.20, 0.15), (0.25, 0.15), (0.25, 0.20), (0.30, 0.20), (0.35, 0.20)]:
            m = (h >= 0.0) & (h <= 50.0) & (s >= sat) & (v >= val)
            srows.append({'S_min': sat, 'V_min': val, 'warm_percent_roi': round(100.0 * float((roi & m).sum()) / n_roi, 4)})
        rec['sensitivity_hue_0_50'] = srows
    if masks_dir:
        os.makedirs(masks_dir, exist_ok=True)
        out = (rgb.astype(np.float32) * 0.22).astype(np.uint8)
        out[roi & warm] = (255, 140, 20)   # orange = warm
        out[roi & ~warm] = (50, 170, 210)  # cyan = not warm
        out[~roi] = (35, 35, 35)            # dark gray = excluded UI/player/border
        stem = os.path.splitext(os.path.basename(path))[0]
        mp = os.path.join(masks_dir, 'warm_mask_' + stem + '.png')
        Image.fromarray(out).save(mp)
        rec['mask_preview'] = os.path.relpath(mp, ROOT).replace('\\', '/')
    return rec

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--image', action='append', default=[])
    ap.add_argument('--out-json', default='reports/v44/qa/warm_color_baseline.json')
    ap.add_argument('--masks-dir', default='')
    ap.add_argument('--sensitivity', action='store_true')
    ap.add_argument('--tag', default='v43_ruins_baseline_proposed')
    a = ap.parse_args()
    if not a.image:
        ap.error('at least one --image required')
    out = os.path.abspath(a.out_json) if os.path.isabs(a.out_json) else os.path.join(ROOT, a.out_json)
    masks = (os.path.join(ROOT, a.masks_dir) if not os.path.isabs(a.masks_dir) else a.masks_dir) if a.masks_dir else None
    recs = []
    for i, p in enumerate(a.image):
        apath = p if os.path.isabs(p) else os.path.join(ROOT, p)
        if not os.path.isfile(apath): raise SystemExit('missing image: ' + p)
        recs.append(measure(apath, masks, a.sensitivity and i == 0))
    rep = {
        'schema': 'tincan-v44-warm-area-v1', 'generatedAt': datetime.now(timezone.utc).isoformat(timespec='seconds'),
        'tool': 'tools/v44-qa-warm.py', 'toolSha256': sha256_file(os.path.abspath(__file__)), 'tag': a.tag,
        'status': 'PROPOSED — pending alignment/sign-off with 锈笔 before P0-03b gate use',
        'domain': {
            'colorSpace': 'sRGB 8-bit normalized to [0,1], standard HSV hexcone (delta>0; H in degrees [0,360))',
            'warm_condition': '0 <= H <= 50 AND S >= 0.25 AND V >= 0.15',
            'rationale': 'Captures orange/amber/rust/ember/player warm end; excludes green/blue cool walls, neutral gray steel, near-black holes, and pink/magenta warning hues. Sensitivity curve is reported, not used to tune the result.',
            'roi': 'Only validated calm play frames with no telegraph/alert overlays. Exclude top 12% H and bottom 12% H for HUD/pause/score/zoom and bottom UI; additionally exclude player+ivory ring safety box x=[1100/2560,1460/2560)W, y=[1180/1600,1408/1600)H. Fraction is warm_pixels_in_roi / roi_pixels (not / full frame).',
            'threshold_v44_p0_03b': 'warm_fraction_roi <= 0.35 (35%)',
            'intendedCamera': '2560x1600 DPR1 hardware GPU, qlt=2 gl=1 H pipeline zoom1.4 tilt33 yaw0 seed43 art=rustforge, ruins wave17 ff240 calm play',
        },
        'results': recs,
    }
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, 'w', encoding='utf-8') as f: json.dump(rep, f, ensure_ascii=False, indent=2); f.write('\n')
    for r in recs:
        print('%s  %dx%d  warm %d/%d = %.4f%% (full-frame ref %.4f%%)' % (r['image'], r['width'], r['height'], r['warm_pixels_in_roi'], r['roi_pixels'], r['warm_percent_roi'], r['reference_full_frame_percent_no_exclusions']))
    print('wrote', os.path.relpath(os.path.abspath(out), ROOT))

if __name__ == '__main__':
    main()
