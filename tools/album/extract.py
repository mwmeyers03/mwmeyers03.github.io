"""Extract licensed AlbumDB audio locally. Do not commit the working directory."""
from pathlib import Path
import hashlib, io, zipfile, wave, sys, json
from concurrent.futures import ThreadPoolExecutor
ROOT=Path('pcm')
def key(path):
    p=Path(path)
    if len(p.parts)!=3 or not path.startswith('stems_') or not path.endswith('.wav') or p.name.startswith('.'):
        return
    return p.parent.name[:2]+'_'+p.stem
def write_pcm(tag,name,data):
    out=ROOT/tag/(name+'.pcm')
    out.parent.mkdir(exist_ok=True,parents=True)
    with wave.open(io.BytesIO(data)) as f:
        assert f.getframerate()==44100 and f.getsampwidth()==2 and f.getnchannels() in (1,2)
        raw=f.readframes(f.getnframes())
        tmp=out.with_suffix('.tmp')
        tmp.write_bytes(bytes([f.getnchannels()])+raw)
        tmp.replace(out)
def verify():
    for f in json.load(open('album.json'))['files']:
        name=f['key']
        if name not in ['stems_raw.zip','stems_mixed_dry.zip','masters_stereo.zip']:continue
        with open(name,'rb') as fp:
            assert 'md5:'+hashlib.file_digest(fp,'md5').hexdigest()==f['checksum'],name
def unpack(tag):
    count=0
    with zipfile.ZipFile('stems_'+tag+'.zip') as z:
        for p in z.namelist():
            k=key(p)
            if k:
                write_pcm(tag,k,z.read(p));count+=1
    assert count==272
if __name__=='__main__':
    verify()
    with ThreadPoolExecutor(2) as pool:
        list(pool.map(unpack,['raw','mixed_dry']))
