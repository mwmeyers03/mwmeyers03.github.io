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
function ribbon(id,ref){
    const board=boards[id];
    return Object.fromEntries(board.parts[ref].pads.map(p=>[p[5],board.nets[p[4]]]));
}
const pins=ribbon('analog','J11');
assert.equal(Object.keys(pins).length,20);
assert.deepEqual(pins,ribbon('adc','J1'));
const csv=read('assets/evidence/timing.csv').trim().split(/\r?\n/).slice(1);
assert.equal(rows.length,60);
assert.equal(csv.length,rows.length);
csv.forEach((line,i)=>assert.deepEqual([0,1,2,4,6,11].map(k=>Number(line.split(',')[k])),Array.from(rows[i])));
console.log(assets.size,'local paths,',projects.length,'projects,',titles.length,'notes,',papers.length,'PDFs, six board layouts, 20 ribbon pins and 60 timing cases verified.');
if (process.argv.includes('--live')){
    const queue=[...new Set([...assets,...[...files].filter(path=>/^(?:assets|notes|acoustic-lens|lab|projects)\/.+\.[a-z0-9]+$/i.test(path))])];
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
