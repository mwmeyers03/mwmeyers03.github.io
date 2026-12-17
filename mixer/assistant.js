function mixAssistant({states,names,init,buffers,refresh,notify}){
 const $=id=>document.getElementById(id);
 const {roles,genres,measure,recommend,clamp}=AutoMix;
 const keys=['db','pan','low','mid','high','comp','echo'];
 const capture=()=>states.map(s=>Object.fromEntries(keys.map(k=>[k,s[k]])));
 const snapshot=()=>states.map(s=>({...s}));
 function hint(name){
   const n=' '+name.toLowerCase().replace(/[^a-z]+/g,' ')+' ';
   for(const [id,pattern] of [
     [10,/ (backing|harmonies|bgv|bvs|choir|back vox|harmony|double) /],
     [8,/ (vox|vocals?|singer|acapella) /],[0,/ (kick|bd) /],[1,/ (snare|sd) /],
     [2,/ (hi hat|hats?|hihat|cymbals?|overheads?|perc|shaker) /],[3,/ (bass|sub|bassline) /],
     [6,/ (violins?|cello|viola|strings) /],[7,/ (lead|solo) /],[5,/ (guitars?|gtr|acoustic|electric) /],[4,/ (piano|keys|synth|organ) /]
   ])if(pattern.test(n))return id;
   return -1
 }
 const nameRole=i=>$('names-hint').checked?hint(names[i]):-1;
 const assignments=states.map(()=>-1),locks=states.map(()=>false);
 let base=null,baseline,preview,features,plan,after=true;
 let riding=[],ticks=0,previous=0;
 const signed=v=>v>0?'+'+v:String(v);
 const enabled=()=>!!base;
 const mixAmount=()=>+$('amount').value/100;
 for(const genre in genres)$('genre').add(new Option(genre,genre));
 const rows=states.map((s,i)=>{
   const div=document.createElement('div');div.className='proposal';
   div.innerHTML='<strong></strong><select aria-label="Role for channel '+(i+1)+'"></select><span></span><label><input type="checkbox"> Lock</label>';
   const [name,role,info,label]=div.children,lock=label.firstChild;
   lock.setAttribute('aria-label','Lock channel '+(i+1));
   role.add(new Option('Estimate',-1));
   roles.forEach((r,j)=>role.add(new Option(r,j)));
   role.onchange=()=>{assignments[i]=+role.value;calculate()};
   lock.onchange=()=>{
     locks[i]=lock.checked;
     if(lock.checked)preview[i]={...baseline[i]};
     calculate()
   };
   $('recommendations').append(div);
   return {name,role,info,lock}
 });
 function describe(i){
   const t=plan[i],row=rows[i],f=features[i],p=preview[i];
   row.name.textContent=(i+1)+' · '+names[i];row.name.title=names[i];
   row.role.value=assignments[i];row.role.options[0].textContent=nameRole(i)>=0?'Name · '+roles[nameRole(i)]:t&&f?'Auto · '+roles[t.guess]:'Estimate';
   row.role.title=f&&t?.score?'Model vote '+Math.round(t.score*100)+'% · Choose a role to override':'';
   row.lock.checked=locks[i];row.role.disabled=locks[i]||!f;
   row.info.textContent=!f?'No active audio':locks[i]?'Locked at '+p.db+' dB':t.locked?'Skipped':
     Math.round(f.rms)+' dBFS in  ·  Fader '+signed(p.db)+' dB  ·  Pan '+signed(p.pan)+'  ·  EQ '+[p.low,p.mid,p.high].map(signed).join(' / ')+'  ·  Comp '+p.comp+'%  ·  Echo '+p.echo+'%';
 }
 function message(){
   const n=plan.filter(t=>t?.changes).length;
   $('mix-result').textContent=after&&mixAmount()?(n?n+' of 8 strips adjusted · '+($('ride').checked?'Live levels on':'Fixed levels'):'No eligible strips · Check mutes, locks and inputs'):(after?'Amount at zero · Raise it to hear changes':'Original settings · Choose Auto to hear the preview');
 }
 function listen(value){
   after=value;
   $('before').setAttribute('aria-pressed',String(!after));$('after').setAttribute('aria-pressed',String(after));
   $('keep').disabled=!after;
   states.forEach((s,i)=>Object.assign(s,after?preview[i]:baseline[i]));
   message();refresh(true)
 }
 function calculate(){
   if(!base)return;
   plan=recommend(features,assignments.map((role,i)=>role<0?nameRole(i):role),$('genre').value,base,locks,$('spread-pan').checked);
   $('amount-out').textContent=$('amount').value+'%';
   ticks=0;riding=states.map(()=>({power:0,n:0,offset:0}));
   plan.forEach((t,i)=>{
     if(!locks[i]){
       preview[i]={...baseline[i]};
       if(t?.changes)for(const key of keys){
         const start=baseline[i][key];
         preview[i][key]=Math.round(start+(t.changes[key]-start)*mixAmount())
       }
     }
     describe(i)
   });
   listen(true)
 }
 function close(keep){
   if(!base)return;
   if(!keep)listen(false);
   base=null;preview=null;features=null;
   $('assistant').hidden=true;$('automix').setAttribute('aria-expanded','false');
   $('lcd-auto').textContent='✦ Auto';$('automix').textContent='✦ AI auto-mix';
 }
 function open(){
   if(enabled()){close(false);return}
   try{
     init();
     features=buffers().map(b=>measure(b));
     base=snapshot();baseline=capture();preview=capture();locks.fill(false);
     calculate();$('assistant').hidden=false;$('automix').setAttribute('aria-expanded','true');
     $('automix').textContent='✦ Undo auto-mix';$('lcd-auto').textContent='Undo';
   }catch(e){close(false);notify('Analysis failed. Check the audio inputs and try again.');console.error(e)}
 }
 $('automix').onclick=open;
 $('lcd-auto').onclick=()=>{open();if(base)$('assistant').scrollIntoView({block:'nearest'})};
 $('before').onclick=()=>listen(false);$('after').onclick=()=>listen(true);
 $('keep').onclick=()=>close(true);$('undo').onclick=()=>close(false);
 $('genre').onchange=$('amount').oninput=$('ride').onchange=$('spread-pan').onchange=$('names-hint').onchange=calculate;
 $('show-plan').onclick=()=>{
   const p=$('plan');p.hidden=!p.hidden;
   $('show-plan').setAttribute('aria-expanded',String(!p.hidden));$('show-plan').textContent=p.hidden?'Review channels ↓':'Hide channels ↑'
 };
 function manual(i){
   if(!base)return;
   const current=Object.fromEntries(keys.map(k=>[k,states[i][k]]));
   if(!after){
     // Before is a comparison, so keep the original snapshot for Undo.
     listen(true);Object.assign(states[i],current)
   }
   locks[i]=true;preview[i]=current;plan[i]={...plan[i],locked:true,changes:null};
   describe(i);message()
 }
 function source(i){assignments[i]=-1}
 // Read the raw analyser ahead of EQ and the fader. Average only active
 // frames. One dB steps, bounded range and a deadband suppress pumping.
 function tick(time,channels){
   if(!base||!after||!$('ride').checked||time-previous<56)return;
   previous=time;ticks++;
   let changed=false;
   riding.forEach((r,i)=>{
     const s=states[i],f=features[i];
     if(!plan[i]?.changes||s.mute||locks[i]||mixAmount()===0)return;
     const tap=channels[i].pre;tap.read();
     let sum=0;for(const x of tap.data)sum+=x*x;
     const power=sum/tap.data.length;
     if(power>Math.max(1e-7,10**((f.peak-32)/10))){r.power+=power;r.n++}
     if(ticks%24)return;
     if(r.n>=5){
       const diff=f.rms-10*Math.log10(r.power/r.n);
       const desired=Math.round(clamp(diff*.7,-4,4)*mixAmount());
       if(Math.abs(desired-r.offset)>=2||desired===0&&r.offset){
         const next=clamp(s.db+Math.sign(desired-r.offset),-59,Math.max(s.db,Math.min(6,Math.floor(-f.peak))));
         if(Math.abs(r.offset+next-s.db)<=4){r.offset+=next-s.db;s.db=preview[i].db=next;changed=true;describe(i)}
       }
     }
     r.n=0;r.power=0
   });
   if(changed)refresh()
 }
 return {manual,tick,source,finish:()=>close(after)}
}
