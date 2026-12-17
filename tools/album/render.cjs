// Run from the directory containing clips/, album-model.js and features/.
const {chromium}=require('playwright');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path');
const site=path.join(__dirname,'../..');
const legacy=execFileSync('git',['show','60b735c:mixer/automix.js'],{cwd:site,encoding:'utf8'});
const source=name=>fs.readFileSync(path.join(site,'mixer',name+'.js'),'utf8');
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',args:['--mute-audio']});
 try{
  for(const version of ['legacy','album']){
   const p=await browser.newPage();
   await p.setContent('<input type="file" multiple>');
   const code=source('audio')+'\n'+(version==='legacy'?legacy:fs.readFileSync('album-model.js','utf8')+'\n'+source('spectrum')+'\n'+source('automix'));
   await p.addScriptTag({content:code+';window.mixer={MixerAudio,AutoMix}'});
   for(const id of ['01','10']){
    const folder=path.resolve('clips',id);
    await p.locator('input').setInputFiles(Array.from({length:8},(_,i)=>path.join(folder,i+'.wav')));
    const {plan,data}=await p.evaluate(async legacy=>{
      const ctx=new OfflineAudioContext(2,44100*20,44100);
      const stems=await Promise.all(Array.from(document.querySelector('input').files,async f=>ctx.decodeAudioData(await f.arrayBuffer())));
      const {MixerAudio:M,AutoMix:A}=window.mixer;
      const features=stems.map(b=>A.measure(b)),states=stems.map((_,i)=>({...M.blank(i),pan:0,echo:0,db:-8}));
      const args=[features,stems.map(()=>-1),'Balanced',states,stems.map(()=>false)];
      if(legacy)args.splice(1,0,A.fit(M.stems(ctx)));
      const plan=A.recommend(...args);
      states.forEach((s,i)=>Object.assign(s,plan[i]?.changes));
      M.graph(ctx,stems,states,-8,0);
      const rendered=await ctx.startRendering();
      const data=await new Promise(resolve=>{
        const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);
        reader.readAsDataURL(new Blob([rendered.getChannelData(0),rendered.getChannelData(1)]))
      });
      return {plan,data}
    },version==='legacy');
    fs.writeFileSync(path.join(folder,version+'.f32'),Buffer.from(data,'base64'));
    fs.writeFileSync(path.join(folder,version+'.json'),JSON.stringify(plan));
    console.log(id,version,plan.map(t=>t?.changes.db))
   }
   await p.close()
  }
 }finally{await browser.close()}
})()
