#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
p1b-gate3-v43.py — P1b-3 Gate（P0 关闭 + 环境升级）独立复测测量
复用 tools/art-lowlight-v43.py 的测量函数（与 W7 / Gate1 / Gate2 同口径：§2.9 模拟 sRGB*0.73 → 线性 +0.06 → sRGB）。
输入：shots/v43_p1b/gate3/manifest.json、reports/v43_p1b_gate3_probe.json、reports/v43_p1b_gate3_perf_*.json
输出：shots/v43_p1b/gate3/lowlight_*.png + 裁切图 + reports/v43_p1b_env_gate_measure.json
"""
import sys, os, json, argparse, datetime, statistics, subprocess
sys.dont_write_bytecode = True
import importlib.util
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..'))
_spec = importlib.util.spec_from_file_location('artll', os.path.join(HERE, 'art-lowlight-v43.py'))
ll = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(ll)


def rl(r): return [r['x'], r['y'], r['w'], r['h']]


def measure_play(rec, orig, sim):
    Yo, Ys = ll.rel_lum(orig), ll.rel_lum(sim); rois = rec['rois']
    out = {'file': rec['file'], 'scene': rec['scene'], 'imageStats': ll.image_stats(orig), 'simImageStats': ll.image_stats(sim),
           'playerState': {'hp': rois['player'].get('hp'), 'inv': rois['player'].get('inv')},
           'playerBbox': rois['player'].get('bbox')}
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


def measure_cards(rec, orig, sim):
    Yo, Ys = ll.rel_lum(orig), ll.rel_lum(sim)
    out = {'file': rec['file'], 'imageStats': ll.image_stats(orig), 'simImageStats': ll.image_stats(sim), 'cards': []}
    for c in (rec['rois'].get('cards') or []):
        item = {'i': c['i'], 'name': c['name']}
        for part in ('rect', 'title', 'desc'):
            rect = rl(c[part]); item[part] = {'orig': ll.text_panel_contrast(Yo, rect, 92.0), 'sim': ll.text_panel_contrast(Ys, rect, 92.0)}
        out['cards'].append(item)
    for part in ('title', 'desc'):
        for tag in ('orig', 'sim'):
            vals = [c[part][tag]['contrast'] for c in out['cards'] if c[part].get(tag)]
            out[f'{part}Summary_{tag}'] = {'n': len(vals), 'min': min(vals) if vals else None, 'median': float(np.median(vals)) if vals else None, 'max': max(vals) if vals else None}
    return out


def measure_alerts(rec, orig, sim):
    Yo, Ys = ll.rel_lum(orig), ll.rel_lum(sim); rings, snipers = [], []
    for a in rec['rois'].get('alerts', []):
        if a['kind'] == 'spawn': rings.append({'orig': ll.ring_contrast(Yo, a), 'sim': ll.ring_contrast(Ys, a), 'geom': a})
        elif a['kind'] == 'sniper': snipers.append({'orig': ll.sniper_contrast(Yo, a), 'sim': ll.sniper_contrast(Ys, a), 'geom': a})
    return {'file': rec['file'], 'prepResult': rec.get('prepResult'), 'rings': rings, 'snipers': snipers, 'imageStats': ll.image_stats(orig), 'simImageStats': ll.image_stats(sim)}


def ground_p35_lstar(Y, bbox, ring=0.30):
    x0, y0, x1, y1 = bbox; w = x1 - x0; h = y1 - y0; H, W = Y.shape
    ex0 = int(max(0, np.floor(x0 - w * ring))); ex1 = int(min(W, np.ceil(x1 + w * ring)))
    ey0 = int(max(0, np.floor(y0 - h * ring))); ey1 = int(min(H, np.ceil(y1 + h * ring)))
    reg = Y[ey0:ey1, ex0:ex1]; yy, xx = np.mgrid[ey0:ey1, ex0:ex1]
    g = reg[(xx < x0) | (xx > x1) | (yy < y0) | (yy > y1)]
    if g.size < 32: return None
    return round(float(ll.lstar_of(np.float32(float(np.percentile(g, 35))))), 1)


def gray(r): return {'mean': round(float(r[0]), 4), 'g': round(float(r[1]), 4), 'b': round(float(r[2]), 4)}


def seam_pixel_stats(im, pts, half=42):
    """在每个 glow 实例顶面中心裁 84x84：统计亮部（Y>0.35）中的暖色像素占比与均值色。白/冷白高光 R≈B；琥珀缝 R>G>B 且 R-B 明显。"""
    arr = np.asarray(im.convert('RGB')).astype(np.float32) / 255.0
    HH, WW = arr.shape[:2]; out = []
    for p in pts:
        if not p.get('screenIn'): continue
        x, y = int(round(p['x'])), int(round(p['y']))
        x0, x1, y0, y1 = max(0, x - half), min(WW, x + half), max(0, y - half), min(HH, y + half)
        c = arr[y0:y1, x0:x1, :]
        lum = 0.2126 * c[..., 0] + 0.7152 * c[..., 1] + 0.0722 * c[..., 2]
        bright = lum > 0.35
        nb = int(bright.sum())
        if nb == 0:
            out.append({'x': x, 'y': y, 'gx': p.get('gx'), 'gy': p.get('gy'), 'brightN': 0}); continue
        r = c[..., 0][bright]; g = c[..., 1][bright]; b = c[..., 2][bright]
        warm = (r - b) > 0.12
        nw = int(warm.sum())
        neutral = (np.maximum(np.maximum(r, g), b) - np.minimum(np.minimum(r, g), b)) < 0.06
        rec = {'x': x, 'y': y, 'gx': p.get('gx'), 'gy': p.get('gy'), 'brightN': nb, 'warmN': nw, 'warmFrac': round(nw / nb, 3), 'neutralFrac': round(float(neutral.sum()) / nb, 3)}
        if nw > 0:
            mr, mg, mb = float(r[warm].mean()), float(g[warm].mean()), float(b[warm].mean())
            rec['warmMeanRGB'] = [round(mr, 3), round(mg, 3), round(mb, 3)]
            rec['warmRminusB'] = round(mr - mb, 3)
            rec['warmRgtG'] = bool(mr > mg); rec['warmGgtB'] = bool(mg > mb)
            rec['amberLike'] = bool(mr > mg > mb and (mr - mb) > 0.15)
        out.append(rec)
    return out


def sobel_energy(im, bbox):
    """玩家 bbox 内细节量：灰度梯度幅值均值（0..1），衡量车体材质/花纹可见度（补充证据，非 Gate 门槛）。"""
    x0, y0, x1, y1 = [int(v) for v in bbox]
    a = np.asarray(im.convert('RGB')).astype(np.float32) / 255.0
    y0 = max(1, y0); x0 = max(1, x0); y1 = min(a.shape[0] - 1, y1); x1 = min(a.shape[1] - 1, x1)
    g = 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]
    gx = g[y0:y1, x0 + 1:x1 + 1] - g[y0:y1, x0 - 1:x1 - 1]
    gy = g[y0 + 1:y1 + 1, x0:x1] - g[y0 - 1:y1 - 1, x0:x1]
    return round(float(np.mean(np.sqrt(gx * gx + gy * gy))), 5)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dir', default=os.path.join(ROOT, 'shots', 'v43_p1b', 'gate3'))
    ap.add_argument('--out', default=os.path.join(ROOT, 'reports', 'v43_p1b_env_gate_measure.json'))
    ap.add_argument('--code-head', default='6472b7d')
    args = ap.parse_args(); D = os.path.abspath(args.dir)
    man = json.load(open(os.path.join(D, 'manifest.json'), 'r', encoding='utf-8'))
    shots = {s['key']: s for s in man['shots']}
    def rec(k): return shots[k]
    def load(k): return ll.load_rgb(os.path.join(D, rec(k)['file']))

    def lj(p):
        try: return json.load(open(os.path.join(ROOT, p), 'r', encoding='utf-8'))
        except Exception: return None

    probe = lj('reports/v43_p1b_gate3_probe.json')
    # 平静基准帧：优先用 ready 后立即冻结的 early 帧（首次受击前，hp3/inv<0）；无则退回 settle250 主帧
    MAIN_PLAY = 'g3_play_early1' if 'g3_play_early1' in shots else 'g3_play'
    ALERTS_K = 'g3_alerts_early' if 'g3_alerts_early' in shots else 'g3_alerts'
    Q0_MAIN = 'g3_q0_play_early' if 'g3_q0_play_early' in shots else 'g3_q0_play'
    # 1) 低亮度模拟图（跳过水面摆位帧）
    SKIP = ('g3_water', 'g3_water_f2', 'g3_water_f3')
    sims = {}
    for k in shots:
        if k in SKIP: continue
        orig = load(k); sim = ll.simulate(orig); sims[k] = sim
        Image.fromarray(sim).save(os.path.join(D, 'lowlight_' + k[3:] + '.png'), optimize=False)
    print('simulated', len(sims))

    P = measure_play(rec(MAIN_PLAY), load(MAIN_PLAY), sims[MAIN_PLAY])
    C = measure_cards(rec('g3_cards'), load('g3_cards'), sims['g3_cards'])
    AL = measure_alerts(rec(ALERTS_K), load(ALERTS_K), sims[ALERTS_K])

    # 2) 平静 / 受击重复（独立重载）
    runs = []
    for k in shots:
        if not k.startswith('g3_play'): continue
        orig = load(k); sim = sims[k]; Yo, Ys = ll.rel_lum(orig), ll.rel_lum(sim)
        pb = ll.bd(rec(k)['rois']['player']['bbox']); po = ll.subject_ground(Yo, pb); ps = ll.subject_ground(Ys, pb)
        pl = rec(k)['rois']['player']; hp = pl.get('hp'); inv = pl.get('inv')
        hit = (hp is not None and hp < 3) or (inv is not None and inv > 0)
        runs.append({'key': k, 'file': rec(k)['file'], 'settleMs': rec(k).get('settleMs'), 'simT': rec(k)['scene'].get('simT'), 'hp': hp, 'inv': inv, 'phase': 'hit' if hit else 'calm',
                     'enemiesOnScreen': len(rec(k)['rois'].get('enemies', [])), 'bullets': rec(k)['scene'].get('bullets'), 'parts': rec(k)['scene'].get('parts'),
                     'playerOrig': po, 'playerSim': ps})

    def agg(rs):
        out = {}
        for tag in ('playerOrig', 'playerSim'):
            vals = [r[tag]['contrast_hi'] for r in rs]
            out[tag] = ({'values': vals, 'n': len(vals), 'min': min(vals) if vals else None, 'max': max(vals) if vals else None, 'median': float(statistics.median(vals)) if vals else None,
                         'mean': float(statistics.mean(vals)) if vals else None, 'ge_4_5': sum(1 for v in vals if v >= 4.5)} if vals else None)
        for tag in ('playerOrig', 'playerSim'):
            out[tag + '_hiY'] = [r[tag]['hiY'] for r in rs]; out[tag + '_groundY'] = [r[tag]['groundY'] for r in rs]
        out['keys'] = [r['key'] for r in rs]
        return out

    calm_keys = [k for k in ('g3_play_early1', 'g3_play_calmR2', 'g3_play_calmR3') if k in shots] or ['g3_play', 'g3_play_calm2', 'g3_play_calm3']
    calm_designated = [r for r in runs if r['key'] in calm_keys]
    calm_all = [r for r in runs if r['phase'] == 'calm']; hit_all = [r for r in runs if r['phase'] == 'hit']
    rep = {'runs': runs, 'calmDesignated': agg(calm_designated), 'calmAll': agg(calm_all), 'hit': agg(hit_all)}

    # 3) gl0 / q0
    GL0K = sorted([k for k in shots if k.startswith('g3_gl0_') and shots[k].get('kind') == 'play'])
    GL0 = {k: measure_play(rec(k), load(k), sims[k]) for k in GL0K}
    GL0A = measure_alerts(rec('g3_gl0_alerts'), load('g3_gl0_alerts'), sims['g3_gl0_alerts'])
    Q0P = measure_play(rec(Q0_MAIN), load(Q0_MAIN), sims[Q0_MAIN])
    Q0Hit = (measure_play(rec('g3_q0_play'), load('g3_q0_play'), sims['g3_q0_play']) if Q0_MAIN != 'g3_q0_play' else None)
    Q0A = measure_alerts(rec('g3_q0_alerts'), load('g3_q0_alerts'), sims['g3_q0_alerts'])

    # 4) 五主题（主帧 + 备用平静帧）
    def theme_frame(k):
        r = rec(k); orig = load(k); Yo = ll.rel_lum(orig); rois = r['rois']; pb = ll.bd(rois['player']['bbox']); po = ll.subject_ground(Yo, pb)
        ens = []
        for e in rois.get('enemies', []):
            b = e['bbox']
            if b['x0'] < 6 or b['y0'] < 6 or b['x1'] > orig.shape[1] - 6 or b['y1'] > orig.shape[0] - 6: continue
            x = ll.subject_ground(Yo, ll.bd(b)); ens.append((x or {}).get('contrast_hi'))
        ens = [x for x in ens if x is not None]
        st = ll.image_stats(orig); pl = rois['player']; hp = pl.get('hp'); inv = pl.get('inv')
        hit = (hp is not None and hp < 3) or (inv is not None and inv > 0)
        ground = (po or {}).get('groundLstarMean')
        return {'key': k, 'file': r['file'], 'wave': r['scene'].get('wave'), 'themeName': r['scene'].get('themeName'), 'phase': 'hit' if hit else 'calm', 'hp': hp, 'inv': inv,
                'settleMs': r.get('settleMs'), 'simT': r['scene'].get('simT'), 'parts': r['scene'].get('parts'), 'bullets': r['scene'].get('bullets'),
                'meanLstar': st.get('meanLstar'), 'p50Lstar': st.get('p50Lstar'), 'overexposed': st.get('overexposed_frac_ge0.98'), 'srgbP99': st.get('sRGB_p99'),
                'groundLstarOrig': ground, 'groundLstarP35Orig': ground_p35_lstar(Yo, pb), 'groundLstarSim': ((ll.subject_ground(ll.rel_lum(sims[k]), pb) or {}).get('groundLstarMean') if k in sims else None),
                'playerOrig': (po or {}).get('contrast_hi'), 'playerSim': ((ll.subject_ground(ll.rel_lum(sims[k]), pb) or {}).get('contrast_hi') if k in sims else None),
                'enemyMinOrig': min(ens) if ens else None, 'enemyN': len(ens),
                'pass_meanLstar_22_30': bool(22.0 <= (st.get('meanLstar') or 0) <= 30.0),
                'pass_groundLstar_20_32': bool(20.0 <= (ground or 0) <= 32.0)}
    THEMES = {}
    for tk, maink, w, cn in (('forge', 'g3_play', 7, '熔炉'), ('swamp', 'g3_theme_swamp', 12, '泥沼'), ('ruins', 'g3_theme_ruins', 17, '废墟'), ('sandstone', 'g3_theme_sandstone', 25, '砂岩'), ('wilds', 'g3_theme_wilds', 27, '荒野')):
        cands = ([MAIN_PLAY, 'g3_play'] if tk == 'forge' else [f'g3_theme_{tk}_early', maink, f'g3_theme_{tk}_calm', f'g3_theme_{tk}_calm2', f'g3_theme_{tk}_calm3'])
        keys = []; 
        for kk in cands:
            if kk in shots and kk not in keys: keys.append(kk)
        frames = [theme_frame(kk) for kk in keys]
        chosen = next((f for f in frames if f['phase'] == 'calm'), frames[0])
        THEMES[tk] = {'wave': w, 'themeCn': cn, 'main': frames[0], 'backups': frames[1:], 'frames': frames, 'chosenKey': chosen['key'], 'chosenPhase': chosen['phase'],
                      'meanLstar': chosen['meanLstar'], 'groundLstarOrig': chosen['groundLstarOrig'], 'groundLstarP35Orig': chosen['groundLstarP35Orig'],
                      'pass_meanLstar_22_30': chosen['pass_meanLstar_22_30'], 'pass_groundLstar_20_32': chosen['pass_groundLstar_20_32'],
                      'pass': bool(chosen['pass_meanLstar_22_30'] and chosen['pass_groundLstar_20_32'])}

    # 5) Gate 15（与 Gate1/2 完全同口径）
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
        if not vs or any(v is None for v in vs): ok = False
        else: ok = all((lo <= v <= hi) for v in vs) if kind == 'range' else all(v >= lo for v in vs)
        gate.append({'id': gid, 'item': item, 'value': val, 'min': lo, 'max': hi, 'pass': bool(ok)})

    # 6) 对照：焊工 env_readability（Step 4 末轮）+ 我的 Gate2
    wj = lj('reports/v43_p1b_env_readability.json') or {}; wc = wj.get('checks', {})
    wm = {'meanLstar_22_30': 'meanLstar 22–30', 'groundLstar_20_32': 'groundLstar 20–32', 'overexposed_lt_1pct': 'overexposed<1%', 'srgb_p99_lt_0_98': 'sRGB_p99<0.98',
          'player_orig_ge_4_5': 'player orig>=4.5', 'player_sim_ge_4_5': 'player sim>=4.5', 'enemy_orig_ge_3': 'enemy orig>=3.0', 'enemy_sim_ge_3': 'enemy sim>=3.0',
          'hud_wave_orig_ge_7': 'hud waveText orig>=7', 'hud_wave_sim_ge_4_5': 'hud waveText sim>=4.5', 'hud_theme_sim_ge_3': 'hud themeLine sim>=3.0 (readable)',
          'rings_orig_ge_4_5': 'alerts rings orig>=4.5 (min)', 'rings_sim_ge_3': 'alerts rings sim>=3.0 (min)', 'sniper_orig_ge_4_5': 'alerts sniper orig>=4.5', 'sniper_sim_ge_3': 'alerts sniper sim>=3.0'}
    prev = lj('reports/v43_p1b_models_gate_measure.json') or {}
    pmid = {x['id']: x for x in prev.get('gate', [])}
    welder = {'source': 'reports/v43_p1b_env_readability.json', 'generatedAt': wj.get('generatedAt'), 'passCount': sum(1 for v in wc.values() if v.get('pass')), 'total': len(wc), 'items': {}}
    for x in gate:
        wk = wm[x['id']]; c = wc.get(wk) or {}; wv = c.get('detail'); wp = c.get('pass'); g2v = (pmid.get(x['id']) or {}).get('value')
        d_w = None; d_g2 = None
        if isinstance(x['value'], list) and isinstance(wv, list):
            if x['value'] and wv: d_w = round(min(x['value']) - min(wv), 2)
            if x['value'] and isinstance(g2v, list): d_g2 = round(min(x['value']) - min(g2v), 2)
        elif isinstance(x['value'], (int, float)):
            if isinstance(wv, (int, float)): d_w = round(x['value'] - wv, 3)
            if isinstance(g2v, (int, float)): d_g2 = round(x['value'] - g2v, 3)
        welder['items'][x['id']] = {'welderKey': wk, 'welderValue': wv, 'welderPass': wp, 'diff_mine_minus_welder': d_w, 'gate2Value': g2v, 'diff_mine_minus_gate2': d_g2}

    # 7) P0 关闭验证
    seamShot = rec('g3_wave25'); seamOrig = load('g3_wave25')
    seamPix = []
    if probe:
        seamPix = seam_pixel_stats(Image.fromarray(seamOrig), ((probe.get('seam', {}).get('wave25', {}) or {}).get('seam', {}) or {}).get('seamPoints', []))
    seamWave7Pix = []
    if probe:
        seamWave7Pix = seam_pixel_stats(Image.fromarray(load('g3_play')), ((probe.get('seam', {}).get('wave07', {}) or {}).get('seam', {}) or {}).get('seamPoints', []))
    inscr = [s for s in seamPix if s.get('brightN')]
    warmTot = sum(s.get('warmN', 0) for s in inscr); brightTot = sum(s.get('brightN', 0) for s in inscr)
    seamSummary = {'pointsMeasured': len(inscr), 'brightPixels': brightTot, 'warmPixels': warmTot, 'warmFrac': (round(warmTot / brightTot, 3) if brightTot else None),
                   'amberLikePoints': sum(1 for s in inscr if s.get('amberLike')), 'inScreenPoints': sum(1 for s in ((probe or {}).get('seam', {}).get('wave25', {}).get('seam', {}) or {}).get('seamPoints', []) if s.get('screenIn'))}

    # 水面倒影帧
    waterFrames = []
    for k in ('g3_water', 'g3_water_f2', 'g3_water_f3'):
        if k not in shots: continue
        r = rec(k); pb = r['rois']['player']['bbox']
        cx = (pb['x0'] + pb['x1']) / 2; cy = (pb['y0'] + pb['y1']) / 2
        im = Image.open(os.path.join(D, r['file'])).convert('RGB')
        box = (int(cx - 520), int(cy - 430), int(cx + 520), int(cy + 330))
        c = im.crop(box); cname = 'water_reflect_crop_' + k.replace('g3_', '') + '.png'; c.save(os.path.join(D, cname))
        waterFrames.append({'key': k, 'file': r['file'], 'crop': cname, 'cropBox': list(box), 'prepResult': r.get('prepResult'), 'scene': {kk: r['scene'].get(kk) for kk in ('mode', 'wave', 'simT', 'parts', 'bullets')},
                            'playerState': {'hp': r['rois']['player'].get('hp'), 'inv': r['rois']['player'].get('inv')}, 'jsErr': r.get('errorCount'), 'waterCount': (r['rois'].get('glStats') or {}).get('waterCount'),
                            'enemies': [{'type': e['type'], 'x': e.get('x'), 'y': e.get('y'), 'bbox': e['bbox']} for e in r['rois'].get('enemies', [])]})

    # 玩家 100% 裁切（300x300，与 step4_player_crop 同级）+ 细节量（与 Gate2 同 ROI 对照）
    playOrig = Image.fromarray(load('g3_play')); playSim = Image.fromarray(sims['g3_play'])
    pb = rec('g3_play')['rois']['player']['bbox']; pcx = (pb['x0'] + pb['x1']) / 2; pcy = (pb['y0'] + pb['y1']) / 2
    box = (int(pcx - 150), int(pcy - 150), int(pcx + 150), int(pcy + 150))
    playOrig.crop(box).save(os.path.join(D, 'player_crop_300.png')); playSim.crop(box).save(os.path.join(D, 'player_crop_300_lowlight.png'))
    detail = {'crop': 'player_crop_300.png', 'cropLowlight': 'player_crop_300_lowlight.png', 'box': list(box), 'bbox': pb,
              'sobelEnergyG3Orig': sobel_energy(playOrig, (pb['x0'], pb['y0'], pb['x1'], pb['y1'])), 'sobelEnergyG3Sim': sobel_energy(playSim, (pb['x0'], pb['y0'], pb['x1'], pb['y1']))}
    g2play = os.path.join(ROOT, 'shots', 'v43_p1b', 'gate2', 'gate2_rustforge_wave07_ff240_q2_yaw0_seed43_play.png')
    if os.path.exists(g2play):
        g2im = Image.open(g2play).convert('RGB'); g2man = lj('shots/v43_p1b/gate2/manifest.json')
        try:
            g2pb = [s for s in g2man['shots'] if s['key'] == 'g2_play'][0]['rois']['player']['bbox']
            detail['sobelEnergyGate2Orig'] = sobel_energy(g2im, (g2pb['x0'], g2pb['y0'], g2pb['x1'], g2pb['y1'])); detail['gate2Bbox'] = g2pb
            detail['deltaG3minusG2'] = round(detail['sobelEnergyG3Orig'] - detail['sobelEnergyGate2Orig'], 5)
        except Exception as e:
            detail['gate2Err'] = str(e)

    # 8) 性能
    def perf_sum(p):
        r = lj(p)
        if not r: return None
        gc = (r.get('gpu') or {}).get('gameContext') or {}
        m = r['metrics']
        return {'label': r.get('label'), 'avgFps': m.get('avgFps'), 'avgFrameMs': m.get('avgFrameMs'), 'onePctLowFps': m.get('onePctLowFps'), 'onePctLowMs': m.get('onePctLowFrameMs'),
                'p99Ms': m.get('p99Ms'), 'maxMs': m.get('maxMs'), 'over16_7': m.get('over16_7ms'), 'over33_4': m.get('over33_4ms'), 'frames': m.get('frames'),
                'workMs': m.get('workMs'), 'callsMean': (m.get('draw') or {}).get('callsMean'), 'trianglesMean': (m.get('draw') or {}).get('trianglesMean'),
                'memory': gc.get('memory'), 'programs': gc.get('programs'), 'scene': r.get('scene'), 'gpu': (r.get('gpu') or {}).get('renderer'), 'hardware': (r.get('gpu') or {}).get('hardware')}
    perf = {'wave07': perf_sum('reports/v43_p1b_gate3_perf_wave07.json'), 'wave25': perf_sum('reports/v43_p1b_gate3_perf_wave25.json'), 'welder_wave07': perf_sum('tmp/perf_env_w07.json')}

    passed = sum(1 for x in gate if x['pass'])
    doc = {'schema': 'tincan-p1b3-env-gate-measure-v1', 'generatedAt': datetime.datetime.now().astimezone().isoformat(timespec='seconds'), 'codeHead': args.code_head, 'dir': os.path.relpath(D, ROOT).replace('\\', '/'),
           'manifest': {'page': man.get('page43'), 'generatedAt': man.get('generatedAt'), 'shots': len(man.get('shots', [])), 'failures': man.get('failures')},
           'gate': gate, 'passCount': passed, 'total': len(gate), 'pass': passed == len(gate),
           'measurements': {'play': P, 'playMainKey': MAIN_PLAY, 'alertsMainKey': ALERTS_K, 'q0MainKey': Q0_MAIN, 'cards': C, 'alerts': AL, 'repeat': rep, 'gl0': GL0, 'gl0Alerts': GL0A, 'q0': {'play': Q0P, 'playHit250': Q0Hit, 'alerts': Q0A}, 'themes': THEMES},
           'p0': {'seam': {'shot': seamShot['file'], 'url': seamShot['url'], 'glStats': seamShot['rois'].get('glStats'), 'probe': (probe or {}).get('seam'), 'pixelsWave25': seamPix, 'pixelsWave25Summary': seamSummary, 'pixelsWave07': seamWave7Pix},
                  'playerCrop': detail, 'water': {'frames': waterFrames}, 'determinism': (probe or {}).get('determinism')},
           'perf': perf, 'welderCompare': welder,
           'shotsAll': [{'key': s['key'], 'file': s['file'], 'png': s['png'], 'jsErr': s.get('errorCount'), 'browserLog': len(s.get('browserLogErrors') or []), 'url': s['url'], 'settleMs': s.get('settleMs'), 'prepResult': s.get('prepResult'),
                         'scene': {k: s['scene'].get(k) for k in ('mode', 'wave', 'themeName', 'perfOpt', 'renderGL', 'simT', 'enemies', 'bullets', 'parts')},
                         'player': {'hp': s['rois']['player'].get('hp'), 'inv': s['rois']['player'].get('inv')},
                         'gpu': (s.get('gpu') or {}).get('renderer'), 'viewport': s.get('viewport')} for s in man['shots']]}
    json.dump(doc, open(args.out, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)

    print('\n=== GATE3 15 ==='); [print(('PASS' if x['pass'] else 'FAIL'), x['id'], x['value']) for x in gate]
    print('TOTAL', passed, '/', len(gate))
    print('calmDesignated sim', rep['calmDesignated']['playerSim']); print('calmDesignated orig', rep['calmDesignated']['playerOrig'])
    print('calmAll sim', rep['calmAll']['playerSim']); print('hit sim', rep['hit']['playerSim']); print('hit orig', rep['hit']['playerOrig'])
    print('calm hiY', rep['calmDesignated']['playerSim_hiY'], 'groundY', rep['calmDesignated']['playerSim_groundY'])
    print('hit hiY', rep['hit']['playerSim_hiY'], 'groundY', rep['hit']['playerSim_groundY'])
    for k, g in GL0.items(): print('gl0', k, 'hp', g['playerState']['hp'], 'inv', g['playerState']['inv'], 'player', g['player']['orig']['contrast_hi'], '/', g['player']['sim']['contrast_hi'], 'hud', g['hud']['waveText']['orig']['contrast'], '/', g['hud']['waveText']['sim']['contrast'], 'L*', g['imageStats']['meanLstar'])
    print('gl0 alerts rings', [(r['orig'] and r['orig']['contrast'], r['sim'] and r['sim']['contrast']) for r in GL0A['rings']], 'sniper', [(s['orig'] and s['orig']['contrast'], s['sim'] and s['sim']['contrast']) for s in GL0A['snipers']])
    print('q0 play: L*', Q0P['imageStats']['meanLstar'], 'ground', Q0P['groundLstar'], 'player', Q0P['player']['orig']['contrast_hi'], Q0P['player']['sim']['contrast_hi'], 'enemy', Q0P['enemySummary']['orig']['min'], Q0P['enemySummary']['sim']['min'], 'hud', Q0P['hud']['waveText']['orig']['contrast'], Q0P['hud']['waveText']['sim']['contrast'], 'theme', Q0P['hud']['themeLine']['orig']['contrast'], Q0P['hud']['themeLine']['sim']['contrast'])
    print('q0 alerts rings', [(r['orig'] and r['orig']['contrast'], r['sim'] and r['sim']['contrast']) for r in Q0A['rings']], 'sniper', [(s['orig'] and s['orig']['contrast'], s['sim'] and s['sim']['contrast']) for s in Q0A['snipers']])
    for tk, t in THEMES.items():
        print('theme', tk, 'chosen', t['chosenKey'], t['chosenPhase'], 'L*', t['meanLstar'], 'ground', t['groundLstarOrig'], 'P35', t['groundLstarP35Orig'], 'pass', t['pass'])
        for f in t['frames']: print('   frame', f['key'], f['phase'], 'hp', f['hp'], 'inv', f['inv'], 'L*', f['meanLstar'], 'ground', f['groundLstarOrig'], 'parts', f['parts'])
    print('seam px summary', seamSummary)
    print('detail', {k: detail.get(k) for k in ('sobelEnergyG3Orig', 'sobelEnergyG3Sim', 'sobelEnergyGate2Orig', 'deltaG3minusG2')})
    print('water frames', [(w['key'], (w['prepResult'] or {}).get('ok'), w['jsErr']) for w in waterFrames])
    print('perf', {k: ({kk: v[kk] for kk in ('avgFps', 'avgFrameMs', 'onePctLowFps', 'p99Ms', 'maxMs', 'callsMean', 'trianglesMean', 'memory', 'workMs') if kk in v} if isinstance(v, dict) else v) for k, v in perf.items()})
    print('cards title', C['titleSummary_orig']['median'], C['titleSummary_sim']['median'], 'desc', C['descSummary_orig']['median'], C['descSummary_sim']['median'])
    print('wrote', args.out)


if __name__ == '__main__':
    main()
