#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v44 QA — ruins warm/cool gate evaluator (锈笔 V44_ART_REVIEW_03 D-ID + C + B).

Reads paired normal-color screenshots and QA-only material-ID masks captured at the SAME frozen
state by tools/v44-qa-idmask.mjs. Uses the unchanged HSV/ROI functions from tools/v44-qa-warm.py.
Historical tools/reports are not modified.

ID mask RGB convention (QA-only):
  black (0,0,0)     ID0 ground/background/non-wall
  red   (255,0,0)   ID1 warm brick wall family Wbrick
  green (0,255,0)   ID2 cold stabilizer family Wcool (incl. original steel glass/steel-glow)
  blue  (0,0,230)   ID3 units/bullets/telegraph/FX/decals/other -> excluded, occludes wall
"""
import argparse, hashlib, importlib.util, json, os
from datetime import datetime, timezone
import numpy as np
from PIL import Image
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'))
spec=importlib.util.spec_from_file_location('v44warmbase',os.path.join(ROOT,'tools','v44-qa-warm.py')); wb=importlib.util.module_from_spec(spec); spec.loader.exec_module(wb)
def sha(p): return hashlib.sha256(open(p,'rb').read()).hexdigest()
# v43 same-frame reference (original gate6 ruins a/b at ff240) from signed ruling §2.4
V43_REF={'a':{'warm_bright_fraction':0.18619},'b':{'warm_bright_fraction':0.18613}}
def analyze(ip,np_,frame):
    im=Image.open(np_).convert('RGB'); imid=Image.open(ip).convert('RGB'); W,H=im.size
    if imid.size!=(W,H) or [W,H]!=[2560,1600]: raise ValueError('size mismatch / not native 2560x1600')
    rgb=np.asarray(im,dtype=np.uint8); ids=np.asarray(imid,dtype=np.uint8)
    h,s,v=wb.hsv_warm(rgb); roi,_=wb.roi_mask(W,H); N=int(roi.sum())
    cool=(h>=170)&(h<=260)&(s>=0.10)&(v>=0.15)
    gray=(s<0.15)&(v>=0.25)
    warm=(h>=0.0)&(h<=50.0)&(s>=0.25)&(v>=0.15)
    wb_bright=warm&(v>=0.40)
    def frac(mask): return float((roi&mask).sum())/N
    R,G,B=ids[...,0],ids[...,1],ids[...,2]
    id0=(R<8)&(G<8)&(B<8); id1=(R>240)&(G<12)&(B<12); id2=(G>240)&(R<12)&(B<12); id3=(R<12)&(G<12)&(B>180)
    known=id0|id1|id2|id3; other=int((roi&~known).sum())
    Bf=int((roi&id1).sum()); Cf=int((roi&id2).sum()); Wf=Bf+Cf; n0=int((roi&id0).sum()); n3=int((roi&id3).sum())
    cold=(Cf/Wf) if Wf else None; brick=(Bf/Wf) if Wf else None
    ref=V43_REF.get(frame,{}).get('warm_bright_fraction')
    b_abs=frac(wb_bright); b_drop=(1.0-b_abs/ref) if ref else None
    per_frame={
      'D-ID':{'Wbrick_pixels':Bf,'Wcool_pixels':Cf,'wall_pixels':Wf,'ground_pixels':n0,'excluded_other_pixels':n3,'unknown_id_pixels':other,'valid_frame':Wf>0 and other==0,'cold_share':cold,'brick_share':brick,'threshold_cold_min':0.25,'target_cold_aim':0.30,'pass_DID':bool(cold is not None and other==0 and cold>=0.25)},
      'C':{'cool_chroma_pixels':int((roi&cool).sum()),'cool_chroma_fraction':frac(cool),'cool_chroma_percent_roi':round(100*frac(cool),4),'threshold_cool_chroma_min':0.008,'pass_cool_chroma':frac(cool)>=0.008,'neutral_gray_pixels':int((roi&gray).sum()),'neutral_gray_fraction':frac(gray),'neutral_gray_percent_roi':round(100*frac(gray),4),'threshold_neutral_gray_min':0.005,'pass_neutral_gray':frac(gray)>=0.005},
      'B':{'warm_bright_pixels':int((roi&wb_bright).sum()),'warm_bright_fraction':b_abs,'warm_bright_percent_roi':round(100*b_abs,4),'v43_same_frame_reference_fraction':ref,'relative_drop_vs_v43':b_drop,'threshold_abs_max':0.1670,'threshold_rel_drop_min':0.10,'tolerance_fraction':0.0005,'pass_B':bool(b_abs<=0.1670 and (ref is None or b_abs<=ref+0.0005) and (ref is None or b_abs<=ref*0.90+0.0005))},
    }
    per_frame['auto_pass_necessary']=bool(per_frame['D-ID']['pass_DID'] and per_frame['C']['pass_cool_chroma'] and per_frame['C']['pass_neutral_gray'] and per_frame['B']['pass_B'])
    out={'frame':frame,'normal':{'file':os.path.relpath(os.path.abspath(np_),ROOT).replace('\\','/'),'sha256':sha(np_),'bytes':os.path.getsize(np_)},'idmask':{'file':os.path.relpath(os.path.abspath(ip),ROOT).replace('\\','/'),'sha256':sha(ip),'bytes':os.path.getsize(ip)},'roi_pixels':N,'metrics':per_frame}
    full={'0':int(id0.sum()),'1':int(id1.sum()),'2':int(id2.sum()),'3':int(id3.sum()),'other':int((~known).sum())}
    return out,full
def main():
    ap=argparse.ArgumentParser(); ap.add_argument('--normal',action='append',required=True); ap.add_argument('--id',action='append',required=True); ap.add_argument('--out-json',default='reports/v44/qa/ruins_warm_gate_v1.json'); ap.add_argument('--tag',default='v43_baseline'); ap.add_argument('--candidate-sha',default=''); ap.add_argument('--capture-meta',default=''); a=ap.parse_args()
    if len(a.normal)!=len(a.id): ap.error('same number of --normal and --id required')
    recs=[]; fulls=[]
    for i,(n,idp) in enumerate(zip(a.normal,a.id)):
        rr,ff=analyze(idp,n,'a' if i==0 else 'b'); recs.append(rr); fulls.append(ff)
    def agg(key,sub=None):
        vals=[]
        for r in recs:
            x=r['metrics'][key]; v=x if sub is None else x[sub]; 
            if isinstance(v,bool) or v is None: continue
            vals.append(v)
        return {'n':len(vals),'mean':float(np.mean(vals)) if vals else None,'min':min(vals) if vals else None,'max':max(vals) if vals else None}
    summary={
      'D-ID_cold_share':agg('D-ID','cold_share'),'D-ID_brick_share':agg('D-ID','brick_share'),
      'D-ID_all_frames_pass':all(r['metrics']['D-ID']['pass_DID'] for r in recs),
      'D-ID_worst_cold_share':min(r['metrics']['D-ID']['cold_share'] for r in recs),
      'C_cool_chroma_fraction':agg('C','cool_chroma_fraction'),'C_neutral_gray_fraction':agg('C','neutral_gray_fraction'),'C_all_frames_pass':all(r['metrics']['C']['pass_cool_chroma'] and r['metrics']['C']['pass_neutral_gray'] for r in recs),
      'B_warm_bright_fraction':agg('B','warm_bright_fraction'),'B_relative_drop':agg('B','relative_drop_vs_v43'),'B_all_frames_pass':all(r['metrics']['B']['pass_B'] for r in recs),
    }
    summary['all_frames_auto_pass']=all(r['metrics']['auto_pass_necessary'] for r in recs)
    report={'schema':'tincan-v44-ruins-warm-gate-v1','generatedAt':datetime.now(timezone.utc).isoformat(timespec='seconds'),'tag':a.tag,'tool':'tools/v44-qa-warm-idmask.py','toolSha256':sha(os.path.abspath(__file__)),'baseWarmToolSha256':sha(os.path.join(ROOT,'tools','v44-qa-warm.py')),'idCaptureTool':'tools/v44-qa-idmask.mjs','idCaptureToolSha256':sha(os.path.join(ROOT,'tools','v44-qa-idmask.mjs')),'candidateNormalSha256':a.candidate_sha or (recs[0]['normal']['sha256'] if len(set(r['normal']['sha256'] for r in recs))==1 else 'per-frame'),'authority':'docs/V44_ART_REVIEW_03_RUINS_WARM_METRIC.md','captureMeta':os.path.relpath(os.path.abspath(a.capture_meta),ROOT).replace('\\','/') if a.capture_meta else None,'status':'AUTO METRICS ONLY — 100% art review still mandatory; not a substitute for 锈笔 sign-off','rules':{'D-ID':'cold_share_f = |ROI∩Wcool| / (|ROI∩Wbrick|+|ROI∩Wcool|) >= 0.25 every valid calm frame; aim >=0.30; Wbrick+Wcool only, ground/other excluded from denominator','C':'cool chroma H[170,260],S>=.10,V>=.15 >=0.0080 ROI AND neutral gray S<.15,V>=.25 >=0.0050 ROI; both independently each frame; may overlap, not additive','B':'warm bright H[0,50],S>=.25,V>=.15,V>=.40 <=0.1670 ROI AND >=10% relative drop vs v43 same frame (tolerance 0.0005) AND not above v43+tol','valid':'exact ruins wave17 2560x1600 q2 H ff240 calm frozen state; QA-only ID buffer no lighting/post; normal before/after identical','v43Refs':V43_REF},'summary':summary,'results':recs,'idFullFrameCounts':fulls}
    out=os.path.join(ROOT,a.out_json) if not os.path.isabs(a.out_json) else a.out_json; os.makedirs(os.path.dirname(out),exist_ok=True); open(out,'w',encoding='utf-8').write(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    for r,ff in zip(recs,fulls):
        m=r['metrics']; print(r['frame'],'D-ID brick/cool px',m['D-ID']['Wbrick_pixels'],m['D-ID']['Wcool_pixels'],'cold_share',m['D-ID']['cold_share'],'pass',m['D-ID']['pass_DID']); print('   C cool%% %.4f gray%% %.4f pass %s/%s'%(m['C']['cool_chroma_percent_roi'],m['C']['neutral_gray_percent_roi'],m['C']['pass_cool_chroma'],m['C']['pass_neutral_gray'])); print('   B warm_bright%% %.4f ref %.4f rel_drop %.4f pass %s'%(m['B']['warm_bright_percent_roi'],m['B']['v43_same_frame_reference_fraction']*100,m['B']['relative_drop_vs_v43'],m['B']['pass_B'])); print('   id fullframe',ff)
    print('summary',json.dumps(summary,ensure_ascii=False)); print('wrote',out)
if __name__=='__main__': main()
