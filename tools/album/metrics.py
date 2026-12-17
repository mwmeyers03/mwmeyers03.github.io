"""Match integrated loudness with constant gain, never dynamic processing."""
import json, subprocess as sp, re, math
from pathlib import Path
from scipy.io import wavfile
import numpy as np
from clips import SR,SAMPLES,encode,save,get_ffmpeg_exe
def loudness(x):
    p=sp.run([get_ffmpeg_exe(),'-hide_banner','-f','f32le','-ar',str(SR),'-ac','2','-i','pipe:0','-af','loudnorm=print_format=json','-f','null','-'],input=x.astype('<f4').tobytes(),capture_output=True,check=True)
    m=json.loads(re.search(r'{[^{}]*"input_i"[^{}]*}',p.stderr.decode()).group())
    return float(m['input_i']),float(m['input_tp'])
def features(x):
    # One-second RMS envelope, broad band levels, and stereo side energy.
    env=10*np.log10(1e-10+(x.reshape(-1,SR,2)**2).mean(axis=(1,2)))
    n=4096
    frames=x[:len(x)//n*n].reshape(-1,n,2)
    bins=np.fft.rfftfreq(n,1/SR)
    energy=(abs(np.fft.rfft(frames*np.hanning(n)[None,:,None],axis=1))**2).mean(axis=(0,2))
    bands=np.array([10*np.log10(1e-12+energy[(bins>=lo)&(bins<lo*2)].sum()) for lo in (32,64,128,256,512,1024,2048,4096,8192)])
    side=100*np.sum((x[:,0]-x[:,1])**2)/(2*np.sum(x**2))
    return env,bands,side
def metrics(id):
    path=Path('clips')/id
    x={key:np.fromfile(path/(key+'.f32'),dtype='<f4').reshape(2,SAMPLES).T.copy() for key in ['legacy','album']}
    sr,ref=wavfile.read(path/'reference.wav')
    assert sr==SR and len(ref)==SAMPLES
    x['reference']=ref.astype(np.float32)/32768
    for a in x.values():
        fade=np.linspace(0,1,882)[:,None]
        a[:882]*=fade;a[-882:]*=fade[::-1]
    meters={k:loudness(a) for k,a in x.items()}
    target=min(-20,math.floor(min(l-p-1.5 for l,p in meters.values())))
    for k,a in x.items():
        a*=10**((target-meters[k][0])/20)
        save(path/(k+'-matched.wav'),a)
        encode(path/(k+'-matched.wav'),path/(k+'.flac'))
        x[k]=wavfile.read(path/(k+'-matched.wav'))[1].astype(np.float32)/32768
    env,band,_=features(x['reference'])
    result={}
    for k,a in x.items():
        l,peak=loudness(a)
        assert abs(l-target)<.15 and peak< -1
        e,b,side=features(a)
        result[k]=dict(lufs=l,peak=peak,envelope=round(float(abs(e-env).mean()),2),spectrum=round(float(abs(b-band).mean()),2),side=round(float(side),2))
    levels=json.loads(Path('levels.json').read_text())[id]
    meta=json.loads((path/'meta.json').read_text())
    for k in ('legacy','album'):result[k]['level']=round(levels[k],2)
    print(id,result)
    return dict(id=id,stems=levels['stems'],**meta,metrics=result)
if __name__=='__main__':
    data=[metrics(id) for id in ['01','10']]
    Path('results.js').write_text('const AlbumTest='+json.dumps(data,indent=2)+';\n')
