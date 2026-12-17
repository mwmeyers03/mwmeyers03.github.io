// Mister Mixer • UCF Group 14. KiCad coordinates in mm. Physical packages are illustrative.
(()=>{
const root=$('#pcb'),view=$('#viewport'),canvas=$('#circuit'),ports=$('#ports'),hint=$('#hint'),tip=$('#tip');
const part=$('#partlist'),net=$('#netlist'),selector=$('#board-select');
const catalog={
 dsp:['DSP controller','STM32H755','The STM32 exchanges audio clocks and data with the converters. J1 and J4 mount underneath the board. Joshua Yu designed the MCU schematic.','U2 J7 J1 J4 J6 J5 X3 X4','U2 SAI1_MCLK_A','J4 SAI1_SD_B','J6 SPI3_MOSI'],
 analog:['Analog front end','Eight inputs','Follow channel one from the SSM2019 preamp to the ribbon header. The output stages also live here, including the headphone amplifier.','U16 J3 J11 U11 U15 J2 J5 U34','U16 AIN_1','J11 AIN_8','J11 VOUT_L'],
 adc:['ADC / DAC','Audio conversion','Two PCM1865 converters digitize the eight inputs. The PCM1780 returns a stereo analog signal. Compare the separate analog and digital ground regions.','IC1 IC5 U9 J1 J13 J14 J8 J12','J1 AIN_1','J13 MCLK','IC1 LRCK_ADC'],
 power:['Power supply','Rail distribution','The terminal block receives ±12 V, 5 V and ground. The boost stage supplies phantom power. The KiCad and Gerber outlines agree. Section 8.2 quotes a smaller 60 × 35 mm outline.','IC3 J25 L2 J1 IC1 J29 J23 J24','J25 12V','J1 36V_LDO','J29 3.3V'],
 main:['Combined audio · archive','Before the split','This earlier layout puts preamps and converters on one board. Compare it with the separate analog and ADC / DAC layouts used to address crosstalk.','U16 IC1 IC5 U9 J3 J13 U11 J2'],
 usb:['DSP variant · archive','Alternate debug header','This alternate layout uses J2 for debug. Its silkscreen marks USB as absent. It is a design variant, not a fifth installed board.','U2 J2 J1 J4 J6 J5 X3 X4']
};
let id,parts,tracks,vias,nets,W,H,planes,labels,refs,chips,defaults,release=()=>{};
let selected=-1,wide=false,paused=matchMedia('(prefers-reduced-motion:reduce)').matches,active=true,flat=false,dirty=true;
let zoom=1,yaw=.345,pitch=-.76,layer=0,spread=0,xray=false,t=0,drag=null,dx=0,dy=0,shiftX=0,shiftY=0;
const reset=()=>{zoom=1;yaw=.345;pitch=-.76;shiftX=shiftY=dx=dy=0;dirty=true};
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const names={U2:'STM32H755ZIT6',J7:'JTAG debug',J2:'Debug header',J1:'Power and I²C',J4:'Audio clocks and data',J6:'SPI and I²C',J5:'Rotary encoder',X3:'32.768 kHz crystal',X4:'32 MHz crystal'};
const name=ref=>((id==='dsp'||id==='usb')&&names[ref])||parts[ref].v;
const describe=ref=>packageSize(id,ref);
function updateNet(){
 const n=+net.value,segments=tracks.filter(s=>s[0]===n),length=segments.reduce((a,[,x,y,u,v])=>a+Math.hypot(u-x,v-y),0);
 const pins=chips.flatMap(c=>c.pads.filter(p=>p[4]===n).map(p=>c.ref+'.'+p[5]));
 $('#connection').textContent=n?length.toFixed(2)+' mm routed · '+vias.filter(v=>v[0]===n).length+' vias · '+pins.length+' pads':'No assigned signal';
 const ribbon=$('#ribbon');
 const from=id==='analog'?'J11':id==='adc'?'J1':null;
 const pin=from&&parts[from].pads.find(p=>p[4]===n);
 ribbon.hidden=true;
 if(pin&&/^(AIN_[1-8]|VOUT_[LR])$/.test(nets[n])){
   const next=id==='analog'?'adc':'analog',to=next==='adc'?'J1':'J11',other=mixerBoards[next];
   const match=other.parts[to].pads.find(p=>p[5]===pin[5]&&other.nets[p[4]]===nets[n]);
   if(match){
     ribbon.hidden=false;
     ribbon.textContent='Follow '+nets[n]+' to '+catalog[next][0]+' · '+to+'.'+pin[5]+' →';
     ribbon.onclick=()=>{loadBoard(next);choose(to,match[4]);$('#traces').click();if(matchMedia('(max-width:850px)').matches)view.scrollIntoView({block:'center'})};
   }
 }
 $('#endpoints').textContent=n?pins.join('  ·  '):'';dirty=true;
}
function choose(ref,n){
 part.value=ref;
 const {pads,pkg,back}=parts[ref];
 $('#component-info').textContent=(back?'Back':'Front')+' · '+pkg.replace(/_Pad.*|_HandSolder/,'').replaceAll('_',' ');
 net.replaceChildren();
 const ids=[...new Set(pads.map(p=>p[4]).filter(k=>nets[k]))];
 for(const k of ids)net.add(new Option(nets[k],k));
 net.disabled=!ids.length;
 if(ids.length)net.value=n||defaults[ref]||ids[0];
 updateNet();
}
part.onchange=()=>choose(part.value);net.onchange=updateNet;
$('#mixer-case').onclick=()=>showProject(projects[0]);
$('#plan').onclick=()=>{resetTools();yaw=pitch=0};
const open=i=>{if(!wide)toggle(true);select(-1);choose(chips[i].ref)};
function select(i){
 if(selected===i)return;
 selected=i;dirty=true;tip.hidden=i<0;
 const c=chips[i];
 if(c){const ref=document.createElement('b');ref.textContent=c.ref;tip.replaceChildren(ref,name(c.ref))}
 hint.textContent=c?'Select to inspect connections':catalog[id][0]+' · '+(flat?'Select a component':'Drag to rotate');
}
function pin(c,i){
 const b=document.createElement('button');ports.append(b);c.pin=b;b.className='port';
 b.setAttribute('aria-label',c.ref+' · '+name(c.ref));
 b.onpointerenter=e=>{if(!drag&&e.pointerType==='mouse')select(i)};
 b.onpointerleave=()=>select(-1);b.onfocus=()=>select(i);b.onblur=()=>select(-1);
 b.onclick=e=>{if(!e.detail||!moved)open(i)};
}
function orient(c,x,y,w,h){
 if(c.pin)Object.assign(c.pin.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
 c.px=x;c.py=y;c.ph=h;c.pw=w;
}
function toolTip(){
 if(selected<0)return;
 const c=chips[selected],pad=tip.offsetWidth/2+5;
 tip.style.left=clamp(c.px,pad,view.clientWidth-pad)+'px';
 tip.style.top=Math.max(45,c.py-c.ph*.55-10)+'px';
}
function pick(e){
 const rect=view.getBoundingClientRect();
 let best=-1,dist=Infinity;
 chips.forEach((c,i)=>{
    const x=(e.clientX-rect.left-c.px)/Math.max(7,c.pw/2),y=(e.clientY-rect.top-c.py)/Math.max(7,c.ph/2);
    if(Math.abs(x)<=1&&Math.abs(y)<=1&&x*x+y*y<dist){best=i;dist=x*x+y*y}
 });
 return best;
}
view.addEventListener('click',e=>{if(!moved&&!e.target.closest('.port')){const i=pick(e);if(i>=0)open(i)}});
let renderer,refresh,rear=false;
try{renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})}
catch{flat=true}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();flat=true;loadBoard(id)});
const inspectLabel=$('#inspect').innerHTML;
function showSystem(){
 release();release=()=>{};resetTools();drag=null;chips=[];selected=-1;tip.hidden=true;
 ports.replaceChildren();id='system';
 for(const b of document.querySelectorAll('[data-layout]'))b.setAttribute('aria-pressed',b.dataset.layout===id);
 hint.textContent=flat?'Mister Mixer · All four boards':'Mister Mixer · Drag to rotate';
 canvas.setAttribute('aria-label','Mister Mixer with all four boards connected. Drag or use arrow keys to rotate.');
 $('#inspect').innerHTML=icon('wave')+'Trace mixer';
 try{
   const system=mixerAssembly(flat?flatCanvas():canvas,null,flat?null:renderer,true);
   release=system.dispose;
   refresh=()=>{
     system.pose.angle=flat?0:yaw-.205+(paused?0:.035*Math.sin(t*.32)+dx*.05);
     system.pose.tilt=pitch-.16+(paused?0:.025*Math.sin(t*.57)+dy*.05);
     system.render();
   };
 }catch(e){console.warn(e.message);loadBoard('dsp')}
}
function loadBoard(key){
 if(key==='system'){showSystem();return}
 $('#inspect').innerHTML=inspectLabel;
 release();release=()=>{};id=selector.value=key;
 if(wide&&location.hash.startsWith('#board-'))history.replaceState(null,'','#board-'+id);
 ({parts,tracks,vias,nets,w:W,h:H,planes,labels}=mixerBoards[id]);
 const [title,desc,body,top,...paths]=catalog[id];
 selected=-1;tip.hidden=true;spread=0;drag=null;resetTools();
 ports.replaceChildren();part.replaceChildren();$('#shortcuts').replaceChildren();
 const first=top.split(' ');
 refs=first.concat(Object.keys(parts).filter(k=>!first.includes(k)).sort((a,b)=>a.localeCompare(b,'en',{numeric:true})));
 chips=refs.map(describe);
 defaults={};
 for(const c of chips){
   part.add(new Option(c.ref+'  ·  '+name(c.ref),c.ref));
   const ids=c.pads.map(p=>p[4]).filter(k=>nets[k]);
   defaults[c.ref]=ids.find(k=>!/(GND|^Net-|^[0-9])/.test(nets[k]))||ids[0];
 }
 for(const path of paths){
   const [ref,label]=path.split(' '),n=parts[ref].pads.find(p=>nets[p[4]]===label)?.[4];
   if(!n)continue;
   if(!paths.slice(0,paths.indexOf(path)).some(x=>x.startsWith(ref+' ')))defaults[ref]=n;
   const b=document.createElement('button');b.textContent=label;b.onclick=()=>{choose(ref,n);if(!xray)$('#traces').click()};$('#shortcuts').append(b);
 }
 chips.slice(0,8).forEach(pin);
 for(const b of document.querySelectorAll('[data-layout]'))b.setAttribute('aria-pressed',b.dataset.layout===id);
 $('.board-id').textContent='Mister Mixer / '+title;
 $('#board-title').textContent=desc;$('#board-description').textContent=body;
 $('#board-source').href='https://github.com/joshieyu/DigitalAudioMixer/blob/216d16900177022cc69e2584ac604e2f6f6fe3e2/'+mixerBoards[id].source;
 $('#board-dims').textContent=W+' × '+H+' mm';
 $('.pcbfacts').innerHTML='<span>'+refs.length+' footprints</span><span>'+tracks.length+' tracks</span><span>'+vias.length+' vias</span>';
 hint.textContent=title+' · '+(flat?'Select a component':'Drag to rotate');
 canvas.setAttribute('aria-label',title+'. Drag or use the arrow keys to rotate. Select a part to inspect its nets.');
 choose(refs[0]);
 if(!flat)try{refresh=build(THREE,renderer)}catch(e){console.warn(e.message);flat=true}
 if(flat)fallback();
 dirty=true;
}
selector.onchange=()=>loadBoard(selector.value);
document.querySelectorAll('[data-layout]').forEach(b=>b.onclick=()=>{if(root.hidden)swap(true);if(id!==b.dataset.layout)loadBoard(b.dataset.layout)});
function flatCanvas(){
 flat=true;root.classList.add('flat');$('#motion').hidden=true;
 let still=view.querySelector('.still');
 if(!still){still=document.createElement('canvas');still.className='still';view.prepend(still)}
 return still;
}
function fallback(){
 const still=flatCanvas();
 const ctx=still.getContext('2d');
 refresh=(w,h)=>{
   const scale=Math.min(w*.94/W,h*.84/H)*zoom;
   still.width=w*2;still.height=h*2;
   ctx.translate(w+2*shiftX,h+2*shiftY);ctx.scale(scale*2,-scale*2);
   ctx.fillStyle='#10533e';ctx.fillRect(-W/2,-H/2,W,H);
   const focus=selected>=0?chips[selected]:wide?chips[refs.indexOf(part.value)]:null;
   const n=focus?(selected>=0?defaults[focus.ref]:+net.value):null;
   ctx.lineCap='round';
   for(const [k,x,y,u,v,d,s] of tracks){
     ctx.lineWidth=d+(k===n?.35:0);ctx.strokeStyle=k===n?'#ffe56b':s==='F.Cu'?'#57ae8c':'#b57b60';
     ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
   }
   for(const c of chips){
     const {x,y,w:a,h:b}=c;
     orient(c,w/2+shiftX+scale*x,h/2+shiftY-scale*y,scale*a,scale*b);
     if(!xray){ctx.fillStyle=c.kind==='cap'?'#be985e':'#0b1820';ctx.fillRect(x-a/2,y-b/2,a,b)}
     for(const [u,v,p,q,k] of c.pads){ctx.fillStyle=k===n?'#ffdf59':'#cab87b';ctx.fillRect(u-p/2,v-q/2,p,q)}
     if(c===focus){ctx.strokeStyle='#6bffed';ctx.lineWidth=.35;ctx.strokeRect(x-a/2-.4,y-b/2-.4,a+.8,b+.8)}
   }
 };
}

