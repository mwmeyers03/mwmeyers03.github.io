(()=>{
 const $=id=>document.getElementById(id);
 const kinds=['legacy','album','reference'];
 const info={legacy:['Previous model','Synthetic training'],album:['New model','Real multitracks'],reference:['Album master','Human reference']};
 let song,order,active=1,ctx,audio,nodes=[],position=0,epoch=0,run=false,version=0,loading=false;
 const seek=$('seek'),canvas=$('shape'),pen=canvas.getContext('2d');
 const stamp=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
 const buttons=kinds.map((k,i)=>{
   const b=document.createElement('button');
   b.onclick=()=>choose(i);$('versions').append(b);return b
 });
 function choose(i){
   active=i;
   buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
   nodes.forEach(({gain},j)=>gain.gain.setTargetAtTime(i===j?1:0,ctx.currentTime,.006))
 }
 function show(hidden){
   buttons.forEach((b,j)=>{
     const [name,detail]=hidden?['Mix '+String.fromCharCode(65+j),'Identity hidden']:info[order[j]];
     b.innerHTML='<b>'+String.fromCharCode(65+j)+'</b><div><strong>'+name+'</strong><small>'+detail+'</small></div>'
   });
   $('reveal').hidden=!hidden;$('measurements').hidden=hidden;
   $('blind').checked=hidden;
   choose(active)
 }
 function shuffle(){
   order=kinds.slice();
   for(let i=2;i>0;i--){
     const j=Math.floor(Math.random()*(i+1));
     [order[i],order[j]]=[order[j],order[i]]
   }
 }
 function results(){
   const root=$('metrics');root.replaceChildren();
   function row(label,cols){
     const r=document.createElement('div');r.className='result';r.innerHTML='<b>'+label+'</b>'+cols.map(t=>'<span>'+t+'</span>').join('');root.append(r)
   }
   $('results-heading').textContent=song.name;
   row('Measurement',['Previous','New','Master']);
   for(const [name,key,unit] of [['Band difference','spectrum',' dB'],['Dynamics difference','envelope',' dB'],['Stereo side energy','side','%'],['Loudness','lufs',' LUFS'],['Stem balance error · '+song.stems+' tracks','level',' dB']]){
     row(name,kinds.map(k=>song.metrics[k][key]===undefined?'—':song.metrics[k][key]+unit))
   }
 }
 function now(){return run?Math.max(0,ctx.currentTime-epoch)%song.length:position}
 function stop(){
   position=now();run=false;
   for(const {source,gain} of nodes){
     gain.gain.setTargetAtTime(0,ctx.currentTime,.004);source.stop(ctx.currentTime+.03)
   }
   nodes=[];$('play-test').textContent='▶ Play'
 }
 function play(){
   const at=ctx.currentTime+.035;
   epoch=at-position;
   nodes=order.map((k,i)=>{
     const source=ctx.createBufferSource(),gain=ctx.createGain();
     source.buffer=audio[k];source.loop=true;gain.gain.value=i===active?1:0;
     source.connect(gain).connect(ctx.destination);source.start(at,position);
     return {source,gain}
   });
   run=true;$('play-test').textContent='Ⅱ Pause'
 }
 async function load(){
   if(loading)return;
   const ticket=version;loading=true;$('play-test').textContent='Loading…';$('status').textContent='';
   try{
     ctx??=new AudioContext();await ctx.resume();
     if(!audio){
       const id=song.id;
       const decoded=await Promise.all(kinds.map(async key=>{
         const response=await fetch('album/'+id+'/'+key+'.flac');
         if(!response.ok)throw Error(response.status);
         return [key,await ctx.decodeAudioData(await response.arrayBuffer())]
       }));
       if(ticket!==version)return;
       audio=Object.fromEntries(decoded);
       draw()
     }
     if(ticket===version&&!document.hidden)play()
   }catch{
     if(ticket===version)$('status').textContent='Could not play the three clips. Open the published page in a browser with FLAC support and retry.'
   }finally{
     if(ticket===version){loading=false;if(!run)$('play-test').textContent='▶ Play'}
   }
 }
 function draw(){
   canvas.width=1200;canvas.height=112;
   if(!audio)return;
   // Fixed composite envelope prevents the waveform from giving away a blind comparison.
   const data=kinds.map(k=>audio[k].getChannelData(0));
   pen.fillStyle='#66d9c8';
   for(let i=0;i<400;i++){
     let peak=0;
     for(const line of data)for(let k=Math.floor(line.length*i/400);k<line.length*(i+1)/400;k+=9)peak=Math.max(peak,Math.abs(line[k]));
     const h=Math.max(1,Math.sqrt(peak)*58);pen.fillRect(i*3,56-h,2,2*h)
   }
 }
 function change(){
   stop();version++;audio=null;loading=false;position=0;
   song=AlbumTest[+$('song').value];
   order=kinds.slice();active=1;
   if($('blind').checked){shuffle();active=0}
   $('match').textContent=stamp(song.start)+' – '+stamp(song.start+song.length)+'  ·  matched to −20 LUFS';
   $('status').textContent='';$('remix').href='index.html?recording='+song.id;
   results();show($('blind').checked);draw();update()
 }
 function update(){
   const t=now();seek.value=t;$('clock-test').textContent=stamp(t)+' / '+stamp(song.length)
 }
 $('play-test').onclick=()=>run?stop():load();
 seek.oninput=()=>{
   const playing=run;stop();position=Math.min(song.length-.01,+seek.value);
   if(playing)play();update()
 };
 $('blind').onchange=()=>{
   if(!$('blind').checked){show(false);return}
   const playing=run;stop();shuffle();active=0;show(true);if(playing)play()
 };
 $('reveal').onclick=()=>show(false);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 window.addEventListener('pagehide',()=>stop());
 AlbumTest.forEach((s,i)=>$('song').add(new Option(s.id+' · '+s.name.split(' (')[0],i)));
 $('song').onchange=change;change();
 setInterval(()=>{if(run)update()},80)
})();
