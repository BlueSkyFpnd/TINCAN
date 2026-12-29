#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""gate6-roi-recompute.py — 用「ROI+冻结原子化」补采帧重算 Gate6 熔炉 H 15 项，并给出含遮挡/无遮挡敌车分层。
输出 reports/v43_final_gate6_recompute.json"""
import os, sys, json, importlib.util
import numpy as np
from PIL import Image
sys.dont_write_bytecode = True
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
def loadmod(name, path):
    spec = importlib.util.spec_from_file_location(name, path); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m
ll = loadmod('artll', os.path.join(ROOT, 'tools', 'art-lowlight-v43.py'))
g6 = loadmod('g6m', os.path.join(ROOT, 'tools', 'p1b-gate6-v43.py')) if os.path.exists(os.path.join(ROOT, 'tools', 'p1b-gate6-v43.py')) else None
audit = loadmod('audit', os.path.join(ROOT, 'tools', 'gate6-enemy-roi-audit.py'))
D = os.path.join(ROOT, 'shots', 'v43_p1b', 'gate6')
man = json.load(open(os.path.join(D, 'manifest.json'), encoding='utf-8')); S = {s['key']: s for s in man['shots']}


def relu8(a): return (a * 255).astype(np.uint8)


def enemy_rows(rec, img_path):
    a = np.asarray(Image.open(img_path).convert('RGB')).astype(np.float32) / 255.0
    orig = relu8(a); sim = ll.simulate(orig); Yo = ll.rel_lum(orig); Ys = ll.rel_lum(sim)
    pb = rec['rois']['player']['bbox']; pbox = [pb['x0'], pb['y0'], pb['x1'], pb['y1']]
    rows = []
    for e in rec['rois'].get('enemies', []):
        b = e['bbox']
        if b['x0'] < 6 or b['y0'] < 6 or b['x1'] > orig.shape[1] - 6 or b['y1'] > orig.shape[0] - 6: continue
        bb = [b['x0'], b['y0'], b['x1'], b['y1']]
        o = ll.subject_ground(Yo, ll.bd(b)); s = ll.subject_ground(Ys, ll.bd(b))
        an = audit.analyze('x', img_path, bb, [max(0, bb[0] - 160), max(0, bb[1] - 160), min(2560, bb[2] + 160), min(1600, bb[3] + 160)])
        # 遮挡/贴邻：与玩家 bbox（外扩 12px，覆盖白环外沿）重叠 或 与另一敌车 bbox 重叠
        ov_player = not (bb[2] < pbox[0] - 12 or bb[0] > pbox[2] + 12 or bb[3] < pbox[1] - 12 or bb[1] > pbox[3] + 12)
        rows.append({'type': e['type'], 'hp': e.get('hp'), 'bbox': [round(v, 1) for v in bb], 'orig': o['contrast_hi'], 'sim': s['contrast_hi'], 'origHiY': o['hiY'], 'origGroundY': o['groundY'], 'simHiY': s['hiY'], 'simGroundY': s['groundY'],
                     'fastMaskFrac': an['fastMaskFracInBbox'], 'bboxHiRgb': an['bboxHiRgb'], 'clusterOffset': an['offsetCenterClusterMinusBbox'], 'adjacentToPlayer': bool(ov_player),
                     'playerBbox': [round(pbox[0], 1), round(pbox[1], 1), round(pbox[2], 1), round(pbox[3], 1)]})
    return rows


out = {'schema': 'tincan-final-gate6-roi-recompute-v1', 'frames': {}, 'correctedGate': {}, 'verdicts': {}}
# 1) 对齐审计：各帧 scene.simT → sceneAfter.simT（=冻结时 S.t）
aud = {}
for k in ('g6_play_calm1', 'g6_play_calm2', 'g6_play_calm3', 'g6_play_calm4', 'g6x_play_calmA', 'g6x_play_calmB'):
    s = S[k]; aud[k] = {'sceneSimT': s['scene'].get('simT'), 'freezeSimT_sceneAfter': (s.get('sceneAfter') or {}).get('simT'), 'deltaSimT': round((s.get('sceneAfter') or {}).get('simT', 0) - s['scene'].get('simT', 0), 3)}
for k in ('g5_play_calm1', 'g5_play_calm2', 'g5_play_calm3'):
    p = os.path.join(ROOT, 'shots', 'v43_p1b', 'gate5', 'manifest.json')
    if os.path.exists(p):
        s = {x['key']: x for x in json.load(open(p, encoding='utf-8'))['shots']}.get(k)
        if s: aud[k] = {'sceneSimT': s['scene'].get('simT'), 'freezeSimT_sceneAfter': (s.get('sceneAfter') or {}).get('simT'), 'deltaSimT': round((s.get('sceneAfter') or {}).get('simT', 0) - s['scene'].get('simT', 0), 3)}
out['alignmentAudit'] = aud

# 2) 原子帧 & 旧帧的敌车分层结果
for k in ('g6x_play_calmA', 'g6x_play_calmB', 'g6_play_calm1', 'g6_play_calm2', 'g6_play_calm3', 'g6_play_calm4'):
    rec = S[k]; rows = enemy_rows(rec, os.path.join(D, rec['file']))
    pl = rec['rois']['player']; po = ll.subject_ground(ll.rel_lum(ll.load_rgb(os.path.join(D, rec['file']))), ll.bd(pl['bbox']))
    out['frames'][k] = {'file': rec['file'], 'sceneSimT': rec['scene'].get('simT'), 'freezeSimT': (rec.get('sceneAfter') or {}).get('simT'), 'hp': pl.get('hp'), 'inv': pl.get('inv'), 'playerOrig': po['contrast_hi'], 'enemies': rows,
                        'worstOrigInclOccl': min([r['orig'] for r in rows], default=None), 'worstSimInclOccl': min([r['sim'] for r in rows], default=None),
                        'worstOrigVisibleOnly': min([r['orig'] for r in rows if not r['adjacentToPlayer']], default=None), 'worstSimVisibleOnly': min([r['sim'] for r in rows if not r['adjacentToPlayer']], default=None)}

# 3) 修正后的熔炉 H 15 项（MAIN = g6x_play_calmA，与原始 calm1 完全同参数、平静、ROI 原子对齐）
MAIN = 'g6x_play_calmA'
recM = S[MAIN]; origM = ll.load_rgb(os.path.join(D, recM['file'])); simM = ll.simulate(origM)
PM = g6.measure_play(recM, origM, simM)
ALM = g6.measure_alerts(S['g6_alerts'], ll.load_rgb(os.path.join(D, S['g6_alerts']['file'])), ll.simulate(ll.load_rgb(os.path.join(D, S['g6_alerts']['file']))))
rowsM = out['frames'][MAIN]['enemies']
worstO = min([r['orig'] for r in rowsM], default=None); worstS = min([r['sim'] for r in rowsM], default=None)
ringsO = [r['orig']['contrast'] for r in ALM['rings'] if r.get('orig')]; ringsS = [r['sim']['contrast'] for r in ALM['rings'] if r.get('sim')]
sniO = [s['orig']['contrast'] for s in ALM['snipers'] if s.get('orig')]; sniS = [s['sim']['contrast'] for s in ALM['snipers'] if s.get('sim')]
G = [
    ('meanLstar_22_30', '画面平均 L* 22–30', PM['imageStats']['meanLstar'], 22.0, 30.0, 'range'),
    ('groundLstar_20_32', '地面 L*（玩家周边均值）20–32', PM['groundLstar']['orig'], 20.0, 32.0, 'range'),
    ('overexposed_lt_1pct', '过曝像素占比 <1%', PM['imageStats']['overexposed_frac_ge0.98'], 0.0, 0.01, 'range'),
    ('srgb_p99_lt_0_98', 'sRGB p99 <0.98', PM['imageStats']['sRGB_p99'], 0.0, 0.98, 'range'),
    ('player_orig_ge_4_5', '玩家 vs 局部地面（原图）≥4.5', PM['player']['orig']['contrast_hi'], 4.5, None, 'ge'),
    ('player_sim_ge_4_5', '玩家 vs 局部地面（模拟后）≥4.5', PM['player']['sim']['contrast_hi'], 4.5, None, 'ge'),
    ('enemy_orig_ge_3', '敌车最差（原图）≥3.0', worstO, 3.0, None, 'ge'),
    ('enemy_sim_ge_3', '敌车最差（模拟后）≥3.0', worstS, 3.0, None, 'ge'),
    ('hud_wave_orig_ge_7', 'HUD 正文 WAVE（原图）≥7', PM['hud']['waveText']['orig']['contrast'], 7.0, None, 'ge'),
    ('hud_wave_sim_ge_4_5', 'HUD 正文 WAVE（模拟后）≥4.5', PM['hud']['waveText']['sim']['contrast'], 4.5, None, 'ge'),
    ('hud_theme_sim_ge_3', 'HUD 主题行（模拟后）≥3.0', PM['hud']['themeLine']['sim']['contrast'], 3.0, None, 'ge'),
    ('rings_orig_ge_4_5', '出生预警环×2（原图）≥4.5', ringsO, 4.5, None, 'all_ge'),
    ('rings_sim_ge_3', '出生预警环×2（模拟后）≥3.0', ringsS, 3.0, None, 'all_ge'),
    ('sniper_orig_ge_4_5', '狙击瞄准线（原图）≥4.5', sniO, 4.5, None, 'all_ge'),
    ('sniper_sim_ge_3', '狙击瞄准线（模拟后）≥3.0', sniS, 3.0, None, 'all_ge'),
]
gate = []
for gid, item, val, lo, hi, kind in G:
    vs = val if isinstance(val, list) else [val]
    ok = all(v is not None for v in vs) and (all((lo <= v <= hi) for v in vs) if kind == 'range' else all(v >= lo for v in vs))
    gate.append({'id': gid, 'item': item, 'value': val, 'min': lo, 'max': hi, 'pass': bool(ok)})
pc = sum(1 for x in gate if x['pass'])
out['correctedGate'] = {'mainKey': MAIN, 'gate': gate, 'passCount': pc, 'total': 15, 'pass': pc == 15, 'playerSim': PM['player']['sim']['contrast_hi'], 'playerOrig': PM['player']['orig']['contrast_hi'], 'enemyOrig': worstO, 'enemySim': worstS,
                         'imageStats': PM['imageStats'], 'groundLstar': PM['groundLstar'], 'hud': {k: (v['orig']['contrast'], v['sim']['contrast']) for k, v in PM['hud'].items()}, 'rings': list(zip(ringsO, ringsS)), 'sniper': (sniO, sniS)}
out['verdicts'] = {'originalRun': '13/15 (g6_play_calm1: enemy_orig 1.69 / enemy_sim 1.23 — ROI 错位假 FAIL)', 'correctedRun': f'{pc}/15 (g6x_play_calmA, atomic ROI+freeze, same params as calm1)', 'atomicB_crosscheck': {'worstOrig': out['frames']['g6x_play_calmB']['worstOrigInclOccl'], 'worstSim': out['frames']['g6x_play_calmB']['worstSimInclOccl'], 'enemies': out['frames']['g6x_play_calmB']['enemies']}}
json.dump(out, open(os.path.join(ROOT, 'reports', 'v43_final_gate6_recompute.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

print('\n== alignment audit (scene.simT -> freeze simT) ==')
for k, v in aud.items(): print(' ', k, v)
print('\n== enemy per frame ==')
for k, f in out['frames'].items():
    print(' ', k, 'simT', f['sceneSimT'], '->', f['freezeSimT'], 'hp/inv', f['hp'], f['inv'], 'playerOrig', f['playerOrig'])
    for r in f['enemies']: print('     ', r['type'], 'bbox', r['bbox'], 'orig', r['orig'], 'sim', r['sim'], 'hiY', r['origHiY'], 'groundY', r['origGroundY'], 'fastFrac', r['fastMaskFrac'], 'adjacentPlayer', r['adjacentToPlayer'], 'clusterOffset', r['clusterOffset'])
    print('      worst incl-occl orig/sim', f['worstOrigInclOccl'], '/', f['worstSimInclOccl'], '| visible-only orig/sim', f['worstOrigVisibleOnly'], '/', f['worstSimVisibleOnly'])
print('\n== corrected gate (main =', MAIN, ') ==')
for x in gate: print(('PASS' if x['pass'] else 'FAIL'), x['id'], x['value'])
print('TOTAL', pc, '/ 15')
print('imageStats meanL', PM['imageStats']['meanLstar'], 'ground', PM['groundLstar']['orig'], 'over', PM['imageStats']['overexposed_frac_ge0.98'], 'p99', PM['imageStats']['sRGB_p99'], 'player', PM['player']['orig']['contrast_hi'], PM['player']['sim']['contrast_hi'])
print('hud', out['correctedGate']['hud'])
print('wrote reports/v43_final_gate6_recompute.json')
