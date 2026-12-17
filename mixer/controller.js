(()=>{
const $=id=>document.getElementById(id);
const canvas=$('mixer'),el=$('viewport');
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'})}
catch{$('help').textContent='2D view · Select a signal stage or use the zoom controls. WebGL enables 3D rotation.'}
const view=mixerAssembly(canvas,$('overlay'),renderer);
$('loader').hidden=true;
const opts=new URLSearchParams(location.hash.slice(1));
const labels={analog:'Analog',adc:'ADC / DAC',dsp:'DSP',power:'Power'};
const channel=$('channel'),output=$('output');
for(let i=1;i<=8;i++)channel.add(new Option('0'+i+' · '+(i<=4?'XLR':'Line'),i));
if(/^[1-8]$/.test(opts.get('input')))channel.value=opts.get('input');
if([...output.options].some(o=>o.value===opts.get('out')))output.value=opts.get('out');
let mode=['phantom','power'].includes(opts.get('path'))?opts.get('path'):'audio';
let step=-1,stages,playing=false,zoomed=false,origin=0,progress=0,drag=null,frame;
const pose=view.pose,defaultPose={...pose};
const layouts=['assembled','exploded','touch','spread','stack'];
let current='assembled',previous='assembled',lastCase='assembled';
const pressed=(b,v)=>b.setAttribute('aria-pressed',String(v));
const on=b=>b.getAttribute('aria-pressed')==='true';
const kind={track:'Track',header:'Header',device:'Component',ribbon:'Ribbon',rail:'Inferred jumper',zone:'Net only'};
const num=i=>String(i+1).padStart(2,'0');
function pinName(p){return labels[p.board]+' · '+p.ref+'.'+p.pad}
function updateTable(){
 const details=stages.map((s,i)=>{
   const d=document.createElement('details'),summary=document.createElement('summary');
   summary.textContent=num(i)+'   '+s.title;d.append(summary);
   for(const edge of [s.lines,...s.other].flat()){
     const {a,b,kind:k}=edge,btn=document.createElement('button');
     const info=k==='device'?a.value:k==='header'||k==='rail'?a.label+' → '+b.label:a.label;
     for(const [tag,label] of [['span',kind[k]],['div',pinName(a)+' →'],['div',pinName(b)],['small',info]]){
       const e=document.createElement(tag);e.textContent=label;btn.append(e)
     }
     btn.onclick=()=>{stop();zoomed=true;choose(i);$('viewport').scrollIntoView({block:'center'})};
     d.append(btn);
   }
   return d
 });
 $('terminals').replaceChildren(...details);
}
function updateURL(){
 const s=new URLSearchParams({input:channel.value,out:output.value,path:mode});
 if(step>=0)s.set('step',step+1);
 s.set('layout',current);
 if(!document.body.classList.contains('live'))s.set('view','trace');
 if(current==='exploded')s.set('lift',$('lift').value);
 history.replaceState(null,'','#'+s);
}
function choose(n){
 step=n;
 const s=stages[n];
 const pins=s?s.lines.flatMap(e=>[e.a,e.b]):[];
 const boards=[...new Set(pins.map(p=>p.board))];
 $('summary').innerHTML=s?'<small>STEP '+num(n)+' / '+stages.length+'</small><h3>'+s.title+'</h3><p>'+s.text+'</p>'+
 boards.map(k=>{
   const {ref,pad}=pins.find(p=>p.board===k);
   return '<a href="../index.html#board-'+k+'/'+ref+'/'+pad+'">'+labels[k]+' · '+ref+'.'+pad+' ↗</a>';
 }).join(' &nbsp; '):
 mode==='audio'?'<small>FULL PATH · 10 STEPS</small><h3>Input '+channel.value+' → '+output.selectedOptions[0].text+'</h3><p>Follow the preamp, conversion, digital mix and analog return. The fourth board supplies power separately.</p>':
 mode==='power'?'<small>POWER · POSITIVE RAIL</small><h3>Supply → preamp '+channel.value+'</h3><p>Follow the positive rail from J25 to the selected preamp. The negative rail and ground return complete the supply.</p>':
 '<small>POWER · XLR '+channel.value+'</small><h3>Phantom power</h3><p>Trace the shared boost supply and its two matched feeds to the selected microphone connector.</p>';
 [...$('steps').children].forEach((b,i)=>pressed(b,i===n));
 [...$('terminals').children].forEach((d,i)=>d.open=i===(n<0?0:n));
 $('all').disabled=n===-1;$('fit').disabled=n===-1;
 $('fit').textContent=zoomed?'Fit boards':'Focus stage';
 view.trace(stages,n);
 if(zoomed)view.centerStage();
 progress=0;origin=performance.now();updateURL();
}
function rebuild(initial=-1,preserve=false){
 stop();if(!preserve)reset();else zoomed=false;
 if(!preserve&&!on($('signal')))$('signal').click();
 for(const option of channel.options)option.disabled=mode==='phantom'&&+option.value>4;
 if(mode==='phantom'&&+channel.value>4)channel.value='1';
 output.disabled=mode!=='audio';
 document.querySelectorAll('[data-mode]').forEach(b=>pressed(b,b.dataset.mode===mode));
 stages=MixerPath.route(+channel.value,output.value,mode);
 $('steps').replaceChildren(...stages.map((s,i)=>{
   const b=document.createElement('button');b.innerHTML='<b>'+num(i)+'</b>'+s.name;
   b.onclick=()=>{stop();choose(i)};return b;
 }));
 updateTable();choose(stages[initial]?initial:-1);
}
function stop(){
 playing=false;cancelAnimationFrame(frame);$('play').textContent='▶ Trace path';
}
function tick(now){
 if(!playing)return;
 progress=Math.max(0,(now-origin)/3900);
 if(progress>=1){
   if(step===stages.length-1){view.paint(1);stop();return}
   choose(step+1)
 }
 view.paint(progress);
 frame=requestAnimationFrame(tick);
}
$('play').onclick=()=>{
 if(playing){stop();return}
 if(!on($('signal')))$('signal').click();
 if(step===-1||progress>=1)choose(0);
 if(el.getBoundingClientRect().top<0)el.scrollIntoView({block:'start'});
 origin=performance.now()-3900*progress;playing=true;$('play').textContent='Ⅱ Pause';frame=requestAnimationFrame(tick);
};
$('prev').onclick=()=>{stop();choose(step<=0?stages.length-1:step-1)};
$('next').onclick=()=>{stop();choose((step+1)%stages.length)};
$('all').onclick=()=>{stop();reset();choose(-1)};
$('fit').onclick=()=>{if(zoomed)reset();else{zoomed=true;view.centerStage();$('fit').textContent='Fit boards'}};
channel.onchange=output.onchange=()=>rebuild();
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;rebuild()});
let queued;
function render(){if(!queued)queued=requestAnimationFrame(()=>{queued=null;view.render();view.paint(progress)})}
function reset(){
 if($('hardware').value){layout(current);return}
 zoomed=false;Object.assign(pose,defaultPose);$('fit').textContent='Focus stage';render()
}
function layout(name,keepPose=false){
 if(current!=='touch')previous=current;
 current=name;$('hardware').value='';
 const enclosed=['assembled','exploded','touch'].includes(name);
 if(enclosed)lastCase=name;
 const close=name==='touch',exploded=name==='exploded';
 for(const id of layouts)pressed($(id),name===id);
 document.body.dataset.layout=name;
 $('lift-row').hidden=!exploded;
 $('lift-value').textContent=$('lift').value+'%';
 $('lcd-size').textContent=close?'↙ Back':'Enlarge ↗';
 $('assembly-caption').textContent=close?'Drag faders vertically and pan knobs horizontally · M mutes · S solos':
 exploded?'Mint · analog ribbon   /   Violet · extended digital header':
 'Tap the screen to mix · Red rocker controls power';
 if(!keepPose){
   defaultPose.angle=close?0:exploded?.24:enclosed?.115:.055;
   defaultPose.tilt=close?0:exploded?-.97:enclosed?-.62:-.68;
   Object.assign(pose,defaultPose);zoomed=false;$('fit').textContent='Focus stage';
   pressed($('names'),!enclosed||exploded);
   pressed($('signal'),!enclosed||exploded);
 }
 view.options(on($('names')),on($('signal')));
 view.layout(name,+$('lift').value/100);
 updateURL()
}
for(const id of layouts)$(id).onclick=()=>{
 if(!document.body.classList.contains('live')&&!['spread','stack'].includes(id))$('desk-toggle').click();
 layout(id)
};
$('lift').oninput=()=>layout('exploded',!$('hardware').value);
$('hardware').onchange=e=>{
 const name=e.target.value;
 if(!name){layout(current);return}
 const info={
   wiring:'Ribbon and extended data pins · Select a channel to trace it',
   pi:'Runs the touchscreen interface. The STM32 handles the audio.',
   supply:'The RT-65B feeds the power distribution board.',
   rocker:'Click the red switch to pause audio or restore power.',
   analog:'Four combo inputs, four line inputs and the output stages.',
   adc:'Two PCM1865 converters and the PCM1780 stereo DAC.',
   dsp:'The STM32H755 processes the digital audio streams.',
   power:'Distributes supply rails and generates the phantom feed.'
 };
 if(boardsNeeded(name)){
   $('lift').value=100;layout('exploded');
 }
 function boardsNeeded(k){return ['wiring','adc','analog','power','dsp'].includes(k)}
 $('hardware').value=name;$('assembly-caption').textContent=info[name];
 const wires=name==='wiring';
 pressed($('names'),wires);pressed($('signal'),wires);
 view.options(wires,wires);pose.angle=0;pose.tilt=wires?-.75:-.48;
 view.inspect(name);
};
$('tap-lcd').onclick=()=>$('touch').click();
$('lcd-size').onclick=()=>layout(current==='touch'?previous:'touch');
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&current==='touch')layout(previous)});
$('path-toggle').addEventListener('click',()=>{if(!['stack','spread'].includes(current))layout('spread')});
$('desk-toggle').addEventListener('click',()=>{if(!document.body.classList.contains('live'))layout(lastCase)});

