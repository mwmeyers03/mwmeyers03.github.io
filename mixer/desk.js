function startDesk(view,selectRoute,isAudio,trace){
 const $=id=>document.getElementById(id);
 const {voices,blank,stems,graph,period}=MixerAudio;
 const states=voices.map((_,i)=>blank(i)),files=Array(8).fill(null),names=voices.slice(),loads=Array(8).fill(0);
 let ctx,demo,engine,index=0,active=false,busy=false,chosen=0,powered=true;
 const db=n=>n<=-60?'−∞ dB':(n>0?'+':'')+String(n).replace('-','−')+' dB';
 const mark=(b,x)=>b.setAttribute('aria-pressed',String(x));
 const alertText=msg=>{$('alert').textContent=msg;$('alert').hidden=!msg};
 const assistant=mixAssistant({states,names,init,buffers:()=>buffers(),refresh,notify:alertText});
 const settings=[
   ['db','Fader',-60,6,db],['pan','Pan',-100,100,n=>n?(n<0?'L ':'R ')+Math.abs(n):'Center'],
   ['low','Bass',-15,15,db],['mid','Mid',-15,15,db],['high','Treble',-15,15,db],
   ['comp','Comp',0,100,n=>n+'%'],['echo','Echo',0,75,n=>n+'%']
 ];
 const rows=settings.map(([key,label,min,max,fmt])=>{
   const row=document.createElement('label');row.htmlFor='fx-'+key;
   row.innerHTML=label+'<input type="range" id="fx-'+key+'" min="'+min+'" max="'+max+'"><output for="fx-'+key+'"></output>';
   const input=row.querySelector('input');
   input.oninput=()=>{states[index][key]=Number(input.value);assistant.manual(index);refresh(key==='pan')};
   input.ondblclick=()=>{states[index][key]=0;assistant.manual(index);refresh(key==='pan')};
   $('sliders').append(row);return {input,key,fmt}
 });
 function select(i){
   index=i;refresh(true);
 }
 function toggle(i,k){
   states[i][k]=!states[i][k];select(i);
 }
 const strips=voices.map((name,i)=>{
   const div=document.createElement('div'),small=document.createElement('button');
   div.className='strip';
   div.innerHTML='<button class="pick"><span>0'+(i+1)+'</span> <strong></strong></button><div class="track"><i></i><input type="range" min="-60" max="6" aria-label="Channel '+(i+1)+' fader"></div><output></output><div class="ms"><button aria-label="Mute channel '+(i+1)+'">M</button><button aria-label="Solo channel '+(i+1)+'">S</button></div>';
   small.innerHTML='<span></span><i></i>';
   $('strips').append(div);document.querySelector('.channels-mobile').append(small);
   const [pick,mute,solo]=div.querySelectorAll('button'),fader=div.querySelector('input');
   small.onclick=pick.onclick=()=>select(i);
   mute.onclick=()=>toggle(i,'mute');solo.onclick=()=>toggle(i,'solo');
   fader.oninput=()=>{states[i].db=+fader.value;assistant.manual(i);select(i)};
   fader.ondblclick=()=>{states[i].db=0;assistant.manual(i);select(i)};
   return {div,small,pick,mute,solo,fader,out:div.querySelector('output'),label:div.querySelector('strong'),compact:small.firstChild,meters:[div.querySelector('i'),small.lastChild]};
 });
 const lcd=[...voices,'Main'].map((label,i)=>{
   const cell=document.createElement('div'),main=i===8;
   const title=main?'Master':'Channel '+(i+1);
   cell.innerHTML='<button class="lcd-pick"></button><div class="dial"></div><div class="lcd-slide"><i></i><input type="range" aria-label="Touchscreen '+title+' level" min="-60" max="'+(main?0:6)+'"></div><output></output><div class="lcd-btns">'+(main?'<button>Clear S</button>':'<button aria-label="Touchscreen mute '+(i+1)+'">M</button><button aria-label="Touchscreen solo '+(i+1)+'">S</button>')+'</div>';
   $('lcd-bank').append(cell);
   const [pick,m,s]=cell.querySelectorAll('button'),slider=cell.querySelector('input');
   pick.textContent=label;
   pick.onclick=()=>main?$('master').focus():select(i);
   m.onclick=()=>main?$('clear-solos').click():toggle(i,'mute');
   if(s)s.onclick=()=>toggle(i,'solo');
   slider.oninput=()=>{
     if(main){$('master').value=slider.value;refresh()}
     else{states[i].db=Number(slider.value);assistant.manual(i);select(i)}
   };
   const dial=cell.querySelector('.dial');
   if(!main){
     Object.assign(dial,{tabIndex:0,title:'Pan · drag left or right, double click to center'});
     dial.setAttribute('role','slider');dial.setAttribute('aria-label',title+' pan');
     dial.setAttribute('aria-valuemin','-100');dial.setAttribute('aria-valuemax','100');
     const adjust=v=>{states[i].pan=Math.max(-100,Math.min(100,Math.round(v)));assistant.manual(i);select(i)};
     let start;
     dial.onpointerdown=e=>{start={x:e.clientX,v:states[i].pan};dial.setPointerCapture(e.pointerId);select(i)};
     dial.onpointermove=e=>{if(start)adjust(start.v+2*(e.clientX-start.x))};
     dial.onlostpointercapture=()=>start=null;
     dial.ondblclick=()=>adjust(0);
     dial.onkeydown=e=>{
       if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
       e.preventDefault();adjust(e.key==='Home'?-100:e.key==='End'?100:states[i].pan+(e.key==='ArrowRight'?5:-5));
     };
   }else{dial.textContent='L/R';dial.classList.add('stereo')}
   const bar=cell.querySelector('i');
   if(!main)strips[i].meters.push(bar);
   return {cell,pick,slider,m,s,bar,read:cell.querySelector('output'),dial:cell.querySelector('.dial')}
 });
 $('lcd-play').onclick=()=>$('listen').click();
 const buffers=()=>demo.map((b,i)=>files[i]||b);
 const master=()=>+$('master').value;
 let shown='';
 function refresh(route=false){
   const s=states[index],soloed=states.some(t=>t.solo);
   if(route){
     const key=index+':'+(s.pan>0);
     if(key!==shown||!isAudio()){shown=key;selectRoute(index,s.pan>0)}
   }
   $('track-title').textContent='0'+(index+1)+' / '+names[index];
   $('track-title').title=names[index];
   $('monitor').textContent='CH 0'+(index+1)+'  →  '+(s.pan>0?'R':'L')+' LINE'+(s.mute||soloed&&!s.solo||s.db<=-60?' · SILENT':'');
   const pin=2*index+1,out=s.pan>0?19:17;
   $('input-wire').textContent='J11.'+pin+' → J1.'+pin;
   $('output-wire').textContent='J1.'+out+' → J11.'+out;
   $('original').hidden=!files[index];
   const count=files.filter(Boolean).length;
   $('source-info').textContent=count?count+' local · '+(8-count)+' demo tracks':'Original loop · 100 BPM';
   $('demo-set').hidden=!count;
   if(!$('bounce').disabled)$('bounce').textContent=count?'Save mix WAV':'Save loop WAV';
   mark($('mute'),s.mute);mark($('solo'),s.solo);
   for(const {input,key,fmt} of rows){
     input.value=s[key];input.nextElementSibling.textContent=fmt(s[key]);input.setAttribute('aria-valuetext',fmt(s[key]));
   }
   $('master-value').textContent=db(master());
   strips.forEach(({div,small,pick,mute,solo,fader,out,label,compact},i)=>{
     const t=states[i];
     div.classList.toggle('selected',index===i);div.classList.toggle('off',t.mute||soloed&&!t.solo);
     mark(small,index===i);mark(pick,index===i);mark(mute,t.mute);mark(solo,t.solo);
     fader.value=t.db;fader.setAttribute('aria-valuetext',db(t.db));out.textContent=db(t.db);
     label.textContent=names[i];compact.textContent=(t.mute?'M ':t.solo?'S ':'')+(i+1)+' '+names[i];
   });
   lcd.forEach(({cell,pick,slider,m,s,read,dial},i)=>{
     const t=states[i],v=t?t.db:master();
     slider.value=v;read.textContent=db(v).replace(' dB','');
     slider.setAttribute('aria-valuetext',db(v));dial.style.transform='rotate('+((t?.pan||0)*1.32)+'deg)';
     if(t){dial.setAttribute('aria-valuenow',t.pan);mark(m,t.mute);mark(s,t.solo);pick.textContent=names[i];cell.classList.toggle('selected',i===index)}
   });
   engine?.update(master());
 }
 function init(){
   if(!ctx){
     ctx=new AudioContext();demo=stems(ctx);
     ctx.onstatechange=status;
   }
 }
 function rebuild(){
   if(engine){
     for(const c of engine.channels){c.source.stop();c.feedback.disconnect()}
     engine.limiter.disconnect();
   }
   engine=graph(ctx,buffers(),states,master(),ctx.currentTime+.035);
 }
 function status(){
   active=powered&&ctx?.state==='running'&&!!engine;
   $('lcd-play').textContent=active?'Ⅱ Pause':'▶ Play';
   $('listen').textContent=active?'Ⅱ Pause':'▶ Play mix';mark($('listen'),!!active);
 }
 $('listen').onclick=async()=>{
   if(busy||!powered)return;busy=true;alertText('');
   try{
     init();
     if(active)await ctx.suspend();
     else{if(!engine)rebuild();await ctx.resume()}
     status();
   }catch(e){alertText('Audio could not start. Check your browser’s sound permissions.')}
   finally{busy=false}
 };
 function power(){
   if(busy)return;
   powered=!powered;
   for(const id of ['rocker','power'])mark($(id),powered);
   document.body.classList.toggle('power-off',!powered);
   for(const id of ['listen','restart','master','editor','strips','lcd','bounce','clear-solos','reset-mix','play','automix','assistant','stems','demo-set'])$(id).inert=!powered;
   if(!powered){
     if($('play').textContent.includes('Pause'))$('play').click();
     if(engine)ctx.suspend().then(status);
   }
   view.power(powered);status();
   alertText(powered?'':'Power off · Use the red switch or ⏻ to turn the mixer back on.');
 }
 $('power').onclick=$('rocker').onclick=power;
 $('restart').onclick=()=>{if(engine)rebuild();$('clock').textContent='0:00'};
 $('master').oninput=()=>refresh();
 $('mute').onclick=()=>toggle(index,'mute');$('solo').onclick=()=>toggle(index,'solo');
 $('zero').onclick=()=>{states[index]=blank(index);assistant.manual(index);refresh(true)};
 $('reset-mix').onclick=()=>{assistant.finish();voices.forEach((_,i)=>states[i]=blank(i));$('master').value=-8;refresh(true)};
 $('clear-solos').onclick=()=>{states.forEach(s=>s.solo=false);refresh()};
 function replace(i,buffer,name){
   assistant.finish();files[i]=buffer;names[i]=name;assistant.source(i);
   if(engine)engine.assign(i,buffer||demo[i],ctx.currentTime+.01);
   refresh()
 }
 $('demo-set').onclick=()=>{
   assistant.finish();
   voices.forEach((name,i)=>{
     loads[i]++;names[i]=name;states[i]=blank(i);files[i]=null;assistant.source(i)
   });
   if(engine)rebuild();
   $('names-hint').checked=true;$('master').value=-8;select(0);alertText('')
 };
 $('stems').onclick=()=>$('stem-files').click();
 $('stem-files').onchange=e=>{
   const batch=Array.from(e.target.files);e.target.value='';
   loadBatch(batch)
 };
 async function loadBatch(batch,example=false){
   if(!batch.length)return;
   if(batch.length>8){alertText('Choose up to eight stems. The current mix is unchanged.');return}
   const tickets=loads.map((_,i)=>++loads[i]);
   const decoded=[];
   $('stems').disabled=$('load').disabled=true;
   try{
     init();
     for(const file of batch){
       alertText('Decoding stem '+(decoded.length+1)+' of '+batch.length+'…');
       const buffer=await ctx.decodeAudioData(await file.arrayBuffer());
       decoded.push(buffer);
     }
     if(tickets.some((v,i)=>v!==loads[i])){alertText('Stem import cancelled because a source changed.');return}
     assistant.finish();
     for(let i=0;i<8;i++){
       files[i]=decoded[i]||null;
       names[i]=batch[i]?.name.replace(/\.[^.]+$/,'')||voices[i];
       states[i]={...blank(i),pan:0,echo:0,db:-8,mute:!files[i]};
       assistant.source(i)
     }
     if(engine)rebuild();
     select(0);
     $('names-hint').checked=!example;
     if(example){
       $('amount').value=100;$('ride').checked=false;$('genre').value='Balanced';$('spread-pan').checked=true;
       $('automix').click();
       alertText(example.name+' · Tom McKenzie · AlbumDB (CC BY 4.0) · Grouped excerpt · Press Play mix to listen.')
     }else alertText('Loaded '+batch.length+' stems · Try AI auto-mix or press Play mix.')
   }catch{alertText('Could not load that set. Try shorter WAV or MP3 files.')}
   finally{$('stems').disabled=$('load').disabled=false}
 };
 const example=AlbumTest.find(s=>s.id===new URLSearchParams(location.search).get('recording'));
 if(example){
   loadBatch(example.groups.map((name,i)=>({name,arrayBuffer:async()=>{
     const resp=await fetch('album/'+example.id+'/'+i+'.flac');
     if(!resp.ok)throw Error(resp.status);
     return resp.arrayBuffer()
   }})),example);
 }
 $('load').onclick=()=>{chosen=index;$('file').click()};
 $('file').onchange=async e=>{
   const f=e.target.files[0],i=chosen;if(!f)return;
   e.target.value='';const ticket=++loads[i];alertText('Decoding channel '+(i+1)+'…');
   try{
     init();
     const b=await ctx.decodeAudioData(await f.arrayBuffer());
     if(ticket!==loads[i])return;
     replace(i,b,f.name.replace(/\.[^.]+$/,''));
     alertText('');
   }catch{if(ticket===loads[i])alertText('Could not decode that recording. Try a WAV or MP3 file.')}
 };
 $('original').onclick=()=>{loads[index]++;replace(index,null,voices[index]);alertText('')};
 $('bounce').onclick=async()=>{
   const b=$('bounce');b.disabled=true;b.textContent='Rendering…';
   try{
     init();
     const duration=files.some(Boolean)?Math.max(...files.map(f=>f?.duration||0)):period;
     if(duration>300)alertText('This export includes the first five minutes.');
     const offline=new OfflineAudioContext(2,Math.round(48000*Math.min(300,duration)),48000);
     graph(offline,buffers(),states,master(),0);
     const mix=await offline.startRendering();
     const url=URL.createObjectURL(wav(mix)),a=document.createElement('a');
     a.download='mister-mixer.wav';a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
   }catch{alertText('Render failed. Try closing other audio tabs before exporting.')}
   finally{b.disabled=false;b.textContent=files.some(Boolean)?'Save mix WAV':'Save loop WAV'}
 };
 function wav(buffer){
   const size=4*buffer.length,data=new DataView(new ArrayBuffer(44+size));
   const tag=(at,t)=>[...t].forEach((s,i)=>data.setUint8(at+i,s.charCodeAt(0)));
   const word=(i,x)=>data.setUint16(i,x,true),int=(i,x)=>data.setUint32(i,x,true);
   tag(0,'RIFF');int(4,36+size);tag(8,'WAVEfmt ');int(16,16);word(20,1);word(22,2);
   int(24,buffer.sampleRate);int(28,4*buffer.sampleRate);word(32,4);word(34,16);tag(36,'data');int(40,size);
   for(const i of [0,1])buffer.getChannelData(i).forEach((x,j)=>data.setInt16(44+4*j+2*i,32767*Math.min(1,Math.max(-1,x)),true));
   return new Blob([data.buffer],{type:'audio/wav'})
 }
 const flow=Array.from($('wire-flow').children);
 const bars=document.querySelectorAll('.stereo-bars i'),wave=$('wave'),pen=wave.getContext('2d');
 wave.width=640;wave.height=98;
 function graphLine(data,y,color){
   pen.strokeStyle=color;pen.lineWidth=2;pen.beginPath();
   for(let i=0;i<640;i++)pen.lineTo(i,y-(data?.[i*2]||0)*34);
   pen.stroke();
 }
 function level(m,x){m.style.setProperty('--v',Math.max(0,Math.min(1,1+Math.log10(x||.00001)/2.5)))}
 let prev=-100,wasRunning=true,trail={index:-1,pre:0,post:0};
 function tick(time){
   requestAnimationFrame(tick);
   if(time-prev<32||!active&&!wasRunning)return;
   prev=time;wasRunning=active;
   const sec=active?Math.max(0,Math.floor(ctx.currentTime-engine.when)):0;
   if(active)$('clock').textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
   if(active)assistant.tick(time,engine.channels);
   const bus=engine?.channels[index];
   let post=0;
   strips.forEach((s,i)=>{
     const peak=active?engine.channels[i].post.read():0;
     if(i===index)post=peak;s.meters.forEach(m=>level(m,peak))
   });
   const peaks=[...bars].map((m,i)=>{const p=active?engine.sides[i].read():0;level(m,p);return p});
   level(lcd[8].bar,Math.max(...peaks));
   if(!document.body.classList.contains('live'))return;
   const pre=active?bus.pre.read():0;
   pen.clearRect(0,0,640,98);
   graphLine(active?bus.pre.data:null,24,'#b8a2ff');graphLine(active?bus.post.data:null,73,'#62f4da');
   if(active){
     const tail=trail.index===index?Math.exp(-(time-trail.time)/320):0;
     const silent=states[index].mute||states[index].db<=-60||states.some(t=>t.solo)&&!states[index].solo;
     trail={index,time,pre:Math.max(pre,trail.pre*tail),post:silent?0:Math.max(post,trail.post*tail)};
     const output=trail.post*(master()<=-60?0:10**(master()/20));
     flow.forEach((node,i)=>level(node,[trail.pre,trail.pre,trail.post,output][i]));
     view.paint((time%3200)/3200,{...trail,output})
   }else{trail.index=-1;flow.forEach(node=>level(node,0));view.paint(0)}
 }
 $('desk-toggle').onclick=()=>{
   document.body.classList.add('live');mark($('desk-toggle'),true);mark($('path-toggle'),false);
   const ch=+$('channel').value-1;shown='';select(ch);wasRunning=true;
 };
 $('path-toggle').onclick=()=>{
   document.body.classList.remove('live');mark($('desk-toggle'),false);mark($('path-toggle'),true);
   view.paint(0);
 };
 $('terminals').addEventListener('click',e=>{if(e.target.closest('button'))$('path-toggle').click()},true);
 if(trace)$('path-toggle').click();
 index=+$('channel').value-1;refresh(document.body.classList.contains('live'));
 window.addEventListener('pagehide',()=>{if(active)ctx.suspend().then(status)});
 requestAnimationFrame(tick);
}
