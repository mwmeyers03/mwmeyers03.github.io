"""Fit AlbumDB only. No demo signals or evaluation songs enter either forest."""
from pathlib import Path
import json, sys, collections
import numpy as np
from sklearn.ensemble import ExtraTreesClassifier, ExtraTreesRegressor

HOLDOUT={'01','10'}
NAMES=['Kick','Snare','Cymbals / percussion','Bass','Keys','Guitar','Strings','Lead instrument','Lead vocal','Other','Backing vocal']
def instrument(key):
    k=key[3:]
    if k.startswith('vox'):return 10 if 'back' in k or 'double' in k else 8
    if k.startswith('bass'):return 3
    if k.startswith('drums'):
        return 0 if 'kick' in k else 1 if 'snare' in k or 'rim' in k else 2
    if k.startswith('perc'):return 2
    if k.startswith(('guitar','ukelele','keys')):
        if 'solo' in k or 'lead' in k:return 7
        return 4 if 'keys' in k else 5
    if k.startswith(('cello','violin','viola')):return 6
    return 9

def load():
    files=sorted(Path('features').glob('*.json'))
    return [d for p in files if p.name[:2] not in HOLDOUT for d in json.loads(p.read_text())]

def pack(model,is_class):
    result=[]
    for est in model.estimators_:
        t=est.tree_
        nodes=[]
        for i,j in enumerate(t.feature):
            if j>=0:
                # Preorder ensures the left child always follows its parent.
                assert t.children_left[i]==i+1
                nodes.append([int(j),round(float(t.threshold[i]),7),int(t.children_right[i])])
            else:
                values=t.value[i].flatten()
                if is_class:
                    votes=np.zeros(len(NAMES));votes[model.classes_]=values/values.sum()
                    values=votes
                nodes.append([-1,*[float(round(v,5)) for v in values]])
        result.append(nodes)
    return result

def train(rows):
    counts=collections.Counter(d['key'] for d in rows)
    y=[instrument(d['key']) for d in rows]
    x=[d['x']['vector'] for d in rows]
    # Keep long, always-active parts from dominating short fills.
    w=np.array([1/np.sqrt(counts[d['key']]) for d in rows])
    songs=sorted({k[:2] for k in counts})
    anchors={song:np.median([r['y']['level'] for r in rows if r['key'][:2]==song and r['k']==-1]) for song in songs}
    targets=[]
    for d in rows:
        a,b=d['x'],d['y']
        level=np.clip(b['level']-anchors[d['key'][:2]]-25,-37,-15)
        # Broad spectral tilt and change in crest, not inferred console knob positions.
        tilt=np.clip(np.subtract(b['tone'],a['tone']),-7,7)
        tilt=np.where(np.array(a['tone'])< -36,0,tilt)
        dynamics=np.clip(a['crest']-b['crest'],-4,8)
        targets.append([level,*tilt,dynamics])
    clf=ExtraTreesClassifier(n_estimators=56,min_samples_leaf=3,max_depth=16,max_features=.48,random_state=731,n_jobs=3)
    clf.fit(x,y,sample_weight=w)
    reg=ExtraTreesRegressor(n_estimators=48,min_samples_leaf=5,max_features=.86,max_depth=13,random_state=732,n_jobs=3)
    reg.fit(np.column_stack((x,np.eye(len(NAMES))[y])),targets,sample_weight=w)
    # Infer a robust typical pan distance by instrument from dry stereo power.
    # The original left/right sign is arbitrary for a different song.
    distances=collections.defaultdict(list)
    for key in counts:
        src=Path('pcm/mixed_dry')/(key+'.pcm')
        with src.open('rb') as fp:
            if fp.read(1)!=b'\x02':continue
        x=np.memmap(src,dtype='<i2',offset=1,mode='r').reshape(-1,2)[::64]
        l,r=np.sqrt((x.astype(float)**2).mean(axis=0))
        if max(l,r)>1:
            distances[instrument(key)].append(abs(4*np.arctan2(r,l)/np.pi-1))
    pans=[round(100*float(np.mean(distances[i]))) if distances[i] else 0 for i in range(len(NAMES))]
    return dict(names=NAMES,pan=pans,trainSongs=songs,stems=len(counts),windows=sum(d['k']!=-1 for d in rows),
                aggregates=sum(d['k']==-1 for d in rows),classifier=pack(clf,True),regressor=pack(reg,False))

if __name__=='__main__':
    rows=load()
    if '--preview' not in sys.argv:
        assert {p.stem[:2] for p in Path('features').glob('*.json')}=={f'{i:02}' for i in range(1,11)}
        assert len(list(Path('features').glob('*.json')))==272
    model=train(rows)
    print({k:v for k,v in model.items() if k not in ('classifier','regressor')})
    Path('album-model.js').write_text('// AlbumDB 19683001, CC BY 4.0. See album/README.md.\nconst AlbumModel='+json.dumps(model,separators=(',',':'))+';\n')
