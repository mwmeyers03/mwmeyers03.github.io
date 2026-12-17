const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const site=path.join(__dirname,'../..');
const read=f=>fs.readFileSync(path.join(site,'mixer',f+'.js'),'utf8');
const old=execFileSync('git',['show','60b735c:mixer/automix.js'],{cwd:site,encoding:'utf8'});
const legacy=Function(read('audio')+'\n'+old+';return {MixerAudio,AutoMix}')();
const training=legacy.MixerAudio.stems({createBuffer(n,length,sampleRate){
 const a=new Float32Array(length);return {length,sampleRate,getChannelData:()=>a}
}});
const predict=legacy.AutoMix.fit(training);
const current=Function(fs.readFileSync('album-model.js','utf8')+'\n'+read('automix')+';return AutoMix')();
const mean=x=>x.reduce((s,v)=>s+v,0)/x.length;
const data={};
for(const id of ['01','10']){
 const results=[];
 for(const f of fs.readdirSync('features').filter(f=>f.startsWith(id+'_'))){
   const row=JSON.parse(fs.readFileSync('features/'+f)).find(r=>r.k===-1);
   if(!row)continue;
   const {x,y,key}=row,r=current.predict(x);
   results.push({key,legacy:predict(x).target,album:r.target,human:y.level,role:current.roles[r.role]})
 }
 function error(k){
   const offset=mean(results.map(r=>r[k]-r.human));
   return mean(results.map(r=>Math.abs(r[k]-r.human-offset)))
 }
 data[id]={stems:results.length,legacy:error('legacy'),album:error('album'),results};
 console.log(id,results.length,data[id].legacy,data[id].album)
}
fs.writeFileSync('levels.json',JSON.stringify(data,null,2));