$('reset').onclick=reset;
$('top').onclick=()=>{reset();pose.angle=pose.tilt=0;render()};
for(const b of [$('names'),$('signal')])b.onclick=()=>{
 pressed(b,!on(b));view.options(on($('names')),on($('signal')));view.paint(progress);
};
function zoom(f){
 if(current==='touch')return;
 const value=Math.min(7,Math.max(.65,pose.zoom*f));
 pose.panX*=value/pose.zoom;pose.panY*=value/pose.zoom;pose.zoom=value;render();
}
$('plus').onclick=()=>zoom(1.3);$('minus').onclick=()=>zoom(1/1.3);
canvas.onpointerdown=e=>{
 if(current==='touch')return;
 canvas.setPointerCapture(e.pointerId);
 drag={x:e.clientX,y:e.clientY,pose:{...pose},pan:e.shiftKey||!renderer||(e.pointerType==='touch'&&pose.zoom>1.1)}
};
canvas.onpointermove=e=>{
 if(!drag)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(drag.pan){pose.panX=drag.pose.panX+dx;pose.panY=drag.pose.panY+dy}
 else{pose.angle=drag.pose.angle+dx*.006;pose.tilt=Math.min(0,Math.max(-1.32,drag.pose.tilt-dy*.005))}
 render();
};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>drag=null;
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0013))},{passive:false});
canvas.onkeydown=e=>{
 if(e.key==='Home')reset();
 if(current==='touch')return;
 if(!e.key.startsWith('Arrow'))return;
 e.preventDefault();
 const x=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft'),y=Number(e.key==='ArrowUp')-Number(e.key==='ArrowDown');
 if(e.shiftKey||!renderer){pose.panX+=x*22;pose.panY-=y*22}
 else{pose.angle+=x*.1;pose.tilt=Math.max(-1.32,Math.min(0,pose.tilt+y*.1))}
 render();
};
$('share').onclick=async()=>{
 const address='https://mwmeyers03.github.io/mixer/'+location.hash;
 try{await navigator.clipboard.writeText(address);$('share').textContent='Copied';setTimeout(()=>$('share').textContent='Copy link',1600)}
 catch{prompt('Link to this configuration',address)}
};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)stop()});
new ResizeObserver(render).observe(el);
rebuild(Number(opts.get('step'))-1);
if(opts.has('lift'))$('lift').value=opts.get('lift');
const trace=opts.get('view')==='trace'||step>=0||mode!=='audio'||(!opts.has('layout')&&output.value!=='left');
layout(layouts.includes(opts.get('layout'))?opts.get('layout'):trace?'spread':'assembled');
startDesk(view,(i,right)=>{
  mode='audio';channel.value=i+1;output.value=right?'right':'left';
  rebuild(-1,true);
},()=>mode==='audio',trace);
$('path-toggle').addEventListener('click',updateURL);
$('desk-toggle').addEventListener('click',updateURL);
updateURL();
window.addEventListener('hashchange',()=>{
 const link=new URLSearchParams(location.hash.slice(1));
 const name=link.get('layout');
 if(!layouts.includes(name))return;
 $(link.get('view')==='trace'?'path-toggle':'desk-toggle').click();
 layout(name);
 document.querySelector('.console').scrollIntoView({block:'start'});
});
})();
