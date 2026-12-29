#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
p1b-gate2-v43.py — P1b-2 Gate（模型/材质后）独立复测
复用 tools/art-lowlight-v43.py 的测量函数（与 W7/Gate1 同口径）。
输入：shots/v43_p1b/gate2/manifest.json + reports/v43_p1b_gate2_perf_*.json + reports/v43_p1b_gate2_firstspawn.json
      + 对照：reports/v43_p1b_readability_gate.json（Gate1 哨兵）、tmp/p1b2_regress2.json（焊工自测，若存在）
输出：shots/v43_p1b/gate2/lowlight_*.png、boss/enemy crops、reports/v43_p1b_models_gate_measure.json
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
           'playerState': {'hp': rois['player'].get('hp'), 'inv': rois['player'].get('inv')}}
    pb = ll.bd(rois['player']['bbox'])
    out['player'] = {'orig': ll.subject_ground(Yo, pb), 'sim': ll.subject_ground(Ys, pb)}
    ens = []
    for e in rois.get('enemies', []):
        b = e['bbox']
        if b['x0'] < 6 or b['y0'] < 6 or b['x1'] > orig.shape[1] - 6 or b['y1'] > orig.shape[0] - 6: continue
        r = {'type': e['type'], 'col': e.get('col'), 'bbox': [b['x0'], b['y0'], b['x1'], b['y1']]}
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

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dir', default=os.path.join(ROOT, 'shots', 'v43_p1b', 'gate2'))
    ap.add_argument('--out', default=os.path.join(ROOT, 'reports', 'v43_p1b_models_gate_measure.json'))
    ap.add_argument('--code-head', default=None, help='被检代码提交（如 8d3a7d1）；缺省用 git HEAD')
    args = ap.parse_args(); D = os.path.abspath(args.dir)
    man = json.load(open(os.path.join(D, 'manifest.json'), 'r', encoding='utf-8'))
    shots = {s['key']: s for s in man['shots']}
    def rec(k): return shots[k]
    def load(k): return ll.load_rgb(os.path.join(D, rec(k)['file']))
    try: head = args.code_head or subprocess.check_output(['git', 'rev-parse', '--short', 'HEAD'], cwd=ROOT).decode().strip()
    except Exception: head = args.code_head
    # 1) 模拟图
    sims = {}
    for k in shots:
        if k.startswith('g2_play') or k in ('g2_cards', 'g2_alerts', 'g2_boss_w10', 'g2_wave25', 'g2_q0_play', 'g2_q0_alerts', 'g2_gl0_calm', 'g2_gl0_hit', 'g2_gl0_hit2'):
            orig = load(k); sim = ll.simulate(orig); sims[k] = sim
            Image.fromarray(sim).save(os.path.join(D, 'lowlight_' + k[3:] + '.png'), optimize=False)
    print('simulated', len(sims))
    P = measure_play(rec('g2_play'), load('g2_play'), sims['g2_play'])
    C = measure_cards(rec('g2_cards'), load('g2_cards'), sims['g2_cards'])
    AL = measure_alerts(rec('g2_alerts'), load('g2_alerts'), sims['g2_alerts'])
    # 2) 平静/受击重复
    runs = []
    for k in shots:
        if not k.startswith('g2_play'): continue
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
            out[tag] = {'values': vals, 'n': len(vals), 'min': min(vals) if vals else None, 'max': max(vals) if vals else None, 'median': float(statistics.median(vals)) if vals else None,
                        'mean': float(statistics.mean(vals)) if vals else None, 'ge_4_5': sum(1 for v in vals if v >= 4.5)} if vals else None
        for tag in ('playerOrig', 'playerSim'):
            out[tag + '_hiY'] = [r[tag]['hiY'] for r in rs]; out[tag + '_groundY'] = [r[tag]['groundY'] for r in rs]
        out['keys'] = [r['key'] for r in rs]
        return out
    calm_designated = [r for r in runs if r['key'] in ('g2_play', 'g2_play_calm2', 'g2_play_calm3')]
    calm_all = [r for r in runs if r['phase'] == 'calm']; hit_all = [r for r in runs if r['phase'] == 'hit']
    rep = {'runs': runs, 'calmDesignated': agg(calm_designated), 'calmAll': agg(calm_all), 'hit': agg(hit_all)}
    # 3) gl0 / q0 / themes
    GL0K = [k for k in ('g2_gl0_calm', 'g2_gl0_hit', 'g2_gl0_hit2') if k in shots]
    GL0 = {k: measure_play(rec(k), load(k), sims[k]) for k in GL0K}
    Q0P = measure_play(rec('g2_q0_play'), load('g2_q0_play'), sims['g2_q0_play']); Q0A = measure_alerts(rec('g2_q0_alerts'), load('g2_q0_alerts'), sims['g2_q0_alerts'])
    gate1 = None
    try: gate1 = json.load(open(os.path.join(ROOT, 'reports', 'v43_p1b_readability_gate.json'), 'r', encoding='utf-8'))
    except Exception: pass
    g1t = (gate1 or {}).get('measurements', {}).get('themes', {})
    THEMES = {}
    for k, w, cn in (('g2_theme_swamp', 12, '泥沼'), ('g2_theme_ruins', 17, '废墟'), ('g2_theme_sandstone', 25, '砂岩'), ('g2_theme_wilds', 27, '荒野')):
        r = rec(k); orig = load(k); Yo = ll.rel_lum(orig); rois = r['rois']; pb = ll.bd(rois['player']['bbox']); po = ll.subject_ground(Yo, pb)
        ens = []
        for e in rois.get('enemies', []):
            b = e['bbox']
            if b['x0'] < 6 or b['y0'] < 6 or b['x1'] > orig.shape[1] - 6 or b['y1'] > orig.shape[0] - 6: continue
            x = ll.subject_ground(Yo, ll.bd(b)); ens.append((x or {}).get('contrast_hi'))
        ens = [x for x in ens if x is not None]
        hud = {name: ll.text_panel_contrast(Yo, rl(rois['hud'][name]), 92.0) for name in ('waveText', 'themeLine')}
        st = ll.image_stats(orig); pl = rois['player']
        g1 = g1t.get('gate_theme_' + k.split('_')[-1], {})
        THEMES[k] = {'wave': w, 'themeCn': cn, 'themeName': r['scene'].get('themeName'), 'file': r['file'], 'imageStats': st,
                     'groundLstarOrig': (po or {}).get('groundLstarMean'), 'groundLstarP35Orig': ground_p35_lstar(Yo, pb), 'p50Lstar': st.get('p50Lstar'),
                     'playerOrig': (po or {}).get('contrast_hi'), 'enemyMinOrig': min(ens) if ens else None, 'enemyN': len(ens),
                     'hudWaveTextOrig': (hud['waveText'] or {}).get('contrast'), 'hp': pl.get('hp'), 'inv': pl.get('inv'),
                     'pass_meanLstar_22_30': 22.0 <= st['meanLstar'] <= 30.0, 'pass_groundLstar_20_32': 20.0 <= ((po or {}).get('groundLstarMean') or 0) <= 32.0,
                     'gate1_meanLstar': g1.get('imageStats', {}).get('meanLstar'), 'gate1_groundLstar': g1.get('groundLstarOrig'),
                     'delta_meanLstar': round(st['meanLstar'] - g1['imageStats']['meanLstar'], 2) if g1.get('imageStats') else None,
                     'delta_groundLstar': round(((po or {}).get('groundLstarMean') or 0) - g1['groundLstarOrig'], 2) if g1.get('groundLstarOrig') is not None else None}
    # 4) Gate 15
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
        ok = all((lo <= v <= hi) for v in vs) if kind == 'range' else all(v >= lo for v in vs)
        gate.append({'id': gid, 'item': item, 'value': val, 'min': lo, 'max': hi, 'pass': bool(ok)})
    # Gate1 & 焊工对照
    g1map = {x['id']: x for x in ((gate1 or {}).get('gate', []))}
    welder = {}
    try:
        wj = json.load(open(os.path.join(ROOT, 'tmp', 'p1b2_regress2.json'), 'r', encoding='utf-8')); wc = wj.get('checks', {})
        wm = {'meanLstar_22_30': 'meanLstar 22–30', 'groundLstar_20_32': 'groundLstar 20–32', 'overexposed_lt_1pct': 'overexposed<1%', 'srgb_p99_lt_0_98': 'sRGB_p99<0.98',
              'player_orig_ge_4_5': 'player orig>=4.5', 'player_sim_ge_4_5': 'player sim>=4.5', 'enemy_orig_ge_3': 'enemy orig>=3.0', 'enemy_sim_ge_3': 'enemy sim>=3.0',
              'hud_wave_orig_ge_7': 'hud waveText orig>=7', 'hud_wave_sim_ge_4_5': 'hud waveText sim>=4.5', 'hud_theme_sim_ge_3': 'hud themeLine sim>=3.0 (readable)',
              'rings_orig_ge_4_5': 'alerts rings orig>=4.5 (min)', 'rings_sim_ge_3': 'alerts rings sim>=3.0 (min)', 'sniper_orig_ge_4_5': 'alerts sniper orig>=4.5', 'sniper_sim_ge_3': 'alerts sniper sim>=3.0'}
        for x in gate:
            wk = wm[x['id']]; wv = (wc.get(wk) or {}).get('detail'); wp = (wc.get(wk) or {}).get('pass'); g1v = (g1map.get(x['id']) or {}).get('value')
            d_w = None; d_g1 = None
            if isinstance(x['value'], list) and isinstance(wv, list): d_w = round(min(x['value']) - min(wv), 2); d_g1 = round(min(x['value']) - min(g1v), 2) if isinstance(g1v, list) else None
            elif isinstance(x['value'], (int, float)):
                if isinstance(wv, (int, float)): d_w = round(x['value'] - wv, 3)
                if isinstance(g1v, (int, float)): d_g1 = round(x['value'] - g1v, 3)
            welder[x['id']] = {'welderValue': wv, 'welderPass': wp, 'diff_mine_minus_welder': d_w, 'gate1Value': g1v, 'diff_mine_minus_gate1': d_g1}
        welder['_meta'] = {'welderPassCount': sum(1 for v in wc.values() if v.get('pass')), 'welderTotal': len(wc)}
    except Exception as e:
        welder = {'error': str(e)}
    # 5) BOSS D7 / enemy crops
    from PIL import ImageDraw, ImageFont
    def crop_save(src_key, box, name, pad=0.0):
        im = Image.open(os.path.join(D, rec(src_key)['file'])).convert('RGB')
        x0, y0, x1, y1 = box; px = (x1 - x0) * pad; py = (y1 - y0) * pad
        c = im.crop((max(0, int(x0 - px)), max(0, int(y0 - py)), min(im.width, int(x1 + px)), min(im.height, int(y1 + py))))
        c.save(os.path.join(D, name)); return c.size
    boss = (rec('g2_boss_w10')['rois'].get('bosses') or [{}])[0]
    boss_crop = None
    if boss.get('topPoint'):
        cx, cy = boss['topPoint']['x'], boss['topPoint']['y']
        sz = crop_save('g2_boss_w10', (cx - 230, cy - 260, cx + 230, cy + 240), 'boss_d7_crop.png')
        boss_crop = {'file': 'boss_d7_crop.png', 'size': list(sz), 'region': [cx - 230, cy - 260, cx + 230, cy + 240]}
    et = rec('g2_enemy_types'); et_crops = []
    for e in et['rois'].get('enemies', []):
        b = e['bbox']; nm = f"enemy_crop_{e['type']}.png"
        sz = crop_save('g2_enemy_types', (b['x0'], b['y0'], b['x1'], b['y1']), nm, pad=0.18)
        et_crops.append({'type': e['type'], 'file': nm, 'size': list(sz), 'bbox': [b['x0'], b['y0'], b['x1'], b['y1']], 'center': [round((b['x0'] + b['x1']) / 2, 1), round((b['y0'] + b['y1']) / 2, 1)]})
    # 6) 外部 JSON（perf / firstspawn）
    def lj(p):
        try: return json.load(open(os.path.join(ROOT, p), 'r', encoding='utf-8'))
        except Exception: return None
    perf = {'wave07': lj('reports/v43_p1b_gate2_perf_wave07.json'), 'wave25': lj('reports/v43_p1b_gate2_perf_wave25.json'), 'welder': lj('tmp/perf_p1b2.json')}
    perf_sum = {}
    for k in ('wave07', 'wave25'):
        r = perf.get(k)
        if not r: continue
        gc = (r.get('gpu') or {}).get('gameContext') or {}
        perf_sum[k] = {'label': r.get('label'), 'avgFps': r['metrics']['avgFps'], 'avgFrameMs': r['metrics']['avgFrameMs'], 'onePctLowFps': r['metrics']['onePctLowFps'], 'onePctLowMs': r['metrics']['onePctLowFrameMs'],
                       'p99Ms': r['metrics']['p99Ms'], 'maxMs': r['metrics']['maxMs'], 'over16_7': r['metrics']['over16_7ms'], 'over33_4': r['metrics']['over33_4ms'], 'frames': r['metrics']['frames'],
                       'workMs': r['metrics']['workMs'], 'callsMean': r['metrics']['draw']['callsMean'], 'trianglesMean': r['metrics']['draw']['trianglesMean'],
                       'memory': gc.get('memory'), 'programs': gc.get('programs'), 'scene': r['scene'], 'gpu': r['gpu'].get('renderer'), 'hardware': r['gpu'].get('hardware')}
    wperf = perf.get('welder')
    if wperf:
        wgc = (wperf.get('gpu') or {}).get('gameContext') or {}
        perf_sum['welder_wave07'] = {'avgFps': wperf['metrics']['avgFps'], 'onePctLowFps': wperf['metrics']['onePctLowFps'], 'p99Ms': wperf['metrics']['p99Ms'], 'maxMs': wperf['metrics']['maxMs'], 'workMs': wperf['metrics']['workMs'],
                                     'callsMean': wperf['metrics']['draw']['callsMean'], 'trianglesMean': wperf['metrics']['draw']['trianglesMean'], 'memory': wgc.get('memory'), 'programs': wgc.get('programs')}
    firstspawn = lj('reports/v43_p1b_gate2_firstspawn.json')
    fs_sum = None
    if firstspawn:
        fs_sum = {'verdict': firstspawn.get('verdict'), 'A_window': firstspawn['phases']['A'].get('windowStats'), 'A_spawnFrameDt': firstspawn['phases']['A'].get('spawnFrameDt'),
                  'A_afterSpawn700msMaxMs': firstspawn['phases']['A'].get('afterSpawn700msMaxMs'), 'A_top6Slowest': firstspawn['phases']['A'].get('top6Slowest'), 'A_slowFrames': firstspawn['phases']['A'].get('slowFramesOver8_4'),
                  'B_window': firstspawn['phases']['B'].get('windowStats'), 'B_spawnFrameDt': firstspawn['phases']['B'].get('spawnFrameDt'), 'B_spawnT': firstspawn['phases']['B'].get('spawnT'), 'A_spawnT': firstspawn['phases']['A'].get('spawnT')}
    passed = sum(1 for x in gate if x['pass'])
    doc = {'schema': 'tincan-p1b-models-gate-measure-v1', 'generatedAt': datetime.datetime.now().astimezone().isoformat(timespec='seconds'), 'head': head,
           'dir': os.path.relpath(D, ROOT).replace('\\', '/'), 'gate': gate, 'passCount': passed, 'total': len(gate), 'pass': passed == len(gate),
           'measurements': {'play': P, 'cards': C, 'alerts': AL, 'repeat': rep, 'gl0': GL0, 'q0': {'play': Q0P, 'alerts': Q0A}, 'themes': THEMES},
           'bossD7': {'boss': boss, 'crop': boss_crop, 'natural': rec('g2_boss_w10_natural')['rois'].get('bosses')},
           'enemyTypes': {'shot': et['file'], 'crops': et_crops, 'enemies': et['rois'].get('enemies')},
           'perf': perf_sum, 'firstSpawn': fs_sum, 'welderCompare': welder,
           'shotsAll': [{'key': s['key'], 'file': s['file'], 'png': s['png'], 'jsErr': s.get('errorCount'), 'browserLog': len(s.get('browserLogErrors') or []), 'url': s['url'],
                         'scene': {k: s['scene'].get(k) for k in ('mode', 'wave', 'themeName', 'perfOpt', 'renderGL', 'simT', 'enemies', 'bullets')}} for s in man['shots']]}
    json.dump(doc, open(args.out, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    print('\n=== GATE2 15 ==='); [print(('PASS' if x['pass'] else 'FAIL'), x['id'], x['value']) for x in gate]
    print('TOTAL', passed, '/', len(gate))
    print('calmDesignated sim', rep['calmDesignated']['playerSim'])
    print('hit sim', rep['hit']['playerSim'])
    print('hit orig', rep['hit']['playerOrig'])
    print('calmAll sim', rep['calmAll']['playerSim'])
    print('hit hiY', rep['hit']['playerSim_hiY'], 'groundY', rep['hit']['playerSim_groundY'])
    print('calm hiY', rep['calmDesignated']['playerSim_hiY'], 'groundY', rep['calmDesignated']['playerSim_groundY'])
    for k, g in GL0.items(): print('gl0', k, 'hp', g['playerState']['hp'], 'inv', g['playerState']['inv'], 'player', g['player']['orig']['contrast_hi'], '/', g['player']['sim']['contrast_hi'], 'hud', g['hud']['waveText']['orig']['contrast'], '/', g['hud']['waveText']['sim']['contrast'], 'L*', g['imageStats']['meanLstar'])
    print('q0 play: L*', Q0P['imageStats']['meanLstar'], 'ground', Q0P['groundLstar'], 'player', Q0P['player']['orig']['contrast_hi'], Q0P['player']['sim']['contrast_hi'], 'enemy', Q0P['enemySummary']['orig']['min'], Q0P['enemySummary']['sim']['min'], 'hud', Q0P['hud']['waveText']['orig']['contrast'], Q0P['hud']['waveText']['sim']['contrast'], 'theme', Q0P['hud']['themeLine']['orig']['contrast'], Q0P['hud']['themeLine']['sim']['contrast'], 'gl', Q0P['glStats'])
    print('q0 alerts rings', [(r['orig'] and r['orig']['contrast'], r['sim'] and r['sim']['contrast']) for r in Q0A['rings']], 'sniper', [(s['orig'] and s['orig']['contrast'], s['sim'] and s['sim']['contrast']) for s in Q0A['snipers']])
    for k, t in THEMES.items(): print('theme', k, 'L*', t['imageStats']['meanLstar'], 'ground', t['groundLstarOrig'], 'P35', t['groundLstarP35Orig'], 'dMean', t['delta_meanLstar'], 'dGround', t['delta_groundLstar'], 'hp', t['hp'], 'inv', t['inv'])
    print('cards title', C['titleSummary_orig']['median'], C['titleSummary_sim']['median'], 'desc', C['descSummary_orig']['median'], C['descSummary_sim']['median'])
    print('perf', json.dumps({k: {kk: v[kk] for kk in ('avgFps', 'avgFrameMs', 'onePctLowFps', 'p99Ms', 'maxMs', 'callsMean', 'trianglesMean', 'memory', 'programs') if kk in v} for k, v in perf_sum.items() if isinstance(v, dict) and 'avgFps' in v}))
    print('wrote', args.out)

if __name__ == '__main__':
    main()
