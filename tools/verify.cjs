// Run from the repository root with Node 22 or later.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const {resolve, dirname, relative} = require('node:path');
const read = path=>fs.readFileSync(path,'utf8');
const load = (file,expr)=>vm.runInNewContext(read(file)+';'+expr);
const boards = load('pcb-data.js','mixerBoards');
const [projects,papers] = load('projects.js','[projects,library]');
const notes = load('notes-map.js','noteIndex');
const [titles,rows] = vm.runInNewContext(read('discovery.js').split('// A single index')[0]+';[noteTitles,timingRows]');
const files = new Set(fs.readdirSync('.',{recursive:true}).map(p=>p.replaceAll('\\','/')));
const assets=new Set();
function check(source,href){
    if (/^(?:#|https?:|mailto:|data:)/.test(href))return;
    const file=relative('.',resolve(dirname(source),href.split(/[?#]/)[0])).replaceAll('\\','/');
    assert(files.has(file),source+' links to missing or mis-cased '+file);
    assets.add(file);
}
for (const file of files) {
    if(!/^[^.].*\.html$/.test(file))continue;
    assets.add(file);
    assert(read(file).includes('navigation.js'),file+' missing directory');
    for(const [,ref] of read(file).matchAll(/(?:src|href)="([^"]+)"/g))check(file,ref);
}
for (const project of projects){
    for(const [,path] of project.links)check('index.html',path.startsWith('./')||path.startsWith('https:')?path:'assets/evidence/'+path);
    for(const [image] of project.media)if(!image.startsWith('@'))check('index.html','assets/evidence/'+image);
    check('index.html','notes/'+project.id+'.html');
}
assert.deepEqual(JSON.parse(read('projects/projects.json')).map(p=>p.id),Array.from(projects,p=>p.id));
for(const [id] of papers){
    check('index.html','notes/'+notes[id]+'.html');
    check('index.html','assets/evidence/'+id+'.pdf');
    assert.equal(read('assets/evidence/'+id+'.pdf').slice(0,5),'%PDF-');
}
for(const [id] of titles)check('index.html','notes/'+id+'.html');
for (const [id,expected] of Object.entries({analog:[235,1392,277],adc:[106,694,133],dsp:[46,467,91],power:[42,180,180],main:[261,1670,284],usb:[46,465,93]})){
    const b=boards[id];
    assert.deepEqual([Object.keys(b.parts).length,b.tracks.length,b.vias.length],expected);
    for(const [n,x,y,u,v,width,side] of b.tracks){
        assert(b.nets[n] && width>0 && ['F.Cu','B.Cu'].includes(side));
        assert(Math.max(Math.abs(x),Math.abs(u))<=b.w/2 && Math.max(Math.abs(y),Math.abs(v))<=b.h/2);
    }
    for(const layer of ['In1.Cu','In2.Cu'])assert(b.planes.some(([s])=>s===layer));
}
const paths=vm.runInNewContext(read('pcb-data.js')+'\n'+read('mixer/routes.js')+';MixerPath');
function checkPath(ch,out,mode,count){
    const stages=paths.route(ch,out,mode);
    assert.equal(stages.length,count);
    let previous;
    for(const stage of stages){
        assert(stage.lines.length);
        if(previous)assert.equal(previous,stage.lines[0].a.key);
        previous=stage.lines.at(-1).b.key;
        for(const edge of [stage.lines,...stage.other].flat()){
            const {kind,a,b,points}=edge;
            assert.notEqual(kind,'zone',a.key+' to '+b.key);
            if(kind==='track'){
                assert.equal(a.net,b.net);
                assert(points.length>1&&points.flat().every(Number.isFinite));
            }else if(kind==='device')assert.equal(a.ref,b.ref);
            else if(kind==='ribbon'||kind==='header')assert.equal(a.pad,b.pad);
        }
    }
    if(mode==='audio'){
        assert.equal(stages[2].lines[0].a.label,'AIN_'+ch);
        const jack={'hp-left':'J2.3','hp-right':'J2.4',left:'J1.4',right:'J21.4'}[out];
        assert.equal(previous,'A.'+jack);
    }
}
for(let ch=1;ch<=8;ch++){
    for(const out of ['left','right','hp-left','hp-right'])checkPath(ch,out,'audio',10);
    checkPath(ch,'left','power',4);
    if(ch<=4)checkPath(ch,'left','phantom',5);
}
console.log('32 audio routes, 8 preamp feeds and 4 phantom feeds verified.');
function ribbon(id,ref){
    const board=boards[id];
    return Object.fromEntries(board.parts[ref].pads.map(p=>[p[5],board.nets[p[4]]]));
}
const pins=ribbon('analog','J11');
assert.equal(Object.keys(pins).length,20);
assert.deepEqual(pins,ribbon('adc','J1'));
for(const [path,ids] of Object.entries({
    coursework:['vision','radio','analog','mips','embedded','logic','learning','saw','field'],
    rf:['waveguide','link','method'],mixer:['build','connections','listen','strips','bounce','lcd','rocker','hardware','lift','assembled','exploded','touch'],cad:['panel-tab','fin-tab','method']
})){
    const html=read(path+'/index.html');
    assert(read('index.html').includes('href="'+path+'/index.html"'));
    for(const id of ids)assert(html.includes('id="'+id+'"'),path+' missing #'+id);
}
const cad=load('cad/profiles.js','profiles');
for(const [key,h,w] of [['b7',12,0],['b8',12,0],['b9',15,0],['t2',1,4],['t3',10,4]]){
    const {holes,windows}=cad[key];
    assert.equal(holes.length,h);assert.equal(windows.length,w);
    for(const [x,y,r] of holes)assert(x>r&&y>r&&x+r<440&&y+r<207);
    for(const [x,y,a,b] of windows)assert(x>0&&y>0&&x+a<440&&y+b<207);
}
assert.equal(cad.t3.holes.filter(h=>cad.b9.holes.some(p=>h.join()===p.join())).length,4);
function outlineArea(points){
    return Math.abs(points.reduce((sum,[x,y],i)=>{
        const [a,b]=points[(i+1)%points.length];return sum+x*b-y*a;
    },0)/2);
}
assert.equal((100*(1-outlineArea(cad.sep)/outlineArea(cad.aug))).toFixed(1),'49.4');
for(const f of [cad.aug,cad.sep]){
    const tab=f.filter(([,y])=>y===0);
    assert.equal(Math.abs(tab[0][0]-tab[1][0]),152.4);
}
const audio=load('mixer/audio.js','MixerAudio');
const demo=audio.stems({createBuffer(n,length,rate){
    assert.equal(n,1);assert.equal(length/rate,audio.period);
    const data=new Float32Array(length);
    return {length,sampleRate:rate,getChannelData:()=>data};
}});
assert.equal(demo.length,8);
for(const buffer of demo){
    const data=buffer.getChannelData(0);
    const peak=data.reduce((p,x)=>Math.max(p,Math.abs(x)),0);
    assert(Math.abs(peak-.54)<.00001);
}
console.log('Five CAD panels, two fin profiles and eight audio buffers verified.');
const [ai,model,clips]=vm.runInNewContext(['spectrum','album-model','automix','album/results'].map(f=>read('mixer/'+f+'.js')).join('\n')+';[AutoMix,AlbumModel,AlbumTest]',{Math});
assert.deepEqual([...model.trainSongs],['02','03','04','05','06','07','08','09']);
assert.equal(model.stems,235);assert.equal(model.windows,2223);
assert.equal(model.classifier.length,56);assert.equal(model.regressor.length,48);
assert.deepEqual(Array.from(clips,c=>c.id),['01','10']);
for(const clip of clips){
    assert(!model.trainSongs.includes(clip.id));
    const levels=Object.values(clip.metrics).map(x=>x.lufs);
    assert(Math.max(...levels)-Math.min(...levels)<.2);
    for(const id of [0,1,2,3,4,5,6,7,'legacy','album','reference']){
        const name='mixer/album/'+clip.id+'/'+id+'.flac';
        assert.equal(fs.readFileSync(name).toString('ascii',0,4),'fLaC');
    }
}
const predict=ai.predict,features=demo.map(b=>ai.measure(b));
const states=demo.map((_,i)=>audio.blank(i)),locks=states.map(()=>false),auto=states.map(()=>-1);
const balanced=ai.recommend(features,auto,'Balanced',states,locks);
for(const [i,m] of features.entries()){
    // The synthetic demo is never used during training. Check level invariance.
    assert.equal(predict(m,i).role,i);
    const x=demo[i].getChannelData(0).map(t=>t*.5);
    const quieter=ai.measure({...demo[i],getChannelData:()=>x});
    assert(Math.abs(m.rms-quieter.rms-6.0206)<.01);
    assert.equal(predict(quieter).role,predict(m).role);
}
for(const genre of Object.keys(ai.genres)){
    const plan=ai.recommend(features,auto,genre,states,locks);
    for(const {changes:c} of plan){
        assert(Number.isFinite(c.pan)&&Math.abs(c.pan)<=100);
        assert(c.db>=-45&&c.db<=6&&c.comp>=0&&c.comp<=100&&c.echo>=0&&c.echo<=75);
        assert([c.low,c.mid,c.high].every(v=>Math.abs(v)<=5));
    }
    if(genre!=='Balanced')assert.notDeepEqual(plan,balanced);
}
assert.equal(ai.measure({length:44100,sampleRate:44100,getChannelData:()=>new Float32Array(44100)}),null);
locks[0]=true;states[1].mute=true;states[2].db=-60;
const skip=ai.recommend(features,auto,'Rock',states,locks);
assert(skip.slice(0,3).every(t=>t.locked&&!t.changes));
const pulse=(first,amplitude)=>{
    const samples=Float32Array.from({length:48000},(_,i)=>(i<24000)===first?amplitude*Math.sin(i*Math.PI/150):0);
    return ai.measure({sampleRate:48000,length:48000,getChannelData:()=>samples})
};
const pair=simultaneous=>ai.recommend([pulse(true,.6),pulse(simultaneous,.04)],[6,3],'Balanced',[audio.blank(0),audio.blank(1)],[false,false]);
assert(pair(true)[0].changes.low<pair(false)[0].changes.low);
const equalize=ai.recommend([pulse(true,.6),pulse(true,.04)],[8,8],'Balanced',[audio.blank(0),audio.blank(1)],[false,false]);
assert(Math.abs(equalize[0].level-equalize[1].level)<1);
console.log('Auto-mix level response, masks, silence, locks, reference roles and five profiles verified.');
const phases=load('rf/residuals.js','residuals');
const cutoff=require('../rf/model.js').guide(23).fc;
assert.equal(phases.length,34);
const single=phases.filter(([f])=>f>cutoff&&f<2*cutoff).map(([,deg])=>Math.abs(deg)).sort((a,b)=>a-b);
assert.equal(single.length,14);
assert.equal(((single[6]+single[7])/2).toFixed(2),'0.35');
assert.equal(single.at(-1).toFixed(2),'1.45');
const csv=read('assets/evidence/timing.csv').trim().split(/\r?\n/).slice(1);
assert.equal(rows.length,60);
assert.equal(csv.length,rows.length);
csv.forEach((line,i)=>assert.deepEqual([0,1,2,4,6,11].map(k=>Number(line.split(',')[k])),Array.from(rows[i])));
console.log(assets.size,'local paths,',projects.length,'projects,',titles.length,'notes,',papers.length,'PDFs, six board layouts, 20 ribbon pins and 60 timing cases verified.');
if (process.argv.includes('--live')){
    const queue=[...new Set([...assets,...[...files].filter(path=>/^(?:assets|notes|acoustic-lens|lab|projects|mixer|rf|coursework|cad)\/.+\.[a-z0-9]+$/i.test(path))])];
    const count=queue.length;
    const normalize=s=>s.replaceAll('\r','');
    async function verify(file) {
        const url='https://mwmeyers03.github.io/'+file+'?check='+Date.now();
        const response=await fetch(url,{signal:AbortSignal.timeout(30000)});
        assert(response.ok,'HTTP '+response.status+' '+file);
        const data=Buffer.from(await response.arrayBuffer());
        if(/\.(?:js|css|html|csv|txt|py|svg|json)$/.test(file))
            assert(normalize(data.toString())===normalize(read(file)),'stale '+file);
        else assert(data.equals(fs.readFileSync(file)),'different binary '+file);
    }
    async function worker(){
        while(queue.length){
            const file=queue.pop();
            for(let attempt=0;attempt<3;attempt++){
                try {await verify(file);break}
                catch(error){
                    if(attempt===2){console.error(file,error.message);process.exitCode=1;break}
                    await new Promise(resolve=>setTimeout(resolve,4000));
                }
            }
        }
    }
    Promise.all(Array.from({length:5},worker)).then(()=>{
        if(!process.exitCode) console.log('Verified',count,'published assets, including all reports and media.');
    });
}
