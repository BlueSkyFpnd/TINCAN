#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
p1b-gate5-v43.py — Gate5 终验（d2020d8）测量：§2.9 同口径 + FX1 差分/方向 + 多爆过曝 + 主题/q0/gl0。
输出 reports/v43_p1b_final_gate_measure.json + shots/v43_p1b/gate5/ 下的 lowlight 与裁切。
"""
import sys, os, json, argparse, datetime, statistics
sys.dont_write_bytecode = True
import importlib.util
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..'))
_spec = importlib.util.spec_from_file_location('artll', os.path.join(HERE, 'art-lowlight-v43.py'))
ll = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(ll)


def rl(r): return [r['x'], r['y'], r['w'], r['h']]
def phase_of(rec):
    pl = rec['rois']['player']; hp = pl.get('hp'); inv = pl.get('inv')
    return ('hit' if ((hp is not None and hp < 3) or (inv is not None and inv > 0)) else 'calm')


def measure_play(rec, orig, sim):
    Yo, Ys = ll.rel_lum(orig), ll.rel_lum(sim); rois = rec['rois']
    out = {'file': rec['file'], 'scene': rec['scene'], 'imageStats': ll.image_stats(orig), 'simImageStats': ll.image_stats(sim),
           'playerState': {'hp': rois['player'].get('hp'), 'inv': rois['player'].get('inv')}, 'playerBbox': rois['player'].get('bbox')}
    pb = ll.bd(rois['player']['bbox'])
    out['player'] = {'orig': ll.subject_ground(Yo, pb), 'sim': ll.subject_ground(Ys, pb)}
    ens = []
    for e in rois.get('enemies', []):
        b = e['bbox']
        if b['x0'] < 6 or b['y0'] < 6 or b['x1'] > orig.shape[1] - 6 or b['y1'] > orig.shape[0] - 6: continue
        r = {'type': e['type'], 'col': e.get('col'), 'bbox': [b['x0'], b['y0'], b['x1'], b['y1']], 'x': e.get('x'), 'y': e.get('y'), 'hp': e.get('hp')}
        for tag, Y in (('orig', Yo), ('sim', Ys)): r[tag] = ll.subject_ground(Y, ll.bd(b))
        ens.append(r)
    out['enemies'] = ens
    out['enemySummary'] = {}
    for tag in ('orig', 'sim'):
        cs = [e[tag]['contrast_hi'] for e in ens if e.get(tag)]
        out['enemySummary'][tag] = {'n': len(cs), 'min': min(cs) if cs else None, 'median': float(np.median(cs)) if cs else None, 'max': max(cs) if cs else None}
    hud = {}
    for name in ('waveText', 'waveNum', 'themeLine', 'scoreLabel', 'scoreNum'):
        rect = rl(rois['hud'][name]); hud[name] = {'orig': ll.text_panel_contrast(Yo, rect, 92.0), 'sim': ll.text_panel_contrast(Ys, rect, 92.0)}
    out['hud'] = hud
    out['groundLstar'] = {'orig': (out['player']['orig'] or {}).get('groundLstarMean'), 'sim': (out['player']['sim'] or {}).get('groundLstarMean')}
    out['glStats'] = rois.get('glStats')
    return out


def measure_alerts(rec, orig, sim):
    Yo, Ys = ll.rel_lum(orig), ll.rel_lum(sim); rings, snipers = [], []
    for a in rec['rois'].get('alerts', []):
        if a['kind'] == 'spawn': rings.append({'orig': ll.ring_contrast(Yo, a), 'sim': ll.ring_contrast(Ys, a), 'geom': a})
        elif a['kind'] == 'sniper': snipers.append({'orig': ll.sniper_contrast(Yo, a), 'sim': ll.sniper_contrast(Ys, a), 'geom': a})
    return {'file': rec['file'], 'rings': rings, 'snipers': snipers, 'imageStats': ll.image_stats(orig), 'simImageStats': ll.image_stats(sim)}


def ground_p35_lstar(Y, bbox, ring=0.30):
    x0, y0, x1, y1 = bbox; w = x1 - x0; h = y1 - y0; H, W = Y.shape
    ex0 = int(max(0, np.floor(x0 - w * ring))); ex1 = int(min(W, np.ceil(x1 + w * ring)))
    ey0 = int(max(0, np.floor(y0 - h * ring))); ey1 = int(min(H, np.ceil(y1 + h * ring)))
    reg = Y[ey0:ey1, ex0:ex1]; yy, xx = np.mgrid[ey0:ey1, ex0:ex1]
    g = reg[(xx < x0) | (xx > x1) | (yy < y0) | (yy > y1)]
    if g.size < 32: return None
    return round(float(ll.lstar_of(np.float32(float(np.percentile(g, 35))))), 1)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dir', default=os.path.join(ROOT, 'shots', 'v43_p1b', 'gate5'))
    ap.add_argument('--out', default=os.path.join(ROOT, 'reports', 'v43_p1b_final_gate_measure.json'))
    ap.add_argument('--code-head', default='d2020d8')
    args = ap.parse_args(); D = os.path.abspath(args.dir)
    man = json.load(open(os.path.join(D, 'manifest.json'), 'r', encoding='utf-8'))
    shots = {s['key']: s for s in man['shots']}
    def rec(k): return shots[k]
    def load(k): return ll.load_rgb(os.path.join(D, rec(k)['file']))
    def lj(p):
        try: return json.load(open(os.path.join(ROOT, p), 'r', encoding='utf-8'))
        except Exception: return None
    probe = lj('reports/v43_p1b_gate5_probe.json')

    sims = {}
    for k in shots:
        orig = load(k); sim = ll.simulate(orig); sims[k] = sim
        Image.fromarray(sim).save(os.path.join(D, 'lowlight_' + k[3:] + '.png'), optimize=False)
    print('simulated', len(sims))

    play_keys = [k for k in shots if k.startswith('g5_play_calm') or k.startswith('g5_play_hit')]
    calm_keys = [k for k in play_keys if phase_of(rec(k)) == 'calm']
    MAIN = calm_keys[0] if calm_keys else play_keys[0]
    P = measure_play(rec(MAIN), load(MAIN), sims[MAIN])
    AL = measure_alerts(rec('g5_alerts'), load('g5_alerts'), sims['g5_alerts'])

    runs = []
    for k in play_keys:
        r = rec(k); orig = load(k); sim = sims[k]; Yo, Ys = ll.rel_lum(orig), ll.rel_lum(sim)
        pb = ll.bd(r['rois']['player']['bbox']); po = ll.subject_ground(Yo, pb); ps = ll.subject_ground(Ys, pb)
        pl = r['rois']['player']
        runs.append({'key': k, 'file': r['file'], 'settleMs': r.get('settleMs'), 'simT': r['scene'].get('simT'), 'hp': pl.get('hp'), 'inv': pl.get('inv'), 'phase': phase_of(r),
                     'parts': r['scene'].get('parts'), 'playerOrig': po, 'playerSim': ps})

    def agg(rs):
        out = {}
        for tag in ('playerOrig', 'playerSim'):
            vals = [r[tag]['contrast_hi'] for r in rs]
            out[tag] = ({'values': vals, 'n': len(vals), 'min': min(vals) if vals else None, 'max': max(vals) if vals else None, 'median': float(statistics.median(vals)) if vals else None, 'ge_4_5': sum(1 for v in vals if v >= 4.5)} if vals else None)
        for tag in ('playerOrig', 'playerSim'):
            out[tag + '_hiY'] = [r[tag]['hiY'] for r in rs]; out[tag + '_groundY'] = [r[tag]['groundY'] for r in rs]
        out['keys'] = [r['key'] for r in rs]
        return out

    calm_runs = [r for r in runs if r['phase'] == 'calm']; hit_runs = [r for r in runs if r['phase'] == 'hit']
    normal_hit = [r for r in hit_runs if r['playerOrig']['contrast_hi'] >= 10 and r['playerSim']['groundY'] <= 0.12]; glow_hit = [r for r in hit_runs if not (r['playerOrig']['contrast_hi'] >= 10 and r['playerSim']['groundY'] <= 0.12)]
    rep = {'runs': runs, 'calm': agg(calm_runs), 'hit': agg(hit_runs), 'normalHit': agg(normal_hit), 'glowHit': agg(glow_hit)}

    # ---- FX1 muzzle ----
    MUZ = {'control': 'g5_muzzle_f0', 'frames': {}, 'controlGlFx': ((rec('g5_muzzle_f0')['rois'].get('glStats') or {}).get('fx') or {})}
    def diff_stats(ka, kb, box=None):
        a = load(ka).astype(np.float32); b = load(kb).astype(np.float32); d = np.abs(a - b).mean(axis=2)
        if box:
            x0, y0, x1, y1 = [int(v) for v in box]; d = d[max(0, y0):min(d.shape[0], y1), max(0, x0):min(d.shape[1], x1)]
        return {'mean': round(float(d.mean()), 3), 'max': round(float(d.max()), 1), 'pixels_gt6': int((d > 6).sum()), 'pixels_gt8': int((d > 8).sum()), 'pixels_gt20': int((d > 20).sum()), 'pixels': int(d.size)}
    pb = rec(MAIN)['rois']['player']['bbox']; pcx = (pb['x0'] + pb['x1']) / 2; pcy = (pb['y0'] + pb['y1']) / 2
    # 炮口 ROI：以 muzzle 投影点为中心（prepResult.dev），或退回玩家上方：约 220×150
    dev = (rec('g5_muzzle_f2').get('prepResult') or {}).get('dev') or [pcx, pcy - 80]
    roi = (int(dev[0] - 110), int(dev[1] - 75), int(dev[0] + 110), int(dev[1] + 75))
    MUZ['roi'] = list(roi); MUZ['muzzleDev'] = dev
    for i in (1, 2, 3):
        k = f'g5_muzzle_f{i}'
        if k not in shots: continue
        g = (rec(k)['rois'].get('glStats') or {}).get('fx') or {}
        d = diff_stats(k, 'g5_muzzle_f0', roi)
        # 方向性：在 ROI 内以 muzzle 投影点为界，上方（y<dev_y）与下方（y>=dev_y）的差分像素数
        a = load(k).astype(np.float32); b = load('g5_muzzle_f0').astype(np.float32); dd = np.abs(a - b).mean(axis=2)
        x0, y0, x1, y1 = roi; sub = dd[y0:y1, x0:x1]; yy = np.arange(y0, y1)[:, None]
        above = int(((sub > 8) & (yy < dev[1])).sum()); below = int(((sub > 8) & (yy >= dev[1])).sum())
        ys, xs = np.where(sub > 8); centroid = [round(float(x0 + xs.mean()), 1), round(float(y0 + ys.mean()), 1)] if len(xs) else None
        bbox = [int(x0 + xs.min()), int(y0 + ys.min()), int(x0 + xs.max()), int(y0 + ys.max())] if len(xs) else None
        MUZ['frames'][k] = {'glFx': {kk: g.get(kk) for kk in ('muzzleAge', 'muzzleVis', 'muzzleOpacity', 'muzzleMeshY', 'muzzleCell', 'muzzleScale', 'parts')}, 'diff': d, 'aboveDev': above, 'belowDev': below, 'centroid': centroid, 'diffBbox': bbox, 'prepResult': rec(k).get('prepResult')}
        # crop: 320×300 around muzzle dev (3x)
        im = Image.open(os.path.join(D, rec(k)['file'])).convert('RGB')
        bx = (int(dev[0] - 160), int(dev[1] - 150), int(dev[0] + 160), int(dev[1] + 150)); bx = (max(0, bx[0]), max(0, bx[1]), min(im.width, bx[2]), min(im.height, bx[3]))
        im.crop(bx).resize(((bx[2] - bx[0]) * 3, (bx[3] - bx[1]) * 3), Image.LANCZOS).save(os.path.join(D, 'muzzle_crop_' + k.split('_')[-1] + '.png'))
    im0 = Image.open(os.path.join(D, rec('g5_muzzle_f0')['file'])).convert('RGB'); im0.crop(bx).resize(((bx[2] - bx[0]) * 3, (bx[3] - bx[1]) * 3), Image.LANCZOS).save(os.path.join(D, 'muzzle_crop_f0.png'))
    tw = os.path.join(D, 'probe_muzzle_toggle_with.png'); tWo = os.path.join(D, 'probe_muzzle_toggle_without.png')
    if os.path.exists(tw) and os.path.exists(tWo):
        a = np.asarray(Image.open(tw).convert('RGB')).astype(np.float32); b = np.asarray(Image.open(tWo).convert('RGB')).astype(np.float32)
        d = np.abs(a - b).mean(axis=2); ys, xs = np.where(d > 8)
        MUZ['toggleDiff'] = {'mean': round(float(d.mean()), 4), 'max': round(float(d.max()), 1), 'pixels_gt6': int((d > 6).sum()), 'pixels_gt8': int((d > 8).sum()), 'pixels_gt20': int((d > 20).sum()), 'bbox_gt8': ([int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())] if len(xs) else None)}
        # toggle crop
        box = (int(dev[0] - 160), int(dev[1] - 150), int(dev[0] + 160), int(dev[1] + 150))
        Image.open(tw).convert('RGB').crop(box).resize((960, 900), Image.LANCZOS).save(os.path.join(D, 'probe_toggle_with_crop.png'))
        Image.open(tWo).convert('RGB').crop(box).resize((960, 900), Image.LANCZOS).save(os.path.join(D, 'probe_toggle_without_crop.png'))
    MUZ['flameAtlas'] = (probe or {}).get('flameAtlas'); MUZ['toggleProbe'] = (probe or {}).get('muzzleToggle')

    # ---- themes ----
    def tframe(k):
        r = rec(k); orig = load(k); Yo = ll.rel_lum(orig); rois = r['rois']; pb = ll.bd(rois['player']['bbox']); po = ll.subject_ground(Yo, pb)
        st = ll.image_stats(orig); ground = (po or {}).get('groundLstarMean')
        return {'key': k, 'file': r['file'], 'wave': r['scene'].get('wave'), 'themeName': r['scene'].get('themeName'), 'phase': phase_of(r), 'hp': rois['player'].get('hp'), 'inv': rois['player'].get('inv'), 'simT': r['scene'].get('simT'), 'parts': r['scene'].get('parts'),
                'meanLstar': st['meanLstar'], 'groundLstar': ground, 'groundP35': ground_p35_lstar(Yo, pb), 'overexposed': st['overexposed_frac_ge0.98'], 'srgbP99': st['sRGB_p99'],
                'playerOrig': (po or {}).get('contrast_hi'), 'playerSim': ((ll.subject_ground(ll.rel_lum(sims[k]), pb) or {}).get('contrast_hi')),
                'pass_mean': 22.0 <= st['meanLstar'] <= 30.0, 'pass_ground': 20.0 <= (ground or 0) <= 32.0, 'pass': bool(22.0 <= st['meanLstar'] <= 30.0 and 20.0 <= (ground or 0) <= 32.0)}
    THEMES = {}
    for tk, cands, w, cn in (('forge', [k for k in play_keys if k.startswith('g5_play_calm')], 7, '熔炉'), ('swamp', ['g5_theme_swamp_a', 'g5_theme_swamp_b'], 12, '泥沼'), ('ruins', ['g5_theme_ruins_a', 'g5_theme_ruins_b'], 17, '废墟'), ('sandstone', ['g5_theme_sandstone_a', 'g5_theme_sandstone_b'], 25, '砂岩'), ('wilds', ['g5_theme_wilds_a', 'g5_theme_wilds_b'], 27, '荒野')):
        frames = [tframe(k) for k in cands if k in shots]
        if not frames: continue
        calmf = [f for f in frames if f['phase'] == 'calm']
        chosen = calmf[0] if calmf else frames[0]
        t = dict(chosen); t['themeCn'] = cn; t['wave'] = w; t['calmFrames'] = [f for f in frames if f['phase'] == 'calm']; t['calmCount'] = len(calmf)
        t['frames'] = [{'key': f['key'], 'phase': f['phase'], 'meanLstar': f['meanLstar'], 'groundLstar': f['groundLstar'], 'groundP35': f['groundP35'], 'overexposed': f['overexposed'], 'playerSim': f['playerSim'], 'pass': f['pass']} for f in frames]
        # 主题判定：优先用全部平静帧判定（任一平静帧超限即记 FAIL 并列出）
        t['passAllCalm'] = all(f['pass'] for f in calmf) if calmf else False
        THEMES[tk] = t
    themesPass = all(t['passAllCalm'] for t in THEMES.values()) and len(THEMES) == 5

    # ---- q0 / gl0 ----
    q0 = measure_play(rec('g5_q0_play'), load('g5_q0_play'), sims['g5_q0_play'])
    GL0 = {}
    for k in ('g5_gl0_calm', 'g5_gl0_hit1', 'g5_gl0_hit2'):
        if k in shots: GL0[k] = measure_play(rec(k), load(k), sims[k])

    # ---- multiboom ----
    MB = {}
    for k in ('g5_multiboom_f1', 'g5_multiboom_f2'):
        if k not in shots: continue
        r = rec(k); orig = load(k); st = ll.image_stats(orig); fx = (r['rois'].get('glStats') or {}).get('fx') or {}
        im = Image.open(os.path.join(D, r['file'])).convert('RGB'); im.crop((640, 300, 1920, 1300)).save(os.path.join(D, 'multiboom_crop_' + k.split('_')[-1] + '.png'))
        MB[k] = {'file': r['file'], 'settleMs': r.get('settleMs'), 'simT': r['scene'].get('simT'), 'imageStats': st, 'overexposed': st['overexposed_frac_ge0.98'], 'srgbP99': st['sRGB_p99'], 'fx': {kk: fx.get(kk) for kk in ('fireAge', 'ringAge', 'parts', 'partsAdd', 'partsAlpha', 'firesVis', 'ringsVis')}, 'phase': phase_of(r), 'prepResult': r.get('prepResult')}

    # ---- Gate 15 ----
    rings_orig = [r['orig']['contrast'] for r in AL['rings'] if r.get('orig')]; rings_sim = [r['sim']['contrast'] for r in AL['rings'] if r.get('sim')]
    sni_orig = [s['orig']['contrast'] for s in AL['snipers'] if s.get('orig')]; sni_sim = [s['sim']['contrast'] for s in AL['snipers'] if s.get('sim')]
    G = [
        ('meanLstar_22_30', '画面平均 L* 22–30', P['imageStats']['meanLstar'], 22.0, 30.0, 'range'),
        ('groundLstar_20_32', '地面 L*（玩家周边均值）20–32', P['groundLstar']['orig'], 20.0, 32.0, 'range'),
        ('overexposed_lt_1pct', '过曝像素占比 <1%', P['imageStats']['overexposed_frac_ge0.98'], 0.0, 0.01, 'range'),
        ('srgb_p99_lt_0_98', 'sRGB p99 <0.98', P['imageStats']['sRGB_p99'], 0.0, 0.98, 'range'),
        ('player_orig_ge_4_5', '玩家 vs 局部地面（原图）≥4.5', P['player']['orig']['contrast_hi'], 4.5, None, 'ge'),
        ('player_sim_ge_4_5', '玩家 vs 局部地面（模拟后）≥4.5', P['player']['sim']['contrast_hi'], 4.5, None, 'ge'),
        ('enemy_orig_ge_3', '敌车最差（原图）≥3.0', P['enemySummary']['orig']['min'], 3.0, None, 'ge'),
        ('enemy_sim_ge_3', '敌车最差（模拟后）≥3.0', P['enemySummary']['sim']['min'], 3.0, None, 'ge'),
        ('hud_wave_orig_ge_7', 'HUD 正文 WAVE（原图）≥7', P['hud']['waveText']['orig']['contrast'], 7.0, None, 'ge'),
        ('hud_wave_sim_ge_4_5', 'HUD 正文 WAVE（模拟后）≥4.5', P['hud']['waveText']['sim']['contrast'], 4.5, None, 'ge'),
        ('hud_theme_sim_ge_3', 'HUD 主题行（模拟后）≥3.0', P['hud']['themeLine']['sim']['contrast'], 3.0, None, 'ge'),
        ('rings_orig_ge_4_5', '出生预警环×2（原图）≥4.5', rings_orig, 4.5, None, 'all_ge'),
        ('rings_sim_ge_3', '出生预警环×2（模拟后）≥3.0', rings_sim, 3.0, None, 'all_ge'),
        ('sniper_orig_ge_4_5', '狙击瞄准线（原图）≥4.5', sni_orig, 4.5, None, 'all_ge'),
        ('sniper_sim_ge_3', '狙击瞄准线（模拟后）≥3.0', sni_sim, 3.0, None, 'all_ge'),
    ]
    gate = []
    for gid, item, val, lo, hi, kind in G:
        vs = val if isinstance(val, list) else [val]
        ok = all(v is not None for v in vs) and (all((lo <= v <= hi) for v in vs) if kind == 'range' else all(v >= lo for v in vs))
        gate.append({'id': gid, 'item': item, 'value': val, 'min': lo, 'max': hi, 'pass': bool(ok)})

    def ps(p):
        r = lj(p)
        if not r: return None
        gc = (r.get('gpu') or {}).get('gameContext') or {}; m = r['metrics']
        return {'file': p, 'avgFps': m.get('avgFps'), 'avgFrameMs': m.get('avgFrameMs'), 'onePctLowFps': m.get('onePctLowFps'), 'onePctLowMs': m.get('onePctLowFrameMs'), 'p99Ms': m.get('p99Ms'), 'maxMs': m.get('maxMs'), 'over16_7': m.get('over16_7ms'), 'frames': m.get('frames'),
                'workMean': (m.get('workMs') or {}).get('mean'), 'workP99': (m.get('workMs') or {}).get('p99'), 'callsMean': (m.get('draw') or {}).get('callsMean'), 'trianglesMean': (m.get('draw') or {}).get('trianglesMean'), 'memory': gc.get('memory'), 'programs': gc.get('programs'), 'scene': r.get('scene'), 'gpu': (r.get('gpu') or {}).get('renderer'), 'hardware': (r.get('gpu') or {}).get('hardware')}
    perf = {'wave07': ps('reports/v43_p1b_gate5_perf_wave07.json'), 'wave25': ps('reports/v43_p1b_gate5_perf_wave25.json'), 'q1_wave07': ps('reports/v43_p1b_gate5_perf_q1_wave07.json'), 'frameinfo': (probe or {}).get('frameinfo')}

    passed = sum(1 for x in gate if x['pass'])
    doc = {'schema': 'tincan-p1b5-final-gate-measure-v1', 'generatedAt': datetime.datetime.now().astimezone().isoformat(timespec='seconds'), 'codeHead': args.code_head,
           'manifest': {'page': man.get('page43'), 'generatedAt': man.get('generatedAt'), 'shots': len(man.get('shots', [])), 'failures': man.get('failures')},
           'gate': gate, 'passCount': passed, 'total': len(gate), 'pass': passed == len(gate),
           'measurements': {'mainPlayKey': MAIN, 'calmKeys': calm_keys, 'play': P, 'alerts': AL, 'repeat': rep, 'themes': THEMES, 'themesPass': themesPass, 'q0': q0, 'gl0': GL0, 'multiboom': MB},
           'fx': {'muzzle': MUZ}, 'perf': perf,
           'shotsAll': [{'key': s['key'], 'file': s['file'], 'png': s['png'], 'jsErr': s.get('errorCount'), 'browserLog': len(s.get('browserLogErrors') or []), 'url': s['url'], 'settleMs': s.get('settleMs'),
                         'scene': {k: s['scene'].get(k) for k in ('mode', 'wave', 'themeName', 'perfOpt', 'renderGL', 'simT', 'enemies', 'bullets', 'parts')}, 'player': {'hp': s['rois']['player'].get('hp'), 'inv': s['rois']['player'].get('inv')},
                         'gpu': (s.get('gpu') or {}).get('renderer'), 'viewport': s.get('viewport'), 'glStats': s['rois'].get('glStats'), 'prepResult': s.get('prepResult')} for s in man['shots']]}
    json.dump(doc, open(args.out, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)

    print('\n=== GATE5 15 ==='); [print(('PASS' if x['pass'] else 'FAIL'), x['id'], x['value']) for x in gate]
    print('TOTAL', passed, '/', len(gate), 'MAIN', MAIN, 'calmKeys', calm_keys)
    print('calm sim', rep['calm']['playerSim']); print('hit sim', rep['hit']['playerSim']); print('normalHit', rep['normalHit']['playerSim'] and rep['normalHit']['playerSim']['values'], 'glowHit', rep['glowHit']['playerSim'] and rep['glowHit']['playerSim']['values'])
    print('calm hiY', rep['calm']['playerSim_hiY'], 'groundY', rep['calm']['playerSim_groundY'])
    print('MUZ roi', MUZ['roi'], 'dev', dev, 'toggle', json.dumps(MUZ.get('toggleDiff')))
    for k, v in MUZ['frames'].items(): print('  muzzle', k, 'cell', v['glFx'].get('muzzleCell'), 'age', v['glFx'].get('muzzleAge'), 'op', v['glFx'].get('muzzleOpacity'), 'diff>8', v['diff']['pixels_gt8'], '>6', v['diff']['pixels_gt6'], 'max', v['diff']['max'], 'above/below', v['aboveDev'], '/', v['belowDev'], 'centroid', v['centroid'], 'bbox', v['diffBbox'])
    print('flameAtlas', json.dumps((MUZ.get('flameAtlas') or {}).get('frames')))
    for k, t in THEMES.items():
        print('theme', k, 'chosen', t['key'], t['phase'], 'L*', t['meanLstar'], 'ground', t['groundLstar'], 'P35', t['groundP35'], 'over', t['overexposed'], 'playerSim', t['playerSim'], 'calmN', t['calmCount'], 'passAllCalm', t['passAllCalm'])
        for f in t['frames']: print('    frame', f['key'], f['phase'], 'L*', f['meanLstar'], 'ground', f['groundLstar'], 'playerSim', f['playerSim'], 'pass', f['pass'])
    print('q0: L*', q0['imageStats']['meanLstar'], 'ground', q0['groundLstar']['orig'], 'player', q0['player']['orig']['contrast_hi'], q0['player']['sim']['contrast_hi'], 'enemy', q0['enemySummary']['orig']['min'], q0['enemySummary']['sim']['min'], 'hud', q0['hud']['waveText']['orig']['contrast'], q0['hud']['waveText']['sim']['contrast'], 'theme', q0['hud']['themeLine']['orig']['contrast'], q0['hud']['themeLine']['sim']['contrast'], 'p99', q0['imageStats']['sRGB_p99'], 'over', q0['imageStats']['overexposed_frac_ge0.98'])
    for k, g in GL0.items(): print('gl0', k, 'hp', g['playerState']['hp'], 'inv', g['playerState']['inv'], 'player', g['player']['orig']['contrast_hi'], '/', g['player']['sim']['contrast_hi'], 'L*', g['imageStats']['meanLstar'])
    for k, v in MB.items(): print('multiboom', k, 'settle', v['settleMs'], 't', v['simT'], 'over', round(v['overexposed'] * 100, 3), '%', 'p99', v['srgbP99'], 'meanL*', v['imageStats']['meanLstar'], 'fx', json.dumps(v['fx']))
    for k, v in perf.items():
        if v and 'avgFps' in v: print('perf', k, 'avg', v['avgFps'], '1%low', v['onePctLowFps'], 'p99', v['p99Ms'], 'max', v['maxMs'], 'work', v['workMean'], 'calls', v['callsMean'], 'tris', v['trianglesMean'], 'mem', v['memory'])
        elif v: print('frameinfo', k, 'calls', v.get('callsMean'), 'med', v.get('callsMedian'), 'min', v.get('callsMin'), 'max', v.get('callsMax'), 'tris', v.get('trisMean'), 'frames', v.get('frames'))
    print('wrote', args.out)


if __name__ == '__main__':
    main()
