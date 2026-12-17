"""Build two listening excerpts from raw tracks, independent of the trained model."""
from pathlib import Path
import json,zipfile,io,wave,subprocess as sp
import numpy as np
from imageio_ffmpeg import get_ffmpeg_exe
SR=44100
DURATION=20
SAMPLES=SR*DURATION
LABELS={'01':['Kick','Kit','Bass','Guitars','Lead guitar','Keys','Backing','Lead vox'],
        '10':['Bass','Acoustic L','Acoustic R','Electric','Cello','Viola','Violins','Lead vox']}
def group(song,s):
    if song=='01':
        if s.startswith('drums'):return 0 if 'kick' in s else 1
        if s.startswith('bass'):return 2
        if s.startswith('guitar'):return 4 if 'lead' in s else 3
        if s.startswith('keys'):return 5
        if s.startswith('vox'):return 6 if 'back' in s else 7
    else:
        if s.startswith('bass'):return 0
        if 'acoustic' in s:return 2 if s.endswith('_r') else 1
        if 'electric' in s:return 3
        if s=='cello':return 4
        if s=='viola':return 5
        if s.startswith('violin'):return 6
        if s.startswith('vox'):return 7
    raise ValueError(s)
def save(path,x):
    with wave.open(str(path),'wb')as f:
        f.setparams((1 if x.ndim==1 else 2,2,SR,0,'NONE','not compressed'))
        f.writeframes(np.clip(np.round(x*32768),-32768,32767).astype('<i2').tobytes())
def encode(src,dest):
    sp.run([get_ffmpeg_exe(),'-loglevel','error','-y','-i',str(src),'-c:a','flac',str(dest)],check=True)
def prepare(song):
    out=Path('clips')/song;out.mkdir(exist_ok=True,parents=True)
    tracks=sorted(Path('pcm/raw').glob(song+'_*.pcm'))
    assert len(tracks)==(24 if song=='01' else 13)
    with zipfile.ZipFile('masters_stereo.zip')as z:
        name=next(n for n in z.namelist() if '/'+song+' - ' in n)
        with wave.open(io.BytesIO(z.read(name)))as f:
            assert f.getsampwidth()==2 and f.getframerate()==SR and f.getnchannels()==2
            ref=np.frombuffer(f.readframes(f.getnframes()),dtype='<i2').reshape(-1,2).astype(np.float32)/32768
    n=len(ref)
    sums=np.zeros((8,n),dtype=np.float32)
    for file in tracks:
        nc=file.read_bytes()[0]
        x=np.fromfile(file,dtype='<i2',offset=1).reshape(-1,nc)
        assert abs(len(x)-n)<4410
        length=min(len(x),n)
        sums[group(song,file.stem[3:]),:length]+=x[:length].mean(axis=1,dtype=np.float32)/32768
    # Use the busiest 20 seconds by sum of log energies across RAW groups.
    # Neither reference levels nor model output influence the start time.
    seconds=n//SR
    energy=np.mean(sums[:,:seconds*SR].reshape(8,seconds,SR)**2,axis=2)
    start=int(np.argmax([np.sum(np.log(1e-8+energy[:,k:k+DURATION].mean(axis=1))) for k in range(seconds-DURATION+1)]))
    sl=slice(start*SR,start*SR+SAMPLES)
    save(out/'reference.wav',ref[sl])
    peaks=[]
    for i,x in enumerate(sums[:,sl]):
        peak=float(np.abs(x).max());peaks.append(round(peak,5))
        save(out/f'{i}.wav',x*.5/max(peak,.0001))
        encode(out/f'{i}.wav',out/f'{i}.flac')
    meta={'start':start,'length':DURATION,'name':Path(name).stem[5:],'groups':LABELS[song],'rawPeaks':peaks}
    print(song,meta)
    (out/'meta.json').write_text(json.dumps(meta))
if __name__=='__main__':
    for song in LABELS:prepare(song)
