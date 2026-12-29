#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
p1b-readability.py — P1b-1 可读性加固（A 锈炉余烬）自测：§2.9 低亮度模拟 + WCAG 对比度 + L* 统计

复用 art-lowlight-v43.py 的测量口径（同一套 subject_ground / text_panel_contrast / ring_contrast /
sniper_contrast / simulate / image_stats 函数），输入为 shots-art-v43.mjs 采的 manifest + 截图：

  python tools/p1b-readability.py --dir=shots/v43_p1b/raw --out-json=reports/v43_p1b_readability_step1.json \
      --sim-out=shots/v43_p1b

用法（工作目录 = 仓库根）：
  1) node tools/shots-art-v43.mjs --outdir=shots/v43_p1b/raw --only=rustforge_play,rustforge_cards,rustforge_alerts --skip-v42
  2) python tools/p1b-readability.py
"""
import sys, os, json, argparse, datetime, importlib.util
import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))

def _load_tool():
    spec = importlib.util.spec_from_file_location('artlow', os.path.join(ROOT, 'tools', 'art-lowlight-v43.py'))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m

T = _load_tool()

def bd(b):
    if isinstance(b, dict): return [b['x0'], b['y0'], b['x1'], b['y1']]
    return list(b)

def get_rec(man, key):
    for r in man.get('shots', []):
        if r.get('key') == key: return r
    return None

def find_rgb(path):
    return T.load_rgb(path)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dir', default=os.path.join(ROOT, 'shots', 'v43_p1b', 'raw'))
    ap.add_argument('--out-json', default=os.path.join(ROOT, 'reports', 'v43_p1b_readability_step1.json'))
    ap.add_argument('--sim-out', default=os.path.join(ROOT, 'shots', 'v43_p1b'))
    ap.add_argument('--tag', default='step1')
    args = ap.parse_args()
    D = os.path.abspath(args.dir)
    man = json.load(open(os.path.join(D, 'manifest.json'), 'r', encoding='utf-8'))
    os.makedirs(args.sim_out, exist_ok=True)

    out = {
        'schema': 'tincan-p1b-readability-v1',
        'generatedAt': datetime.datetime.now().astimezone().isoformat(timespec='seconds'),
        'tag': args.tag,
        'sourceDir': os.path.relpath(D, ROOT).replace('\\', '/'),
        'simMethod': 'sRGB*0.73 → linear +0.06 → sRGB (docs/art_directions_v43.md §2.9)',
        'thresholds': {'meanLstar': [22, 30], 'groundLstar': [20, 32], 'overexposed_frac_lt': 0.01, 'sRGB_p99_lt': 0.98,
                       'player_orig': 4.5, 'player_sim': 4.5, 'enemy_orig': 3.0, 'enemy_sim': 3.0,
                       'hud_orig': 7.0, 'hud_sim': 4.5, 'alert_orig': 4.5, 'alert_sim': 3.0},
        'shots': {}, 'checks': {}, 'pass': None,
    }

    def check(name, ok, detail):
        out['checks'][name] = {'pass': bool(ok), 'detail': detail}

    # ---------- play ----------
    rec = get_rec(man, 'rustforge_play')
    if rec:
        orig = find_rgb(os.path.join(D, rec['file']))
        sim = T.simulate(orig)
        Image.fromarray(sim).save(os.path.join(args.sim_out, args.tag + '_lowlight_play.png'), optimize=False)
        Yo, Ys = T.rel_lum(orig), T.rel_lum(sim)
        rois = rec['rois']
        entry = {'file': rec['file'], 'scene': rec.get('scene'), 'errors': rec.get('errorCount'),
                 'imageStats': T.image_stats(orig), 'simImageStats': T.image_stats(sim)}
        for tag, Y in (('orig', Yo), ('sim', Ys)):
            entry.setdefault('player', {})[tag] = T.subject_ground(Y, bd(rois['player']['bbox']), inset=0.15, pct=80.0, ring=0.30)
        ens = []
        for e in rois.get('enemies', []):
            b = e['bbox']
            if b['x0'] < 6 or b['y0'] < 6 or b['x1'] > orig.shape[1] - 6 or b['y1'] > orig.shape[0] - 6: continue
            r = {'type': e['type'], 'col': e.get('col'), 'bbox': [b['x0'], b['y0'], b['x1'], b['y1']]}
            for tag, Y in (('orig', Yo), ('sim', Ys)):
                r[tag] = T.subject_ground(Y, bd(b), inset=0.15, pct=80.0, ring=0.30)
            ens.append(r)
        entry['enemies'] = ens
        entry['groundLstar'] = {'orig': (entry['player']['orig'] or {}).get('groundLstarMean'), 'sim': (entry['player']['sim'] or {}).get('groundLstarMean')}
        for tag in ('orig', 'sim'):
            cs = [e[tag]['contrast_hi'] for e in ens if e.get(tag)]
            entry.setdefault('enemySummary', {})[tag] = {'n': len(cs), 'min': min(cs) if cs else None, 'median': float(np.median(cs)) if cs else None, 'max': max(cs) if cs else None}
        hud = {}
        for name in ('waveText', 'waveNum', 'themeLine', 'scoreLabel', 'scoreNum'):
            rect = rois['hud'][name]
            hud[name] = {'orig': T.text_panel_contrast(Yo, [rect['x'], rect['y'], rect['w'], rect['h']], 92.0),
                         'sim': T.text_panel_contrast(Ys, [rect['x'], rect['y'], rect['w'], rect['h']], 92.0)}
        entry['hud'] = hud
        out['shots']['play'] = entry

        st = entry['imageStats']
        check('meanLstar 22–30', 22 <= st['meanLstar'] <= 30, st['meanLstar'])
        check('groundLstar 20–32', entry['groundLstar']['orig'] is not None and 20 <= entry['groundLstar']['orig'] <= 32, entry['groundLstar']['orig'])
        check('overexposed<1%', st['overexposed_frac_ge0.98'] < 0.01, st['overexposed_frac_ge0.98'])
        check('sRGB_p99<0.98', st['sRGB_p99'] < 0.98, st['sRGB_p99'])
        po, ps = (entry['player']['orig'] or {}).get('contrast_hi'), (entry['player']['sim'] or {}).get('contrast_hi')
        check('player orig>=4.5', po is not None and po >= 4.5, po)
        check('player sim>=4.5', ps is not None and ps >= 4.5, ps)
        eo, es = entry['enemySummary']['orig']['min'], entry['enemySummary']['sim']['min']
        check('enemy orig>=3.0', eo is not None and eo >= 3.0, eo)
        check('enemy sim>=3.0', es is not None and es >= 3.0, es)
        wo, ws = hud['waveText']['orig']['contrast'], hud['waveText']['sim']['contrast']
        check('hud waveText orig>=7', wo >= 7.0, wo)
        check('hud waveText sim>=4.5', ws >= 4.5, ws)
        check('hud themeLine sim>=3.0 (readable)', hud['themeLine']['sim']['contrast'] >= 3.0, hud['themeLine']['sim']['contrast'])

    # ---------- alerts ----------
    recA = get_rec(man, 'rustforge_alerts')
    if recA:
        orig = find_rgb(os.path.join(D, recA['file']))
        sim = T.simulate(orig)
        Image.fromarray(sim).save(os.path.join(args.sim_out, args.tag + '_lowlight_alerts.png'), optimize=False)
        Yo, Ys = T.rel_lum(orig), T.rel_lum(sim)
        rings, snipers = [], []
        for a in recA['rois'].get('alerts', []):
            if a['kind'] == 'spawn':
                rings.append({'orig': T.ring_contrast(Yo, a), 'sim': T.ring_contrast(Ys, a), 'geom': a})
            elif a['kind'] == 'sniper':
                snipers.append({'orig': T.sniper_contrast(Yo, a), 'sim': T.sniper_contrast(Ys, a), 'geom': a})
        out['shots']['alerts'] = {'file': recA['file'], 'rings': rings, 'snipers': snipers, 'errors': recA.get('errorCount')}
        ro = [r['orig']['contrast'] for r in rings if r['orig']]
        rs = [r['sim']['contrast'] for r in rings if r['sim']]
        so = [s['orig']['contrast'] for s in snipers if s['orig']]
        ss = [s['sim']['contrast'] for s in snipers if s['sim']]
        check('alerts rings orig>=4.5 (min)', bool(ro) and min(ro) >= 4.5, ro)
        check('alerts rings sim>=3.0 (min)', bool(rs) and min(rs) >= 3.0, rs)
        check('alerts sniper orig>=4.5', bool(so) and min(so) >= 4.5, so)
        check('alerts sniper sim>=3.0', bool(ss) and min(ss) >= 3.0, ss)

    # ---------- cards ----------
    recC = get_rec(man, 'rustforge_cards')
    if recC:
        orig = find_rgb(os.path.join(D, recC['file']))
        out['shots']['cards'] = {'file': recC['file'], 'imageStats': T.image_stats(orig), 'errors': recC.get('errorCount')}

    out['pass'] = all(c['pass'] for c in out['checks'].values()) if out['checks'] else False
    os.makedirs(os.path.dirname(os.path.abspath(args.out_json)), exist_ok=True)
    json.dump(out, open(args.out_json, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    print('wrote', args.out_json)
    pl = out['shots'].get('play')
    if pl:
        print('play: meanL*=%s groundL*=%s over=%s p99=%s' % (pl['imageStats']['meanLstar'], pl['groundLstar']['orig'], pl['imageStats']['overexposed_frac_ge0.98'], pl['imageStats']['sRGB_p99']))
        print('player orig=%s sim=%s | enemy min orig=%s sim=%s' % ((pl['player']['orig'] or {}).get('contrast_hi'), (pl['player']['sim'] or {}).get('contrast_hi'), pl['enemySummary']['orig']['min'], pl['enemySummary']['sim']['min']))
        print('hud:', {k: (v['orig'] and v['orig']['contrast'], v['sim'] and v['sim']['contrast']) for k, v in pl['hud'].items()})
    al = out['shots'].get('alerts')
    if al:
        print('rings:', [(r['orig'] and r['orig']['contrast'], r['sim'] and r['sim']['contrast']) for r in al['rings']])
        print('sniper:', [(s['orig'] and s['orig']['contrast'], s['sim'] and s['sim']['contrast']) for s in al['snipers']])
    for k, v in out['checks'].items():
        print(('PASS ' if v['pass'] else 'FAIL ') + k + ' -> ' + str(v['detail']))
    print('ALL PASS' if out['pass'] else 'HAS FAIL')

if __name__ == '__main__':
    main()
