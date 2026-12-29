#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
p1b-gate-v43.py — P1b-1 Gate 可读性独立复测（哨兵官方口径）
复用 tools/art-lowlight-v43.py 的测量函数（同一套 WCAG / ROI / L* 口径），不采信焊工 JSON 的数值。

用法：
  python tools/p1b-gate-v43.py --dir=shots/v43_p1b/gate1 --out-json=reports/v43_p1b_readability_gate.json \
      --welder=reports/v43_p1b_readability_step1.json

输入：shots/v43_p1b/gate1/manifest.json（tools/shots-art-v43.mjs --set=gate1 采集）
输出：lowlight_*.png 模拟图写入同目录；JSON 写入 reports/。
"""
import sys, os, json, argparse, datetime, statistics, subprocess
sys.dont_write_bytecode = True
import importlib.util
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..'))
_spec = importlib.util.spec_from_file_location('artll', os.path.join(HERE, 'art-lowlight-v43.py'))
ll = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(ll)

SIM_FILES = {
    'gate_play': 'lowlight_play.png', 'gate_play_r2': 'lowlight_play_r2.png', 'gate_play_r3': 'lowlight_play_r3.png',
    'gate_play_r4': 'lowlight_play_r4.png', 'gate_play_r5': 'lowlight_play_r5.png',
    'gate_cards': 'lowlight_cards.png', 'gate_alerts': 'lowlight_alerts.png',
    'gate_q0_play': 'lowlight_q0_play.png', 'gate_q0_alerts': 'lowlight_q0_alerts.png', 'gate_gl0_play': 'lowlight_gl0_play.png',
    'gate_gl0_play_calm': 'lowlight_gl0_play_calm.png',
    'gate_gl0_play_early': 'lowlight_gl0_play_early.png',
}

def ground_p35_lstar(Y, bbox, ring=0.30):
    """环带地面像素的 P35 对应 L* 与均值 L*（辅助：受击护盾环等亮像素会抬高均值/中位时，用 P35 看地面底色）"""
    x0, y0, x1, y1 = bbox; w = x1 - x0; h = y1 - y0
    H, W = Y.shape
    ex0 = int(max(0, np.floor(x0 - w * ring))); ex1 = int(min(W, np.ceil(x1 + w * ring)))
    ey0 = int(max(0, np.floor(y0 - h * ring))); ey1 = int(min(H, np.ceil(y1 + h * ring)))
    reg = Y[ey0:ey1, ex0:ex1]; yy, xx = np.mgrid[ey0:ey1, ex0:ex1]
    g = reg[(xx < x0) | (xx > x1) | (yy < y0) | (yy > y1)]
    if g.size < 32: return None, None
    return round(float(ll.lstar_of(np.float32(float(np.percentile(g, 35))))), 1), round(float(ll.lstar_of(g).mean()), 1)

def rect_list(r):
    return [r['x'], r['y'], r['w'], r['h']]

def measure_play(rec, D, orig, sim):
    Yo, Ys = ll.rel_lum(orig), ll.rel_lum(sim)
    rois = rec['rois']
    out = {'file': rec['file'], 'scene': rec['scene'], 'imageStats': ll.image_stats(orig), 'simImageStats': ll.image_stats(sim)}
    out['playerState'] = {'hp': rois['player'].get('hp'), 'inv': rois['player'].get('inv'), 'dashT': rois['player'].get('dashT')}
    pb = ll.bd(rois['player']['bbox'])
    out['player'] = {'orig': ll.subject_ground(Yo, pb), 'sim': ll.subject_ground(Ys, pb)}
    ens = []
    for e in rois.get('enemies', []):
        b = e['bbox']
        if b['x0'] < 6 or b['y0'] < 6 or b['x1'] > orig.shape[1] - 6 or b['y1'] > orig.shape[0] - 6: continue
        r = {'type': e['type'], 'col': e.get('col'), 'bbox': [b['x0'], b['y0'], b['x1'], b['y1']]}
        for tag, Y in (('orig', Yo), ('sim', Ys)):
            r[tag] = ll.subject_ground(Y, ll.bd(b))
        ens.append(r)
    out['enemies'] = ens
    out['enemySummary'] = {}
    for tag in ('orig', 'sim'):
        cs = [e[tag]['contrast_hi'] for e in ens if e.get(tag)]
        out['enemySummary'][tag] = {'n': len(cs), 'min': min(cs) if cs else None, 'median': float(np.median(cs)) if cs else None, 'max': max(cs) if cs else None}
    hud = {}
    for name in ('waveText', 'waveNum', 'themeLine', 'scoreLabel', 'scoreNum'):
        rect = rect_list(rois['hud'][name])
        hud[name] = {'orig': ll.text_panel_contrast(Yo, rect, 92.0), 'sim': ll.text_panel_contrast(Ys, rect, 92.0)}
    out['hud'] = hud
    out['groundLstar'] = {'orig': (out['player']['orig'] or {}).get('groundLstarMean'), 'sim': (out['player']['sim'] or {}).get('groundLstarMean')}
    return out

def measure_cards(rec, orig, sim):
    Yo, Ys = ll.rel_lum(orig), ll.rel_lum(sim)
    out = {'file': rec['file'], 'scene': rec['scene'], 'imageStats': ll.image_stats(orig), 'simImageStats': ll.image_stats(sim), 'cards': []}
    for c in (rec['rois'].get('cards') or []):
        item = {'i': c['i'], 'name': c['name']}
        for part in ('rect', 'title', 'desc'):
            rect = rect_list(c[part])
            item[part] = {'orig': ll.text_panel_contrast(Yo, rect, 92.0), 'sim': ll.text_panel_contrast(Ys, rect, 92.0)}
        out['cards'].append(item)
    for part in ('title', 'desc'):
        for tag in ('orig', 'sim'):
            vals = [c[part][tag]['contrast'] for c in out['cards'] if c[part].get(tag)]
            out[f'{part}Summary_{tag}'] = {'n': len(vals), 'min': min(vals) if vals else None, 'median': float(np.median(vals)) if vals else None, 'max': max(vals) if vals else None}
    return out

def measure_alerts(rec, orig, sim):
    Yo, Ys = ll.rel_lum(orig), ll.rel_lum(sim)
    rings, snipers = [], []
    for a in rec['rois'].get('alerts', []):
        if a['kind'] == 'spawn':
            rings.append({'orig': ll.ring_contrast(Yo, a), 'sim': ll.ring_contrast(Ys, a), 'geom': a})
        elif a['kind'] == 'sniper':
            snipers.append({'orig': ll.sniper_contrast(Yo, a), 'sim': ll.sniper_contrast(Ys, a), 'geom': a})
    return {'file': rec['file'], 'prepResult': rec.get('prepResult'), 'rings': rings, 'snipers': snipers, 'imageStats': ll.image_stats(orig), 'simImageStats': ll.image_stats(sim)}

def g(r):
    return next(s for s in r['shots'] if s['key'] == r_key[0])
r_key = [None]

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dir', default=os.path.join(ROOT, 'shots', 'v43_p1b', 'gate1'))
    ap.add_argument('--out-json', default=os.path.join(ROOT, 'reports', 'v43_p1b_readability_gate.json'))
    ap.add_argument('--welder', default=os.path.join(ROOT, 'reports', 'v43_p1b_readability_step1.json'))
    args = ap.parse_args()
    D = os.path.abspath(args.dir)
    man = json.load(open(os.path.join(D, 'manifest.json'), 'r', encoding='utf-8'))
    shots = {s['key']: s for s in man['shots']}
    def rec(k): return shots[k]
    def load(k): return ll.load_rgb(os.path.join(D, rec(k)['file']))
    try:
        head = subprocess.check_output(['git', 'rev-parse', '--short', 'HEAD'], cwd=ROOT).decode().strip()
    except Exception:
        head = None

    # 1) 低亮度模拟图（§2.9）
    sims = {}
    for k, fname in SIM_FILES.items():
        if k not in shots: continue
        orig = load(k)
        sim = ll.simulate(orig)
        Image.fromarray(sim).save(os.path.join(D, fname), optimize=False)
        sims[k] = sim
        print('simulate ->', fname)

    # 2) 主测量
    P = measure_play(rec('gate_play'), D, load('gate_play'), sims['gate_play'])
    C = measure_cards(rec('gate_cards'), load('gate_cards'), sims['gate_cards'])
    AL = measure_alerts(rec('gate_alerts'), load('gate_alerts'), sims['gate_alerts'])

    # 3) 重复性（玩家原/模拟，5 次独立加载，settle 相位不同）
    reps = []
    for k in ('gate_play', 'gate_play_r2', 'gate_play_r3', 'gate_play_r4', 'gate_play_r5'):
        if k not in shots: continue
        orig = load(k); sim = sims[k]
        Yo, Ys = ll.rel_lum(orig), ll.rel_lum(sim)
        pb = ll.bd(rec(k)['rois']['player']['bbox'])
        po = ll.subject_ground(Yo, pb); ps = ll.subject_ground(Ys, pb)
        reps.append({'key': k, 'file': rec(k)['file'], 'settleMs': rec(k).get('settleMs'), 'simT': rec(k)['scene'].get('simT'),
                     'hp': rec(k)['rois']['player'].get('hp'), 'inv': rec(k)['rois']['player'].get('inv'),
                     'enemiesOnScreen': len(rec(k)['rois'].get('enemies', [])), 'bullets': rec(k)['scene'].get('bullets'), 'parts': rec(k)['scene'].get('parts'),
                     'playerOrig': po, 'playerSim': ps})
    rep_sum = {}
    for tag in ('playerOrig', 'playerSim'):
        vals = [r[tag]['contrast_hi'] for r in reps]
        rep_sum[tag] = {'values': vals, 'min': min(vals), 'max': max(vals), 'median': float(statistics.median(vals)), 'mean': float(statistics.mean(vals)),
                        'stdev': float(statistics.pstdev(vals)), 'all_ge_threshold': all(v >= (4.5 if tag == 'playerOrig' else 4.5) for v in vals),
                        'ge_4_5_count': sum(1 for v in vals if v >= 4.5)}
    rep_sum['playerSim_hiY'] = [r['playerSim']['hiY'] for r in reps]
    rep_sum['playerSim_groundY'] = [r['playerSim']['groundY'] for r in reps]
    rep_sum['playerOrig_hiY'] = [r['playerOrig']['hiY'] for r in reps]
    rep_sum['playerOrig_groundY'] = [r['playerOrig']['groundY'] for r in reps]

    # 4) 次要：qlt=0 / gl=0 / 四主题 / cards
    Q0P = measure_play(rec('gate_q0_play'), D, load('gate_q0_play'), sims['gate_q0_play'])
    Q0A = measure_alerts(rec('gate_q0_alerts'), load('gate_q0_alerts'), sims['gate_q0_alerts'])
    GL0 = measure_play(rec('gate_gl0_play'), D, load('gate_gl0_play'), sims['gate_gl0_play'])
    GL0C = measure_play(rec('gate_gl0_play_calm'), D, load('gate_gl0_play_calm'), sims['gate_gl0_play_calm']) if 'gate_gl0_play_calm' in shots else None
    GL0E = measure_play(rec('gate_gl0_play_early'), D, load('gate_gl0_play_early'), sims['gate_gl0_play_early']) if 'gate_gl0_play_early' in shots else None
    THEMES = {}
    for k, w, cn in (('gate_theme_swamp', 12, '泥沼'), ('gate_theme_ruins', 17, '废墟'), ('gate_theme_sandstone', 25, '砂岩'), ('gate_theme_wilds', 27, '荒野')):
        r = rec(k); orig = load(k); Yo = ll.rel_lum(orig)
        rois = r['rois']; pb = ll.bd(rois['player']['bbox'])
        po = ll.subject_ground(Yo, pb)
        ens = []
        for e in rois.get('enemies', []):
            b = e['bbox']
            if b['x0'] < 6 or b['y0'] < 6 or b['x1'] > orig.shape[1] - 6 or b['y1'] > orig.shape[0] - 6: continue
            x = ll.subject_ground(Yo, ll.bd(b));  ens.append((x or {}).get('contrast_hi'))
        ens = [x for x in ens if x is not None]
        hud = {name: ll.text_panel_contrast(Yo, rect_list(rois['hud'][name]), 92.0) for name in ('waveText', 'themeLine')}
        st = ll.image_stats(orig)
        g35, _ = ground_p35_lstar(Yo, pb)
        THEMES[k] = {'wave': w, 'themeCn': cn, 'themeName': r['scene'].get('themeName'), 'themeId': r['scene'].get('theme'), 'file': r['file'], 'imageStats': st,
                     'groundLstarOrig': (po or {}).get('groundLstarMean'), 'playerOrig': (po or {}).get('contrast_hi'),
                     'groundLstarP35Orig': g35, 'p50Lstar': st.get('p50Lstar'), 'hp': (r.get('rois', {}).get('player', {}) or {}).get('hp'), 'inv': (r.get('rois', {}).get('player', {}) or {}).get('inv'),
                     'enemyMinOrig': min(ens) if ens else None, 'enemyN': len(ens), 'hudWaveTextOrig': (hud['waveText'] or {}).get('contrast'), 'hudThemeLineOrig': (hud['themeLine'] or {}).get('contrast'),
                     'pass_meanLstar_22_30': 22.0 <= st['meanLstar'] <= 30.0, 'pass_groundLstar_20_32': 20.0 <= ((po or {}).get('groundLstarMean') or 0) <= 32.0}

    # 5) Gate 15 项
    rings_orig = [r['orig']['contrast'] for r in AL['rings'] if r.get('orig')]
    rings_sim = [r['sim']['contrast'] for r in AL['rings'] if r.get('sim')]
    sni_orig = [s['orig']['contrast'] for s in AL['snipers'] if s.get('orig')]
    sni_sim = [s['sim']['contrast'] for s in AL['snipers'] if s.get('sim')]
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
        if kind == 'range':
            ok = all(lo <= v <= hi for v in (val if isinstance(val, list) else [val]))
        elif kind == 'ge':
            ok = all(v >= lo for v in (val if isinstance(val, list) else [val]))
        else:
            ok = all(v >= lo for v in (val if isinstance(val, list) else [val]))
        gate.append({'id': gid, 'item': item, 'value': val, 'min': lo, 'max': hi, 'pass': bool(ok)})

    # 6) 与焊工自测对照
    welder = {}
    if os.path.exists(args.welder):
        wj = json.load(open(args.welder, 'r', encoding='utf-8'))
        wc = wj.get('checks', {})
        wm = {
            'meanLstar_22_30': 'meanLstar 22–30', 'groundLstar_20_32': 'groundLstar 20–32', 'overexposed_lt_1pct': 'overexposed<1%',
            'srgb_p99_lt_0_98': 'sRGB_p99<0.98', 'player_orig_ge_4_5': 'player orig>=4.5', 'player_sim_ge_4_5': 'player sim>=4.5',
            'enemy_orig_ge_3': 'enemy orig>=3.0', 'enemy_sim_ge_3': 'enemy sim>=3.0', 'hud_wave_orig_ge_7': 'hud waveText orig>=7',
            'hud_wave_sim_ge_4_5': 'hud waveText sim>=4.5', 'hud_theme_sim_ge_3': 'hud themeLine sim>=3.0 (readable)',
            'rings_orig_ge_4_5': 'alerts rings orig>=4.5 (min)', 'rings_sim_ge_3': 'alerts rings sim>=3.0 (min)',
            'sniper_orig_ge_4_5': 'alerts sniper orig>=4.5', 'sniper_sim_ge_3': 'alerts sniper sim>=3.0',
        }
        for gitem in gate:
            wk = wm.get(gitem['id']); wv = (wc.get(wk) or {}).get('detail')
            wpass = (wc.get(wk) or {}).get('pass')
            diff = None
            if isinstance(gitem['value'], list) and isinstance(wv, list):
                diff = {'mine_min': min(gitem['value']), 'welder_min': min(wv), 'min_diff': round(min(gitem['value']) - min(wv), 2),
                        'mine': gitem['value'], 'welder': wv, 'welder_pass': wpass}
            elif isinstance(gitem['value'], (int, float)) and isinstance(wv, (int, float)):
                diff = round(gitem['value'] - wv, 3) if abs(gitem['value']) > 0.02 or abs(wv) > 0.02 else round(gitem['value'] - wv, 4)
            else:
                diff = None
            welder[gitem['id']] = {'welderKey': wk, 'welderValue': wv, 'welderPass': wpass, 'diff_mine_minus_welder': diff}
    else:
        welder = None

    passed = sum(1 for x in gate if x['pass']); total = len(gate)
    doc = {
        'schema': 'tincan-p1b-gate-v1', 'generatedAt': datetime.datetime.now().astimezone().isoformat(timespec='seconds'),
        'head': head, 'dir': os.path.relpath(D, ROOT).replace('\\', '/'), 'manifest': man.get('captureMethod'),
        'fixedParams': man.get('fixedParams'), 'viewport': man.get('viewport'), 'gpu': man['shots'][0].get('gpu'),
        'simMethod': 'sRGB*0.73 → linear: +0.06 → sRGB (docs/art_directions_v43.md §2.9)',
        'measure': 'reuse tools/art-lowlight-v43.py functions: player/enemy bbox inner-15% P80+ mean vs outer-30% ring median; HUD ROI top-8% mean vs median; ring/sniper as W7',
        'gate': gate, 'passCount': passed, 'total': total, 'pass': passed == total,
        'summary': f'{passed}/{total} 项通过' + ('' if passed == total else '；未达：' + ', '.join(x['id'] for x in gate if not x['pass'])),
        'measurements': {'play': P, 'cards': C, 'alerts': AL, 'repeat': {'runs': reps, 'summary': rep_sum},
                         'q0': {'play': Q0P, 'alerts': Q0A}, 'gl0': {'play': GL0, 'calm': GL0C, 'early': GL0E}, 'themes': THEMES},
        'welder': welder,
        'shotsAll': [{'key': s['key'], 'file': s['file'], 'png': s['png'], 'jsErr': s.get('errorCount'), 'browserLog': len(s.get('browserLogErrors') or []),
                      'scene': {k: s['scene'].get(k) for k in ('mode', 'wave', 'themeName', 'perfOpt', 'renderGL', 'simT')}, 'url': s['url']} for s in man['shots']],
        'notes': [
            '重复采样：gate_play + r2..r5 共 5 次独立加载（settle 250/600/1000/1500/2000ms），每次全链路重新测量玩家原图/模拟后对比度。',
            '玩家模拟后门槛 ≥4.5 来自 §2.9「玩家轮廓 ≥4.5:1」与 Gate 清单（焊工自测同口径）。',
            '低亮度模拟与测量均作用于 2560×1600 整帧（含 UI/HUD）。',
        ],
    }
    with open(args.out_json, 'w', encoding='utf-8') as f:
        json.dump(doc, f, ensure_ascii=False, indent=2)
    print('\n=== GATE 15 ===')
    for x in gate:
        v = x['value'] if not isinstance(x['value'], list) else [round(v, 2) for v in x['value']]
        print(('PASS' if x['pass'] else 'FAIL'), x['id'], v)
    print(f'TOTAL {passed}/{total}')
    print('repeat playerSim:', rep_sum['playerSim'])
    print('repeat playerOrig:', rep_sum['playerOrig'])
    print('q0: player', Q0P['player']['orig']['contrast_hi'], '/', Q0P['player']['sim']['contrast_hi'], 'enemyMin', Q0P['enemySummary']['orig']['min'], '/', Q0P['enemySummary']['sim']['min'],
          'hud', Q0P['hud']['waveText']['orig']['contrast'], '/', Q0P['hud']['waveText']['sim']['contrast'], 'L*', Q0P['imageStats']['meanLstar'], 'groundL*', Q0P['groundLstar']['orig'])
    print('q0 alerts rings orig/sim:', [(r['orig'] and r['orig']['contrast'], r['sim'] and r['sim']['contrast']) for r in Q0A['rings']], 'sniper:', [(s['orig'] and s['orig']['contrast'], s['sim'] and s['sim']['contrast']) for s in Q0A['snipers']])
    print('gl0: renderGL', GL0['scene'].get('renderGL'), 'L*', GL0['imageStats']['meanLstar'], 'player', GL0['player']['orig']['contrast_hi'], '/', GL0['player']['sim']['contrast_hi'], 'hud', GL0['hud']['waveText']['orig']['contrast'], '/', GL0['hud']['waveText']['sim']['contrast'])
    if GL0C: print('gl0_calm: L*', GL0C['imageStats']['meanLstar'], 'player', GL0C['player']['orig']['contrast_hi'], '/', GL0C['player']['sim']['contrast_hi'], 'enemyMin', GL0C['enemySummary']['orig']['min'], 'hud', GL0C['hud']['waveText']['orig']['contrast'], 'hp', GL0C['scene'].get('hp'), 'inv', rec('gate_gl0_play_calm')['rois']['player'].get('inv'))
    if GL0E: print('gl0_early: L*', GL0E['imageStats']['meanLstar'], 'player', GL0E['player']['orig']['contrast_hi'], '/', GL0E['player']['sim']['contrast_hi'], 'enemyMin', GL0E['enemySummary']['orig']['min'], 'hud', GL0E['hud']['waveText']['orig']['contrast'], '/', GL0E['hud']['waveText']['sim']['contrast'], 'inv', rec('gate_gl0_play_early')['rois']['player'].get('inv'), 'hp', rec('gate_gl0_play_early')['rois']['player'].get('hp'))
    for k, t in THEMES.items():
        print('theme', k, 'L*', t['imageStats']['meanLstar'], 'p50', t['p50Lstar'], 'ground', t['groundLstarOrig'], 'groundP35', t['groundLstarP35Orig'], 'hp', t['hp'], 'inv', t['inv'], 'player', t['playerOrig'], 'enemyMin', t['enemyMinOrig'])
    print('cards title orig/sim:', C['titleSummary_orig']['median'], C['titleSummary_sim']['median'], 'desc orig/sim:', C['descSummary_orig']['median'], C['descSummary_sim']['median'])
    print('wrote', args.out_json)

if __name__ == '__main__':
    main()