function build(T,r){
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-10,10,7,-7,.1,600);
 camera.position.z=250;
 const {base,components,core,underside,stack,top,traces,rearMask,face,cube,art}=makePCB(T,r,id);
 scene.add(base);
 const ambient=new T.HemisphereLight(0xe5faff,0x22324e,.61);scene.add(ambient);
 function light(x,y,z,col,v){const l=new T.DirectionalLight(col,v);l.position.set(x,y,z);scene.add(l)}
 light(-7,5,10,0xfff4de,.82);light(2,7,2,0xdcfff4,.34);light(5,-8,1,0x8eb9de,.42);
 // Overlay only tracks on the selected net. Traces through the rear side are projected here as well.
 const overlay=art(2400);overlay.translate(1200,overlay.canvas.height/2);overlay.scale(2400/W,-overlay.canvas.height/H);
 const mark=face(overlay,W,H,0,0,.075,core);mark.renderOrder=2;
 const border=new T.LineSegments(new T.EdgesGeometry(cube),new T.LineBasicMaterial({color:0x73ffe2}));
 base.add(border);
 let lastNet;
 function highlight(key){
   if(key===lastNet)return;
   lastNet=key;overlay.clearRect(-W,-H,2*W,2*H);
   for(const [n,x,y,u,v,width,side] of tracks)if(n===key){
     overlay.lineCap='round';overlay.strokeStyle=side==='F.Cu'?'#7affdb':'#ffc258';
     overlay.lineWidth=Math.max(.42,width+.22);overlay.beginPath();overlay.moveTo(x,y);overlay.lineTo(u,v);overlay.stroke()
   }
   for(const c of chips)for(const [x,y,,,n] of c.pads)if(n===key){overlay.fillStyle='#f5eb8a';overlay.beginPath();overlay.arc(x,y,.55,0,Math.PI*2);overlay.fill()}
   mark.material.map.needsUpdate=true;
 }

 // Orthographic projection also locates keyboard-accessible HTML hit targets.
 const vec=new T.Vector3();
 release=()=>{
   scene.traverse(o=>{
     if(o.isInstancedMesh)o.dispose?.();
     o.geometry?.dispose();
     if(o.material?.map){o.material.map.dispose();o.material.map.image.width=1}
     o.material?.dispose();
   });
   r.renderLists.dispose();
 };
 let lastSize='';
 return (width,height)=>{
   if(!width||!height)return;
   if(lastSize!==width+':'+height){
     r.setPixelRatio(Math.min(2,window.devicePixelRatio*1.8));r.setSize(width,height,false);lastSize=width+':'+height
   }
   if(!paused&&Math.abs(spread-layer)>.003){spread+=.135*(layer-spread);dirty=true}else spread=layer;

   components.position.z=spread*13;underside.visible=!xray;underside.position.z=-spread*49;rearMask.visible=rear;
   stack.forEach((group,i)=>{group.position.z=-1.6-i*.35-(i+1)*spread*12;group.visible=spread>.002});
   top.visible=!xray;traces.visible=xray;components.visible=!xray;
   const c=selected>=0?chips[selected]:wide?chips[refs.indexOf(part.value)]:null;
   border.visible=!!c;
   if(c){
     border.scale.set(c.w+1,c.h+1,.1);border.position.set(c.x,c.y,rear?(c.back?-9.8:-1.7):xray?.18:c.height+components.position.z+.18);
   }
   const key=c&&(selected>=0?defaults[c.ref]:+net.value);
   mark.visible=!!key;mark.position.z=rear?-1.65:.075;mark.material.side=T.DoubleSide;
   if(key)highlight(key);
   const tilt=pitch+(wide||paused?0:.021*Math.sin(t*.57)+dy*.045),ang=yaw+(wide||paused?0:.025*Math.sin(t*.32)+dx*.047);
   base.rotation.set(tilt,rear?Math.PI:0,ang,'XYZ');
   base.updateMatrixWorld();
   const co=Math.abs(Math.cos(ang)),si=Math.abs(Math.sin(ang));
   const tallest=rear?8:Math.max(...chips.map(c=>c.height));
   const sx=(co*W+si*H),sy=(si*W+co*H)*Math.cos(tilt)+(tallest+50*spread)*Math.abs(Math.sin(tilt));
   const scale=Math.min(width*(wide?.92:.967)/sx,height*(wide?.91:.86)/sy)*zoom;
   const x=width/scale/2,y=height/scale/2;
   camera.left=-x;camera.right=x;camera.top=y;camera.bottom=-y;
   camera.position.x=-shiftX/scale;camera.position.y=y*(wide?0:.045)+tallest*.42*Math.abs(Math.sin(tilt))-10*spread+shiftY/scale;
   camera.updateProjectionMatrix();camera.updateMatrixWorld();
   function point(x,y,z){
     vec.set(x,y,z).applyMatrix4(base.matrixWorld).project(camera);
     return [(vec.x+1)*width/2,(1-vec.y)*height/2];
   }

   for(const c of chips){
     const [u,v]=point(c.x,c.y,rear?(c.back?-9.5:-1.7):xray?0:c.height+components.position.z);
     orient(c,u,v,scale*(c.w+1.5),scale*((c.h+1.2)*Math.cos(tilt)+.6));
   }
   r.render(scene,camera);
 }
}
let moved=false;
view.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return;
  moved=false;
  if(flat)return;
  drag={x:e.clientX,y:e.clientY,ang:yaw,tilt:pitch,sx:shiftX,sy:shiftY,pan:(flat||e.shiftKey)&&wide};
});
view.addEventListener('pointermove',e=>{
 if(!e.isPrimary)return;
 if(drag){
   const a=e.clientX-drag.x,b=e.clientY-drag.y;
   if(Math.abs(a)+Math.abs(b)>5){
     if(!moved)view.setPointerCapture(e.pointerId);
     moved=true;select(-1);
     if(drag.pan){shiftX=drag.sx+a;shiftY=drag.sy+b}
     else if(!flat){yaw=drag.ang+a*.007;pitch=clamp(drag.tilt-b*.006,-1.24,0)}
   }
 }else if(e.pointerType==='mouse'){
   if(wide&&!e.target.closest('.port'))select(pick(e));
   const rect=view.getBoundingClientRect();
   dx=((e.clientX-rect.left)/rect.width-.5)*2;dy=((e.clientY-rect.top)/rect.height-.5)*2;
 }
 dirty=true;
});
window.addEventListener('pointerup',()=>{drag=null});
view.onpointercancel=()=>{drag=null};
view.onpointerleave=()=>{dx=dy=0;dirty=true;select(-1)};
view.addEventListener('wheel',e=>{
 if(wide){e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.0013),.62,8);dirty=true}
},{passive:false});
canvas.onkeydown=e=>{
 if(e.key.startsWith('Arrow')){
   e.preventDefault();
   yaw+=e.key==='ArrowLeft'?-.09:e.key==='ArrowRight'?.09:0;
   pitch=clamp(pitch+(e.key==='ArrowUp'?.08:e.key==='ArrowDown'?-.08:0),-1.24,0);
   dirty=true
 }
 if(e.key==='Home')reset();
};
function toggle(flag){
 if(!flag&&location.hash.startsWith('#board-'))history.replaceState(null,'',location.pathname+location.search+'#top');
 wide=flag;select(-1);root.classList.toggle('wide',flag);
 if(flag){
   root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Project board inspector');
   document.body.append(root);
   $('main').inert=$('header').inert=$('footer').inert=true;
   $('#leave').focus();root.scrollTop=0;
 }else{
   $('main').inert=$('header').inert=$('footer').inert=false;
   root.removeAttribute('role');root.removeAttribute('aria-modal');
   $('.exhibit').prepend(root);$('#inspect').focus({preventScroll:true});
   resetTools();
 }
 reset();dirty=true;
}
function resetTools(){
 reset();xray=false;layer=0;rear=false;$('#rear').setAttribute('aria-pressed','false');
 $('#explode').setAttribute('aria-pressed','false');$('#traces').setAttribute('aria-pressed','false')
}
$('#inspect').onclick=()=>{if(id==='system')location.href='mixer/index.html';else toggle(true)};$('#leave').onclick=()=>toggle(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&wide&&!dialog.open&&!e.defaultPrevented)toggle(false)});
$('#home-view').onclick=()=>resetTools();
$('#locate').onclick=()=>{
 reset();yaw=pitch=0;layer=spread=0;rear=false;$('#rear').setAttribute('aria-pressed','false');$('#explode').setAttribute('aria-pressed','false');
 const c=chips[refs.indexOf(part.value)];
 const size=Math.max(c.w,c.h,5);
 const fit=Math.min(view.clientWidth*(flat?.94:.92)/W,view.clientHeight*(flat?.84:.91)/H);
 zoom=clamp(.4*Math.min(view.clientWidth,view.clientHeight)/(size*fit),1,8);
 shiftX=-c.x*fit*zoom;shiftY=c.y*fit*zoom;
 if(matchMedia('(max-width:850px)').matches)view.scrollIntoView({block:'center'});
};
$('#rear').onclick=e=>{const on=!rear;resetTools();rear=on;spread=0;e.currentTarget.setAttribute('aria-pressed',rear);dirty=true};
$('#explode').onclick=e=>{if(rear)resetTools();if(!layer&&pitch>-.4)pitch=-.84;layer=layer?0:1;e.currentTarget.setAttribute('aria-pressed',!!layer);if(layer&&xray)$('#traces').click();dirty=true};
$('#traces').onclick=e=>{if(rear)resetTools();xray=!xray;e.currentTarget.setAttribute('aria-pressed',xray);if(xray&&layer)$('#explode').click();dirty=true};
$('#plus').onclick=()=>{zoom=Math.min(8,zoom*1.2);dirty=true};
$('#less').onclick=()=>{zoom=Math.max(.62,zoom/1.2);dirty=true};
function swap(board){
 root.hidden=!board;$('.signal').hidden=board;
 $('#board-switch').setAttribute('aria-pressed',board);$('#scope-switch').setAttribute('aria-pressed',!board);
 $('#motion').hidden=!board||flat;$('#layout-tabs').hidden=!board;$('#inspect').hidden=!board;dirty=true;
}
$('#board-switch').onclick=()=>swap(true);$('#scope-switch').onclick=()=>swap(false);
function play(){
 $('#motion').setAttribute('aria-label',paused?'Play board animation':'Pause board animation');
 $('#motion').innerHTML=icon(paused?'play':'pause');
}
$('#motion').onclick=()=>{paused=!paused;dirty=true;play()};
let last=0;
function loop(now){
 requestAnimationFrame(loop);
 if(!active||root.hidden||dialog.open||!view.clientWidth)return;
 if((!paused&&!flat&&!wide&&now-last>(id==="system"?64:40))||dirty){
   if(!paused&&!drag)t+=Math.min(.07,(now-last)/1000);last=now;dirty=false;
   refresh(view.clientWidth,view.clientHeight);toolTip()
 }
}
new ResizeObserver(()=>{dirty=true}).observe(view);
new IntersectionObserver(([e])=>{active=e.isIntersecting;dirty=true}).observe(view);
loadBoard(location.hash.startsWith('#board-')?'dsp':'system');
swap(true);play();requestAnimationFrame(loop);
function openBoard(key){
 if(!Object.hasOwn(catalog,key))return;
 swap(true);if(key!==id)loadBoard(key);if(!wide)toggle(true);
}
function routeBoard(){
 if(location.hash.startsWith('#board-')){
   const [key,ref,pin]=location.hash.slice(7).split('/');
   openBoard(key);
   if(key!==id||!wide||!Object.hasOwn(parts,ref))return;
   const pad=parts[ref].pads.find(p=>p[5]===pin&&nets[p[4]]);
   if(pad){choose(ref,pad[4]);if(!xray)$('#traces').click()}
 }
 else if(wide&&!dialog.open&&!location.hash.startsWith('#project-'))toggle(false);
}
window.addEventListener('hashchange',routeBoard);
document.addEventListener('click',e=>{
 const link=e.target.closest('[data-board-open]');if(!link)return;
 e.preventDefault();
 if(dialog.open)dialog.close();
 history.replaceState(null,'','#board-'+link.dataset.boardOpen);
 openBoard(link.dataset.boardOpen);
});
routeBoard();
})();
