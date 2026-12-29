#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
p1b-gate4-v43.py — P1b-4 Gate（管线 H + FX）独立复测测量
复用 tools/art-lowlight-v43.py（§2.9 模拟 + 同口径测量）。
输入：shots/v43_p1b/gate4/manifest.json、reports/v43_p1b_gate4_probe.json、reports/v43_p1b_gate4_perf_*.json
输出：shots/v43_p1b/gate4/lowlight_*.png + 裁切图 + reports/v43_p1b_fx_gate_measure.json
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
def f2(v): return round(float(v), 2)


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


def phase_of(rec):
    pl = rec['rois']['player']; hp = pl.get('hp'); inv = pl.get('inv')
    return ('hit' if ((hp is not None and hp < 3) or (inv is not None and inv > 0)) else 'calm')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dir', default=os.path.join(ROOT, 'shots', 'v43_p1b', 'gate4'))
    ap.add_argument('--out', default=os.path.join(ROOT, 'reports', 'v43_p1b_fx_gate_measure.json'))
    ap.add_argument('--code-head', default='3efbd6b')
    args = ap.parse_args(); D = os.path.abspath(args.dir)
    man = json.load(open(os.path.join(D, 'manifest.json'), 'r', encoding='utf-8'))
    shots = {s['key']: s for s in man['shots']}
    def rec(k): return shots[k]
    def load(k):
        if k not in shots: raise KeyError(k)
        return ll.load_rgb(os.path.join(D, rec(k)['file']))
    def lj(p):
        try: return json.load(open(os.path.join(ROOT, p), 'r', encoding='utf-8'))
        except Exception: return None
    probe = lj('reports/v43_p1b_gate4_probe.json')

    # 0) 低亮度模拟（全部帧）
    sims = {}
    for k in shots:
        orig = load(k); sim = ll.simulate(orig); sims[k] = sim
        Image.fromarray(sim).save(os.path.join(D, 'lowlight_' + k[3:] + '.png'), optimize=False)
    print('simulated', len(sims))

    # 1) 平静 / 受击
    play_keys = [k for k in shots if k.startswith('g4_play_calm') or k.startswith('g4_play_hit')]
    calm_keys = [k for k in play_keys if phase_of(rec(k)) == 'calm']
    MAIN = calm_keys[0] if calm_keys else play_keys[0]
    P = measure_play(rec(MAIN), load(MAIN), sims[MAIN])
    C = measure_cards(rec('g4_cards'), load('g4_cards'), sims['g4_cards'])
    AL = measure_alerts(rec('g4_alerts'), load('g4_alerts'), sims['g4_alerts'])

    runs = []
    for k in play_keys:
        r = rec(k); orig = load(k); sim = sims[k]; Yo, Ys = ll.rel_lum(orig), ll.rel_lum(sim)
        pb = ll.bd(r['rois']['player']['bbox']); po = ll.subject_ground(Yo, pb); ps = ll.subject_ground(Ys, pb)
        pl = r['rois']['player']
        runs.append({'key': k, 'file': r['file'], 'settleMs': r.get('settleMs'), 'simT': r['scene'].get('simT'), 'hp': pl.get('hp'), 'inv': pl.get('inv'), 'phase': phase_of(r),
                     'enemiesOnScreen': len(r['rois'].get('enemies', [])), 'parts': r['scene'].get('parts'), 'bullets': r['scene'].get('bullets'),
                     'playerOrig': po, 'playerSim': ps, 'enemySummary': measure_play(r, orig, sim)['enemySummary']})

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

    calm_runs = [r for r in runs if r['phase'] == 'calm']; hit_runs = [r for r in runs if r['phase'] == 'hit']
    normal_hit = [r for r in hit_runs if r['playerSim']['groundY'] <= 0.12]
    glow_hit = [r for r in hit_runs if r['playerSim']['groundY'] > 0.12]
    rep = {'runs': runs, 'calm': agg(calm_runs), 'hit': agg(hit_runs), 'normalHit': agg(normal_hit), 'glowHit': agg(glow_hit)}

    # 2) H / L / q1 / q0
    HL = {'H': P}
    for k, tag in (('g4_play_hit1', 'H_hit1'), ('g4_L_play', 'L'), ('g4_L_play_hit', 'L_hit'), ('g4_q1_play', 'q1'), ('g4_q0_play', 'q0')):
        if k in shots: HL[tag] = measure_play(rec(k), load(k), sims[k])
    hl_compare = None
    if 'g4_play_hit1' in shots and 'g4_L_play_hit' in shots:
        ia = Image.open(os.path.join(D, rec('g4_play_hit1')['file'])).convert('RGB').resize((1280, 800), Image.LANCZOS)
        ib = Image.open(os.path.join(D, rec('g4_L_play_hit')['file'])).convert('RGB').resize((1280, 800), Image.LANCZOS)
        sh = Image.new('RGB', (2560, 800)); sh.paste(ia, (0, 0)); sh.paste(ib, (1280, 0)); sh.save(os.path.join(D, 'H_vs_L_sameframe_w07.png'))
        hl_compare = {'file': 'H_vs_L_sameframe_w07.png', 'left': 'g4_play_hit1 (H, t=4.80)', 'right': 'g4_L_play_hit (?hdr=0 L, t=4.80)'}
    q0A = measure_alerts(rec('g4_q0_alerts'), load('g4_q0_alerts'), sims['g4_q0_alerts'])

    # 3) gl=0
    GL0 = {k: measure_play(rec(k), load(k), sims[k]) for k in ('g4_gl0_hit1', 'g4_gl0_hit2', 'g4_gl0_hit3') if k in shots}
    if 'g4_gl0_calm' in shots: GL0 = {'g4_gl0_calm': measure_play(rec('g4_gl0_calm'), load('g4_gl0_calm'), sims['g4_gl0_calm']), **GL0}
    GL0A = measure_alerts(rec('g4_gl0_alerts'), load('g4_gl0_alerts'), sims['g4_gl0_alerts'])

    # 4) FX1 炮口焰：与同 prep 对照帧 f0 差分（播放区 / 全帧）
    def fx_frames(prefix):
        return {k: {'glStats': rec(k)['rois'].get('glStats'), 'scene': rec(k)['scene'], 'prepResult': rec(k).get('prepResult'), 'player': {kk: rec(k)['rois']['player'].get(kk) for kk in ('hp', 'inv')}} for k in shots if k.startswith(prefix)}

    def diff_stats(ka, kb, box=None):
        a = load(ka); b = load(kb); d = np.abs(a.astype(np.float32) - b.astype(np.float32)).mean(axis=2)
        if box:
            x0, y0, x1, y1 = [int(v) for v in box]; d = d[max(0, y0):min(d.shape[0], y1), max(0, x0):min(d.shape[1], x1)]
        return {'mean': round(float(d.mean()), 3), 'max': round(float(d.max()), 1), 'pixels_gt8': int((d > 8).sum()), 'pixels_gt20': int((d > 20).sum()), 'pixels': int(d.size)}

    MUZ = {'control': 'g4_muzzle_f0', 'frames': {}}
    if 'g4_muzzle_f0' in shots:
        pb = rec(MAIN)['rois']['player']['bbox']; pcx = (pb['x0'] + pb['x1']) / 2; pcy = (pb['y0'] + pb['y1']) / 2
        flash_box = (pcx - 110, pcy - 170, pcx + 110, pcy - 20)   # 炮口焰应在此（玩家上方 ~60–90px）
        MUZ['flashBox'] = [round(v) for v in flash_box]
        for i in (1, 2, 3):
            k = f'g4_muzzle_f{i}'
            if k not in shots: continue
            g = (rec(k)['rois'].get('glStats') or {}).get('fx') or {}
            MUZ['frames'][k] = {'glFx': g, 'diffFlashBoxVsControl': diff_stats(k, 'g4_muzzle_f0', flash_box), 'diffWholeVsControl': diff_stats(k, 'g4_muzzle_f0'), 'prepResult': rec(k).get('prepResult')}
        # 对照帧自身 glFx
        MUZ['controlGlFx'] = ((rec('g4_muzzle_f0')['rois'].get('glStats') or {}).get('fx') or {})
        # 同页开关差分（probe 保存的两张 PNG）
        tw = os.path.join(D, 'probe_muzzle_toggle_with.png'); tWo = os.path.join(D, 'probe_muzzle_toggle_without.png')
        if os.path.exists(tw) and os.path.exists(tWo):
            a = np.asarray(Image.open(tw).convert('RGB')).astype(np.float32); b = np.asarray(Image.open(tWo).convert('RGB')).astype(np.float32)
            d = np.abs(a - b).mean(axis=2)
            MUZ['toggleDiff'] = {'mean': round(float(d.mean()), 4), 'max': round(float(d.max()), 1), 'pixels_gt6': int((d > 6).sum()), 'pixels_gt20': int((d > 20).sum())}
        # 裁切：对照 vs f2（3x）与 f1..f3 各自 3x
        for k in ('g4_muzzle_f0', 'g4_muzzle_f1', 'g4_muzzle_f2', 'g4_muzzle_f3'):
            if k in shots:
                im = Image.open(os.path.join(D, rec(k)['file'])).convert('RGB')
                bx = (int(pcx - 150), int(pcy - 170), int(pcx + 150), int(pcy + 130))
                im.crop(bx).resize((900, 900), Image.LANCZOS).save(os.path.join(D, 'muzzle_crop_' + k.split('_')[-1] + '.png'))
    MUZ['flameAtlas'] = (probe or {}).get('flameAtlas')
    MUZ['verdict'] = None

    # 5) FX3 爆炸分层（6 帧）+ 爆炸叠脚（3 帧）
    boom = {'frames': {}, 'sheet': None}
    crops = []
    for i in range(1, 7):
        k = f'g4_boom_f{i}'
        if k not in shots: continue
        r = rec(k); g = (r['rois'].get('glStats') or {}).get('fx') or {}; pr = r.get('prepResult') or {}
        pb = r['rois']['player']['bbox']; pcx = (pb['x0'] + pb['x1']) / 2; pcy = (pb['y0'] + pb['y1']) / 2
        ui = r['rois']['ui']; cxs = pcx + (pr.get('bx', 630) - (pr.get('bx', 630) - 110)) * ui['ZS']; cys = pcy + (pr.get('by', 702) - (pr.get('by', 702) + 150)) * ui['ZS'] * ui['COS_T']
        im = Image.open(os.path.join(D, r['file'])).convert('RGB')
        bx = (int(cxs - 320), int(cys - 280), int(cxs + 320), int(cys + 280)); bx = (max(0, bx[0]), max(0, bx[1]), min(im.width, bx[2]), min(im.height, bx[3]))
        cp = im.crop(bx); cn = f'boom_crop_f{i}.png'; cp.save(os.path.join(D, cn)); crops.append((cn, bx))
        boom['frames'][k] = {'file': r['file'], 'crop': cn, 'cropBox': list(bx), 'settleMs': r.get('settleMs'), 'simT': r['scene'].get('simT'), 'fx': g, 'prepResult': pr, 'phase': phase_of(r)}
    if crops:
        tw = 400; th = int(tw * 560 / 640)
        sheet = Image.new('RGB', (tw * 3, th * 2), (8, 10, 14))
        for i, (cn, bx) in enumerate(crops[:6]):
            c = Image.open(os.path.join(D, cn)).resize((tw, th), Image.LANCZOS)
            sheet.paste(c, ((i % 3) * tw, (i // 3) * th))
        sheet.save(os.path.join(D, 'boom_sheet.png')); boom['sheet'] = 'boom_sheet.png'
    boom['onPlayer'] = {}
    for i in (1, 2, 3):
        k = f'g4_boom_onplayer{i}'
        if k not in shots: continue
        r = rec(k); g = (r['rois'].get('glStats') or {}).get('fx') or {}
        m = measure_play(r, load(k), sims[k])
        pb = r['rois']['player']['bbox']; pcx = (pb['x0'] + pb['x1']) / 2; pcy = (pb['y0'] + pb['y1']) / 2
        im = Image.open(os.path.join(D, r['file'])).convert('RGB'); cp = im.crop((int(pcx - 260), int(pcy - 250), int(pcx + 260), int(pcy + 230))); cn = f'boom_onplayer_crop_{i}.png'; cp.save(os.path.join(D, cn))
        boom['onPlayer'][k] = {'file': r['file'], 'crop': cn, 'phase': phase_of(r), 'playerState': m['playerState'], 'fx': g, 'settleMs': r.get('settleMs'), 'simT': r['scene'].get('simT'),
                               'imageStats': m['imageStats'], 'playerOrig': m['player']['orig'], 'playerSim': m['player']['sim'], 'groundLstar': m['groundLstar']}
    BOOM = boom

    # 6) Gate 15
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

    # 7) themes（forge = MAIN；其余四主题）
    def tframe(k):
        r = rec(k); orig = load(k); Yo = ll.rel_lum(orig); rois = r['rois']; pb = ll.bd(rois['player']['bbox']); po = ll.subject_ground(Yo, pb)
        st = ll.image_stats(orig); ground = (po or {}).get('groundLstarMean')
        return {'key': k, 'file': r['file'], 'wave': r['scene'].get('wave'), 'themeName': r['scene'].get('themeName'), 'phase': phase_of(r), 'hp': rois['player'].get('hp'), 'inv': rois['player'].get('inv'),
                'meanLstar': st['meanLstar'], 'groundLstar': ground, 'groundP35': ground_p35_lstar(Yo, pb), 'playerOrig': (po or {}).get('contrast_hi'), 'playerSim': ((ll.subject_ground(ll.rel_lum(sims[k]), pb) or {}).get('contrast_hi')),
                'pass_mean': 22.0 <= st['meanLstar'] <= 30.0, 'pass_ground': 20.0 <= (ground or 0) <= 32.0, 'pass': bool(22.0 <= st['meanLstar'] <= 30.0 and 20.0 <= (ground or 0) <= 32.0)}
    THEMES = {}
    TCANDS = (('forge', [MAIN], 7, '熔炉'), ('swamp', ['g4_theme_swamp', 'g4_theme_swamp_calm_b'], 12, '泥沼'), ('ruins', ['g4_theme_ruins'], 17, '废墟'),
              ('sandstone', ['g4_theme_sandstone', 'g4_theme_sandstone_early2'], 25, '砂岩'), ('wilds', ['g4_theme_wilds', 'g4_theme_wilds_calm', 'g4_theme_wilds_calm_b'], 27, '荒野'))
    for tk, cands, w, cn in TCANDS:
        frames = [tframe(k) for k in cands if k in shots]
        if not frames: continue
        chosen = next((f for f in frames if f['phase'] == 'calm'), frames[0])
        t = dict(chosen); t['themeCn'] = cn; t['wave'] = w; t['mainKey'] = frames[0]['key']; t['mainPhase'] = frames[0]['phase']; t['mainMean'] = frames[0]['meanLstar']; t['mainGround'] = frames[0]['groundLstar']
        t['frames'] = [{'key': f['key'], 'phase': f['phase'], 'meanLstar': f['meanLstar'], 'groundLstar': f['groundLstar'], 'pass': f['pass']} for f in frames]
        THEMES[tk] = t
    prev = lj('reports/v43_p1b_env_gate_measure.json') or {}
    prev_theme = {}
    for tk, v in (prev.get('measurements', {}).get('themes', {}) or {}).items():
        prev_theme[tk] = {'key': v.get('chosenKey'), 'meanLstar': v.get('meanLstar'), 'groundLstar': v.get('groundLstarOrig')}
    for tk in THEMES:
        if tk in prev_theme:
            THEMES[tk]['gate3'] = prev_theme[tk]; THEMES[tk]['deltaMean'] = round(THEMES[tk]['meanLstar'] - prev_theme[tk]['meanLstar'], 2); THEMES[tk]['deltaGround'] = round((THEMES[tk]['groundLstar'] or 0) - (prev_theme[tk]['groundLstar'] or 0), 2)
    themesPass = all(t['pass'] for t in THEMES.values()) and len(THEMES) == 5

    # 8) 焊工对照 + Gate3 对照
    wj = lj('reports/v43_p1b_fx_readability.json') or {}; wc = wj.get('checks', {})
    wm = {'meanLstar_22_30': 'meanLstar 22–30', 'groundLstar_20_32': 'groundLstar 20–32', 'overexposed_lt_1pct': 'overexposed<1%', 'srgb_p99_lt_0_98': 'sRGB_p99<0.98',
          'player_orig_ge_4_5': 'player orig>=4.5', 'player_sim_ge_4_5': 'player sim>=4.5', 'enemy_orig_ge_3': 'enemy orig>=3.0', 'enemy_sim_ge_3': 'enemy sim>=3.0',
          'hud_wave_orig_ge_7': 'hud waveText orig>=7', 'hud_wave_sim_ge_4_5': 'hud waveText sim>=4.5', 'hud_theme_sim_ge_3': 'hud themeLine sim>=3.0 (readable)',
          'rings_orig_ge_4_5': 'alerts rings orig>=4.5 (min)', 'rings_sim_ge_3': 'alerts rings sim>=3.0 (min)', 'sniper_orig_ge_4_5': 'alerts sniper orig>=4.5', 'sniper_sim_ge_3': 'alerts sniper sim>=3.0'}
    pmid = {x['id']: x for x in (prev.get('gate', []) or [])}
    welder = {'source': 'reports/v43_p1b_fx_readability.json', 'generatedAt': wj.get('generatedAt'), 'passCount': sum(1 for v in wc.values() if v.get('pass')), 'total': len(wc), 'items': {}}
    for x in gate:
        c = wc.get(wm[x['id']]) or {}; wv = c.get('detail'); wp = c.get('pass'); g3v = (pmid.get(x['id']) or {}).get('value')
        d_w = None; d_g3 = None
        if isinstance(x['value'], list) and isinstance(wv, list):
            if x['value'] and wv: d_w = round(min(x['value']) - min(wv), 2)
            if x['value'] and isinstance(g3v, list): d_g3 = round(min(x['value']) - min(g3v), 2)
        elif isinstance(x['value'], (int, float)):
            if isinstance(wv, (int, float)): d_w = round(x['value'] - wv, 3)
            if isinstance(g3v, (int, float)): d_g3 = round(x['value'] - g3v, 3)
        welder['items'][x['id']] = {'welderKey': wm[x['id']], 'welderValue': wv, 'welderPass': wp, 'diff_mine_minus_welder': d_w, 'gate3Value': g3v, 'diff_mine_minus_gate3': d_g3}

    # 9) 性能
    def ps(p):
        r = lj(p)
        if not r: return None
        gc = (r.get('gpu') or {}).get('gameContext') or {}; m = r['metrics']
        return {'file': p, 'avgFps': m.get('avgFps'), 'avgFrameMs': m.get('avgFrameMs'), 'onePctLowFps': m.get('onePctLowFps'), 'onePctLowMs': m.get('onePctLowFrameMs'), 'p99Ms': m.get('p99Ms'), 'maxMs': m.get('maxMs'),
                'over16_7': m.get('over16_7ms'), 'over33_4': m.get('over33_4ms'), 'frames': m.get('frames'), 'workMean': (m.get('workMs') or {}).get('mean'), 'workP99': (m.get('workMs') or {}).get('p99'),
                'callsMean': (m.get('draw') or {}).get('callsMean'), 'trianglesMean': (m.get('draw') or {}).get('trianglesMean'), 'memory': gc.get('memory'), 'programs': gc.get('programs'),
                'scene': r.get('scene'), 'gpu': (r.get('gpu') or {}).get('renderer'), 'hardware': (r.get('gpu') or {}).get('hardware')}
    perf = {'wave07': ps('reports/v43_p1b_gate4_perf_wave07.json'), 'wave25': ps('reports/v43_p1b_gate4_perf_wave25.json'), 'q1_wave07': ps('reports/v43_p1b_gate4_perf_q1_wave07.json'), 'wave25_ff720': ps('reports/v43_p1b_gate4_perf_wave25_ff720.json'), 'frameinfo': (probe or {}).get('frameinfo')}
    welder_perf = {'wave07': {'avgFps': 240.01, 'onePctLowFps': 230.77, 'p99Ms': 4.3, 'maxMs': 4.4, 'workMean': 1.161, 'workP99': 1.9, 'callsTool': 170, 'callsProbe': 130, 'trisTool': 25230, 'trisProbe': 20366, 'memory': {'geometries': 44, 'textures': 30}, 'ff': 240},
                   'wave25': {'avgFps': 240.01, 'onePctLowFps': 227.62, 'p99Ms': 4.3, 'maxMs': 4.9, 'workMean': 1.031, 'workP99': 1.6, 'callsTool': 182, 'callsProbe': 160, 'trisTool': 27684, 'trisProbe': 26548, 'memory': {'geometries': 51, 'textures': 27}, 'ff': 420}}

    # 10) cards / q0 / gl0 summaries
    q0 = HL.get('q0'); q0c = (lj('reports/v43_p1b_fx_q0.json') or {}).get('play')
    passed = sum(1 for x in gate if x['pass'])
    doc = {'schema': 'tincan-p1b4-fx-gate-measure-v1', 'generatedAt': datetime.datetime.now().astimezone().isoformat(timespec='seconds'), 'codeHead': args.code_head,
           'manifest': {'page': man.get('page43'), 'generatedAt': man.get('generatedAt'), 'shots': len(man.get('shots', [])), 'failures': man.get('failures')},
           'gate': gate, 'passCount': passed, 'total': len(gate), 'pass': passed == len(gate),
           'measurements': {'mainPlayKey': MAIN, 'calmKeys': calm_keys, 'play': P, 'cards': C, 'alerts': AL, 'repeat': rep, 'hlCompare': hl_compare, 'hl': {k: {kk: v[kk] for kk in ('file', 'imageStats', 'simImageStats', 'playerState', 'player', 'enemySummary', 'groundLstar', 'hud', 'glStats', 'playerBbox')} for k, v in HL.items()},
                             'gl0': GL0, 'gl0Alerts': {'rings': [(r['orig'] and r['orig']['contrast'], r['sim'] and r['sim']['contrast']) for r in GL0A['rings']], 'snipers': [(s['orig'] and s['orig']['contrast'], s['sim'] and s['sim']['contrast']) for s in GL0A['snipers']], 'imageStats': GL0A['imageStats']},
                             'q0Alerts': {'rings': [(r['orig'] and r['orig']['contrast'], r['sim'] and r['sim']['contrast']) for r in q0A['rings']], 'snipers': [(s['orig'] and s['orig']['contrast'], s['sim'] and s['sim']['contrast']) for s in q0A['snipers']]},
                             'themes': THEMES, 'themesPass': themesPass},
           'fx': {'muzzle': MUZ, 'boom': BOOM, 'gpuParticles': {}}, 'perf': perf, 'welderPerf': welder_perf,
           'welderQ0': q0c, 'welderCompare': welder,
           'shotsAll': [{'key': s['key'], 'file': s['file'], 'png': s['png'], 'jsErr': s.get('errorCount'), 'browserLog': len(s.get('browserLogErrors') or []), 'url': s['url'], 'settleMs': s.get('settleMs'),
                         'scene': {k: s['scene'].get(k) for k in ('mode', 'wave', 'themeName', 'perfOpt', 'renderGL', 'simT', 'enemies', 'bullets', 'parts')}, 'player': {'hp': s['rois']['player'].get('hp'), 'inv': s['rois']['player'].get('inv')},
                         'gpu': (s.get('gpu') or {}).get('renderer'), 'viewport': s.get('viewport'), 'glStats': s['rois'].get('glStats'), 'prepResult': s.get('prepResult')} for s in man['shots']]}
    json.dump(doc, open(args.out, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)

    print('\n=== GATE4 15 ==='); [print(('PASS' if x['pass'] else 'FAIL'), x['id'], x['value']) for x in gate]
    print('TOTAL', passed, '/', len(gate), 'MAIN', MAIN, 'calmKeys', calm_keys)
    print('calm sim', rep['calm']['playerSim']); print('hit sim', rep['hit']['playerSim'])
    print('normalHit', rep['normalHit']['playerSim'] and rep['normalHit']['playerSim']['values'], 'glowHit', rep['glowHit']['playerSim'] and rep['glowHit']['playerSim']['values'])
    print('calm hiY', rep['calm']['playerSim_hiY'], 'groundY', rep['calm']['playerSim_groundY'])
    for tag in ('H_hit1', 'L', 'L_hit', 'q1', 'q0'):
        if tag in HL:
            g = HL[tag]; print(tag, 'L*', g['imageStats']['meanLstar'], 'ground', g['groundLstar']['orig'], 'player', g['player']['orig']['contrast_hi'], g['player']['sim']['contrast_hi'], 'enemy', g['enemySummary']['orig']['min'], g['enemySummary']['sim']['min'], 'hud', g['hud']['waveText']['orig']['contrast'], g['hud']['waveText']['sim']['contrast'], 'p99', g['imageStats']['sRGB_p99'], 'over', g['imageStats']['overexposed_frac_ge0.98'], 'gl', (g.get('glStats') or {}).get('hdr'))
    for k, g in GL0.items(): print('gl0', k, 'hp', g['playerState']['hp'], 'inv', g['playerState']['inv'], 'player', g['player']['orig']['contrast_hi'], '/', g['player']['sim']['contrast_hi'], 'L*', g['imageStats']['meanLstar'])
    print('gl0 alerts', doc['measurements']['gl0Alerts']['rings'], doc['measurements']['gl0Alerts']['snipers'])
    print('q0 alerts', doc['measurements']['q0Alerts']['rings'], doc['measurements']['q0Alerts']['snipers'])
    print('MUZ', json.dumps({'controlGlFx': MUZ.get('controlGlFx'), 'frames': {k: {'age': (v['glFx'] or {}).get('muzzleAge'), 'vis': (v['glFx'] or {}).get('muzzleVis'), 'op': (v['glFx'] or {}).get('muzzleOpacity'), 'diffFlash': v['diffFlashBoxVsControl'], 'diffWhole': v['diffWholeVsControl']} for k, v in MUZ['frames'].items()}, 'toggleDiff': MUZ.get('toggleDiff')}, ensure_ascii=False))
    print('flameAtlas', json.dumps((MUZ.get('flameAtlas') or {}).get('frames')))
    for k, v in BOOM['frames'].items(): print('boom', k, 'settle', v['settleMs'], 'simT', v['simT'], 'fireAge', (v['fx'] or {}).get('fireAge'), 'ringAge', (v['fx'] or {}).get('ringAge'), 'parts', (v['fx'] or {}).get('parts'), 'add', (v['fx'] or {}).get('partsAdd'), 'alpha', (v['fx'] or {}).get('partsAlpha'), 'firesVis', (v['fx'] or {}).get('firesVis'), 'ringsVis', (v['fx'] or {}).get('ringsVis'), 'phase', v['phase'])
    for k, v in BOOM['onPlayer'].items(): print('boomOnPlayer', k, v['phase'], 'hp', v['playerState']['hp'], 'inv', v['playerState']['inv'], 'orig', v['playerOrig']['contrast_hi'], 'sim', v['playerSim']['contrast_hi'], 'hiY', v['playerSim']['hiY'], 'gY', v['playerSim']['groundY'], 'parts', (v['fx'] or {}).get('parts'), 'fireAge', (v['fx'] or {}).get('fireAge'), 'L*', v['imageStats']['meanLstar'])
    for k, t in THEMES.items(): print('theme', k, t['key'], 'phase', t['phase'], 'L*', t['meanLstar'], 'ground', t['groundLstar'], 'P35', t['groundP35'], 'pass', t['pass'], 'delta', t.get('deltaMean'), t.get('deltaGround'))
    print('cards title', C['titleSummary_orig']['median'], C['titleSummary_sim']['median'], 'desc', C['descSummary_orig']['median'], C['descSummary_sim']['median'])
    for k, v in perf.items():
        if v and 'avgFps' in v: print('perf', k, 'avg', v['avgFps'], '1%low', v['onePctLowFps'], 'p99', v['p99Ms'], 'max', v['maxMs'], 'work', v['workMean'], 'calls', v['callsMean'], 'tris', v['trianglesMean'], 'mem', v['memory'])
        elif v: print('frameinfo', k, 'calls', v.get('callsMean'), 'tris', v.get('trisMean'), 'frames', v.get('frames'))
    print('wrote', args.out)


if __name__ == '__main__':
    main()
