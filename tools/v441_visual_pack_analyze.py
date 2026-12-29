#!/usr/bin/env python3
# v44.1 integrated visual pack: crop full screenshots at 100%/200%, compute controlled ON vs OFF diffs, write manifest.
import os, json, hashlib, sys
from PIL import Image
import numpy as np
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'))
PACK=os.path.join(ROOT,'reports','v441','integration','visual_pack_v1')
FULL=os.path.join(PACK,'full'); C100=os.path.join(PACK,'crop100'); C200=os.path.join(PACK,'crop200')
os.makedirs(C100,exist_ok=True); os.makedirs(C200,exist_ok=True)
BOX=(900,850,2100,1580)  # action area around player, fast/heavy, muzzle/explosion, trail and tread path
def sha(p): return hashlib.sha256(open(p,'rb').read()).hexdigest().upper()
imgs={}
for name in sorted(os.listdir(FULL)):
    if not name.endswith('.png'): continue
    p=os.path.join(FULL,name); im=Image.open(p).convert('RGBA'); assert im.size==(2560,1600),(name,im.size)
    crop=im.crop(BOX); p1=os.path.join(C100,name); crop.save(p1,format='PNG')
    c2=crop.resize((crop.width*2,crop.height*2),Image.Resampling.NEAREST); p2=os.path.join(C200,name); c2.save(p2,format='PNG')
    imgs[name[:-4]]={'full':{'path':os.path.relpath(p,ROOT).replace('\\','/'),'bytes':os.path.getsize(p),'sha256':sha(p),'width':im.width,'height':im.height},'crop100':{'path':os.path.relpath(p1,ROOT).replace('\\','/'),'bytes':os.path.getsize(p1),'sha256':sha(p1),'width':crop.width,'height':crop.height,'box':BOX},'crop200':{'path':os.path.relpath(p2,ROOT).replace('\\','/'),'bytes':os.path.getsize(p2),'sha256':sha(p2),'width':c2.width,'height':c2.height,'box':BOX,'resample':'NEAREST'}}
raw=json.load(open(os.path.join(PACK,'capture_raw.json'),encoding='utf-8'))
def a(name): return np.asarray(Image.open(imgs[name]['full']['path']).convert('RGB'),dtype=np.int16)
def diffstats(on,off):
    A=a(on); B=a(off); D=A-B; M=np.max(np.abs(D),axis=2); ys,xs=np.nonzero(M>0)
    bbox=[int(xs.min()),int(ys.min()),int(xs.max())+1,int(ys.max())+1] if len(xs) else None
    sel=M>0; vals=D[sel]
    signed=[float(vals[:,c].mean()) if vals.shape[0] else 0.0 for c in range(3)]
    return {'on':on,'off':off,'diff_px_gt0':int((M>0).sum()),'diff_px_gt1':int((M>1).sum()),'diff_px_gt2':int((M>2).sum()),'diff_px_gt8':int((M>8).sum()),'diff_px_gt16':int((M>16).sum()),'max_abs_channel_diff':int(M.max()),'diff_bbox_xyxy':bbox,'signed_mean_rgb_over_gt0':signed,'total_pixels':int(M.size)}
analysis={'schema':'tincan-v441-integration-visual-pack-analysis-v1','crop_box_xyxy':BOX,'note':'Full images are 2560x1600 PNG from the controlled QA fixture. diff is |on-off| per RGB channel on full frame. No independent QA/art sign implied.','ablations':{},'image_sets':{}}
for tn in ('furnace','sandstone'):
    st=raw['themes'][tn]['states']; res={}
    for sn in ('muzzle_only','damage_only','dash_only','tread_only','all_on','published_v4401'):
        res[sn]=diffstats(f'{tn}_{sn}',f'{tn}_all_off')
    analysis['ablations'][tn]=res
for k,v in imgs.items(): analysis['image_sets'][k]=v
json.dump(analysis,open(os.path.join(PACK,'roi_diff_stats.json'),'w',encoding='utf-8'),indent=1,ensure_ascii=False)
print('crops',len(imgs),'box',BOX)
for tn,r in analysis['ablations'].items():
    print(tn)
    for sn,v in r.items(): print(' ',sn,'gt0',v['diff_px_gt0'],'gt2',v['diff_px_gt2'],'gt8',v['diff_px_gt8'],'gt16',v['diff_px_gt16'],'max',v['max_abs_channel_diff'],'bbox',v['diff_bbox_xyxy'],'signed',[round(x,3) for x in v['signed_mean_rgb_over_gt0']])
# Manifest compact: every full/crop is present with size/hash; raw state activity and diff stats referenced.
manifest={'schema':'tincan-v441-integration-visual-pack-manifest-v1','candidate':raw['candidate'],'method':raw['note'],'crop_box_xyxy':BOX,'capturedAt':raw['generatedAt'],'files':imgs,'states':{},'analysis':{'path':'reports/v441/integration/visual_pack_v1/roi_diff_stats.json','sha256':sha(os.path.join(PACK,'roi_diff_stats.json'))},'raw':{'path':'reports/v441/integration/visual_pack_v1/capture_raw.json','sha256':sha(os.path.join(PACK,'capture_raw.json'))}}
for tn,tr in raw['themes'].items():
    manifest['states'][tn]={}
    for sn,s in tr['states'].items():
        r=s['row']; manifest['states'][tn][sn]={'kind':s['kind'],'flags':s.get('flags'),'errors':len(s['errors']),'warns':len(s['warns']),'i':r['i'],'calls':r['calls'],'tris':r['tris'],'programs':r['programs'],'textures':r['textures'],'geometries':r['geometries'],'muzzlesActive':r['muzzlesActive'],'dmg':r['dmg'],'dash':r['dash'],'tread':r['tread'],'trail':r['trail'],'counts':r['counts']}
json.dump(manifest,open(os.path.join(PACK,'visual_pack_manifest.json'),'w',encoding='utf-8'),indent=1,ensure_ascii=False)
print('manifest sha',sha(os.path.join(PACK,'visual_pack_manifest.json')),'stats sha',sha(os.path.join(PACK,'roi_diff_stats.json')))
