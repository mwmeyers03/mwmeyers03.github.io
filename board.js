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
function describe(ref){
 const {at,pads,pkg,back,a}=parts[ref],xs=pads.map(p=>p[0]),ys=pads.map(p=>p[1]);
 const minX=Math.min(...xs),minY=Math.min(...ys),maxX=Math.max(...xs),maxY=Math.max(...ys);
 let [x,y]=at, w=maxX-minX+1,h=maxY-minY+1,height=1,kind='chip';
 const middle=()=>{x=(minX+maxX)/2;y=(minY+maxY)/2};
 const size=(u,v,z)=>{[w,h]=a%180?[v,u]:[u,v];height=z};
 if(ref[0]==='H'){kind='hole';size(3.2,3.2,0)}
 else if(ref==='U2'){kind='mcu';size(20,20,1.65)}
 else if(ref[0]==='X'){kind='xtal';size(ref==='X3'?3.2:2,1.6,.8)}
 else if(pkg.includes('Jack_XLR')){kind='xlr';middle();size(26,26,24)}
 else if(pkg.startsWith('ACJ')){kind='jack';x-=5.525;y+=5.525;size(14,14,16)}
 else if(pkg.startsWith('TerminalBlock')){kind='terminal';middle();size(20,8,10)}
 else if(ref[0]==='J'){
   kind=pkg.includes('Socket')?'socket':pads.length===20?'shroud':'header';middle();
   const wideRow=maxX-minX>maxY-minY;
   w=maxX-minX+(kind==='shroud'?(wideRow?9.9:6.4):2.54);
   h=maxY-minY+(kind==='shroud'?(wideRow?6.4:9.9):2.54);height=back?1:8.6;
 }else if(pkg.startsWith('CP_Elec')){
   const [d,z]=pkg.slice(8).split('x').map(Number);kind='can';size(d,d,z);
 }else if(/^(IC|U)/.test(ref)){
   kind='ic';size(...(pkg.startsWith('SOT230')?[3.6,6.5,1.7]:pads.length===30?[4.4,7.8,1.2]:pads.length===16?[3.9,4.9,1.2]:pads.length===5?[1.6,2.9,1.2]:pkg.startsWith('HV')||pkg.startsWith('SOP65')?[3,3,1]:[3.9,4.9,1.6]));
 }else{
   kind=ref[0]==='L'?'coil':ref.startsWith('DZ')||ref==='D1'&&id==='power'?'diode':ref[0]==='D'?'led':ref[0]==='C'?'cap':'res';
   size(...(kind==='coil'?[3,3,2]:kind==='diode'?[4.5,3.6,2]:pkg.includes('0402')?[1,.5,.46]:pkg.includes('0603')?[1.6,.8,.8]:pkg.includes('2512')?[6.3,3.2,.6]:[2,1.25,kind==='res'?.45:1]));
 }
 return {ref,x,y,w,h,height,pads,kind,back};
}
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
function loadBoard(key){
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
function pour(ctx,side,color){
 for(const [s,n,p] of planes)if(s===side){
   ctx.beginPath();for(let i=0;i<p.length;i+=2)ctx.lineTo(p[i]/100,p[i+1]/100);
   ctx.fillStyle=color(n);ctx.fill('evenodd');
 }
}
function fallback(){
 flat=true;root.classList.add('flat');$('#motion').hidden=true;
 let still=view.querySelector('.still');
 if(!still){still=document.createElement('canvas');still.className='still';view.prepend(still)}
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
 const base=new T.Group(), underside=new T.Group(), components=new T.Group(), copper=new T.Group(), core=new T.Group();
 scene.add(base);base.add(components,copper,core,underside);
 let rng=753;
 const rand=()=> (rng=rng*16807%2147483647)/2147483647;
 const ambient=new T.HemisphereLight(0xe5faff,0x22324e,.61);scene.add(ambient);
 function light(x,y,z,col,v){const l=new T.DirectionalLight(col,v);l.position.set(x,y,z);scene.add(l)}
 light(-7,5,10,0xfff4de,.82);light(2,7,2,0xdcfff4,.34);light(5,-8,1,0x8eb9de,.42);
 const flatMat=color=>new T.MeshBasicMaterial({color});
 const metal=(color,specular=0x829aab,shininess=28)=>new T.MeshPhongMaterial({color,specular,shininess});
 const black=metal(0x0b0d10,0x15191e),dark=metal(0x070e16,0x141b21),gold=metal(0xe79c36,0x633f15,20),
 solder=metal(0x839497,0x384042,19),edge=metal(0x0c494c),ceramic=metal(0x977354,0x392d22),
 plastic=metal(0x11151a,0x090d11),white=flatMat(0xc5e6dc),aqua=flatMat(0x52fff0);
 const cube=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(.5,.5,1,28);cyl.rotateX(Math.PI/2);
 const batches=[],dummy=new T.Object3D();
 function put(mat,x,y,z,w,h,d,shape=cube,group=components,rot=0){
   let b=batches.find(b=>b.mat===mat&&b.shape===shape&&b.group===group);
   if(!b){b={mat,shape,group,transforms:[]};batches.push(b)}
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,0,rot);dummy.updateMatrix();b.transforms.push(dummy.matrix.clone());
 }
 const disc=(mat,x,y,z,d,h,group)=>put(mat,x,y,z,d,d,h,cyl,group);
 const box=(mat,x,y,z,w,h,d)=>put(mat,x,y,z,w,h,d);
 function tex(w,h){
   const el=document.createElement('canvas');el.width=w;el.height=h;return el.getContext('2d');
 }
 function texture(ctx){
   const map=new T.CanvasTexture(ctx.canvas);map.anisotropy=Math.min(8,r.capabilities.getMaxAnisotropy());return map;
 }
 function face(ctx,w,h,x,y,z,group){
   const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture(ctx),transparent:true,depthWrite:false}));
   m.position.set(x,y,z);group.add(m);return m;
 }
 // Build separate meshes for the solder mask and each of four copper layers.
 const panel=(color,z,d,group=core)=>put(metal(color,0x11151a),0,0,z,W,H,d,cube,group);
 const art=n=>tex(n,Math.round(n*H/W));
 const mask=art(3000),back=art(1450),xrayArt=art(2240),plane=art(1400),plane2=art(1400);
 function plot(ctx,type){
   const normal=type===0,bottom=type===1,view=type===2,inner=type>=3;
   ctx.translate(ctx.canvas.width/2,ctx.canvas.height/2);ctx.scale(ctx.canvas.width/W,-ctx.canvas.height/H);
   const fill=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x-w/2,y-h/2,w,h)};
   const dot=(x,y,d,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,d/2,0,Math.PI*2);ctx.fill()};
   function silk(str,x,y,h=1.15,a=0,color='#e8efe3'){
    ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(.01,-.01);ctx.fillStyle=color;
    ctx.font='500 '+h*100+'px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(str,0,0);ctx.restore()
   }
   fill(0,0,W,H,normal?'#116146':view?'#081921':inner?'#2c2923':'#113340');
   if(inner)pour(ctx,type===3?'In1.Cu':'In2.Cu',n=>nets[n]==='DGND'?'#d99157':'#b6693d');
   if(normal)pour(ctx,'F.Cu',()=> '#227657');
   if(normal){
     const light=ctx.createLinearGradient(-40,30,0,-50);
     light.addColorStop(0,'#9ace9c33');light.addColorStop(.5,'#08302314');light.addColorStop(1,'#00291d83');fill(0,0,W,H,light);
     for(let i=0;i<48000;i++)fill((rand()-.5)*W,(rand()-.5)*H,.089,.095,'#c0dcbf14');
   }
   ctx.lineCap='round';
   if(!inner)for(let border of [true,false])for(const [,x,y,u,v,width,layer] of tracks){
    const b=layer==='B.Cu';if(!view&&bottom!==b)continue;
    ctx.strokeStyle=border?(normal?'#0c3d30':'#08191b'):normal?'#398762':b?'#cf8353':'#50acb1';
    ctx.lineWidth=width+(border?(normal?.45:.26):view?.075:0);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
   }
   for(const [,x,y,size,hole] of vias){
     dot(x,y,size+.24,normal?'#0a412d':'#0c2727');dot(x,y,size,normal?'#959454':'#e6ae64');dot(x,y,hole,'#03100d')
   }
   for(const {ref,x,y,w,h,pads,height,kind,back:rear} of chips){
    for(const [px,py,pw,ph,,,drill] of pads){
     if(drill){dot(px,py,pw+.25,'#112d23');dot(px,py,pw,'#dbb65d');dot(px,py,drill,'#08151a')}
     else if(!bottom&&!inner)fill(px,py,pw,ph,view?'#afbab8':'#bfc7bb');
    }
    if(!normal||rear||kind==='hole')continue;
    const head=ref[0]==='J',mcu=ref==='U2';
    const width=w;
    const tall=h;
    ctx.strokeStyle='#d8e7ca';ctx.lineWidth=.15;ctx.strokeRect(x-width/2-.34,y-tall/2-.34,width+.68,tall+.68);
    if(!mcu)silk(ref,x,y+tall/2+.93,head?1.25:.9);
    ctx.save();ctx.shadowBlur=head?60:mcu?38:9;ctx.shadowOffsetX=height*6;ctx.shadowOffsetY=height*10;
    ctx.shadowColor='#000b';fill(x,y,width,tall,'#021e16aa');ctx.restore();
   }
   if(!normal)return;
   for(const [text,x,y,a,size,align] of labels){
     const lines=text.split('\n');
     ctx.save();ctx.translate(x,y);ctx.rotate(a*Math.PI/180);ctx.scale(.01,-.01);
     ctx.textAlign=align.includes('left')?'left':align.includes('right')?'right':'center';
     ctx.font='bold '+size*124+'px monospace';ctx.fillStyle='#e2f3dc';ctx.textBaseline='middle';
     const start=align.includes('bottom')?.5-lines.length:align.includes('top')?.5:(1-lines.length)/2;
     lines.forEach((line,i)=>ctx.fillText(line,0,(i+start)*size*158));ctx.restore();
   }
 }
 plot(mask,0);plot(back,1);plot(xrayArt,2);plot(plane,3);plot(plane2,4);
 panel(0x937335,-.8,1.53);
 const top=face(mask,W,H,0,0,0,core),traces=face(xrayArt,W,H,0,0,.017,core);
 const rearMask=face(back,W,H,0,0,-1.58,core);rearMask.rotation.y=Math.PI;
 rearMask.material.map.repeat.x=-1;rearMask.material.map.offset.x=1;
 const stack=[];
 for(let i=1;i<=3;i++){
   const group=new T.Group();stack.push(group);base.add(group);
   panel(i===3?0x06543b:0x7c5632,-.20,.35,group);face(i===3?back:i===2?plane2:plane,W,H,0,0,0,group);
 }
 const nylon=metal(0x202224,0x222325),tin=metal(0xb9bcbc,0x6e6a66,14),lead=metal(0x99712f,0xbdaa74,10),resin=metal(0x202123,0x131417);
 const tipShape=new T.CylinderGeometry(.22,.5,1,4);tipShape.rotateY(Math.PI/4);tipShape.rotateX(Math.PI/2);
 for(const {ref,x,y,w,h,pads,kind,back,height} of chips){
   if(ref==='U2'){
     box(black,x,y,.7,19.96,19.96,1.01);box(resin,x,y,1.3,20,20,.43);box(resin,x,y,1.55,19.85,19.85,.17);
     for(const [px,py,pw,ph] of pads){
       const hor=pw>ph,s=Math.sign(hor?px-x:py-y);
       const leg=(m,offset,z,a,b,d)=>box(m,px+(hor?s*offset:0),py+(hor?0:s*offset),z,hor?a:b,hor?b:a,d);
       leg(solder,.04,.06,1.41,.30,.09);leg(tin,-.58,.78,.62,.21,.13);
       leg(tin,-.29,.49,.14,.21,.66);leg(tin,.05,.19,.74,.23,.14);
     }
     const ctx=tex(800,800);
     ctx.fillStyle='#b7b6ac';ctx.font='58px monospace';ctx.fillText('STM32H755',118,335);
     ctx.fillText('ZIT6',118,411);ctx.fillStyle='#868882';ctx.font='42px monospace';ctx.fillText('LQFP144',118,564);
     ctx.font='bold italic 64px sans-serif';ctx.fillText('ARM',505,207);
     ctx.fillStyle='#a4a598';
     for(let i=0;i<14;i++)for(let j=0;j<14;j++)if(rand()>.50||i===0||j===13)ctx.fillRect(498+i*12,436+j*12,11,11);
     face(ctx,19.8,19.8,x,y,1.64,components);
     for(const d of [-1,1]){disc(black,x+d*8.2,y-d*8.2,1.641,1.52,.01);disc(nylon,x+d*8.2,y-d*8.2,1.652,1.23,.01)}
     disc(dark,x-8.24,y+6.33,1.65,.62,.018);
   }else if(kind==='xlr'||kind==='jack'){
     const big=kind==='xlr',d=big?24:13;
     box(black,x,y,height*.36,w,h,height*.72);
     disc(nylon,x,y,height*.72,d,height*.43);
     disc(big?black:tin,x,y,height*.95,d*.93,height*.09);
     disc(dark,x,y,height,d*.76,.2);
     disc(nylon,x,y,height+.12,big?10:8,.13);
     disc(black,x,y,height+.22,6.35,.1);
     if(big)for(const [a,b] of [[-6,3],[6,3],[0,-6]]){
        disc(tin,x+a,y+b,height+.14,3,.2);disc(black,x+a,y+b,height+.26,2.4,.05);
     }
   }else if(kind==='terminal'){
     const shell=metal(0x16855c,0x1f4836);
     box(shell,x,y,4.25,w,h,8.5);
     for(const [u,v] of pads){
       box(shell,u,v,9,4.85,7.2,2);disc(dark,u,v,10,3.8,.1);disc(tin,u,v,10.1,3.45,.1);
       put(black,u,v,10.18,3,.51,.07,cube,components,.4);box(black,u,v-4,4,3.7,.2,4);
     }
   }else if(kind==='can'){
     box(black,x,y,.4,w,h,.8);disc(tin,x,y,height/2+.32,w,height-.6);disc(solder,x,y,height+.06,w*.95,.09);
     box(black,x-w*.3,y,height+.12,w*.14,w*.64,.05);
     box(tin,x,y,height+.13,w*.08,w*.84,.07);box(tin,x,y,height+.13,w*.84,w*.08,.07);
   }else if(kind==='ic'){
     for(const [u,v,p,q] of pads){
       box(solder,u,v,.12,p,q,.16);
       const a=clamp(u,x-w*.46,x+w*.46),b=clamp(v,y-h*.46,y+h*.46);
       box(tin,(u+a)/2,(v+b)/2,.29,Math.abs(u-a)+p*.65,Math.abs(v-b)+q*.65,.22);
     }
     box(black,x,y,height*.45,w,h,height*.65);
     box(resin,x,y,height*.85,w*.98,h*.97,height*.3);
     disc(dark,x+Math.sign(pads[0][0]-x)*w*.36,y+Math.sign(pads[0][1]-y)*h*.35,height+.03,.42,.05);
     if(Math.max(w,h)>4){
       const ctx=tex(400,205);ctx.fillStyle='#c4cbbf';ctx.font='46px monospace';ctx.textAlign='center';
       ctx.fillText(parts[ref].v.slice(0,11),200,118,370);
       const label=face(ctx,Math.max(w,h)*.94,Math.min(w,h)*.72,x,y,height+.035,components);
       if(h>w)label.rotation.z=Math.PI/2;
     }
   }else if(kind==='hole'){
     disc(solder,x,y,.025,4.2,.05,core);disc(dark,x,y,.06,3.2,.04,core);
   }else if(back){
     for(const [u,v] of pads){
        put(nylon,u,v,-2.86,2.5,2.5,2.5,cube,underside);put(lead,u,v,-6.75,.64,.64,5.9,cube,underside);
        disc(tin,u,v,.1,.95,.22);box(solder,u,v,.6,.61,.61,1.12);
     }
   }else if(ref[0]==='J'){
     const shroud=kind==='shroud',socket=kind==='socket';
     if(shroud){
       box(black,x,y,1.14,w,h,2.25);
       for(const s of [-1,1]){
        box(nylon,x+s*(w/2-.56),y,4.39,1.12,h,8.77);
        box(nylon,x+s*(w/4+1.03),y-h/2+.5,4.39,w/2-2.06,1,8.77);
       }
       box(nylon,x,y+h/2-.5,4.39,w,1,8.77);
       box(dark,x,y,2.26,w-2,h-2,.05);
     }
     for(const [u,v] of pads){
       box(solder,u,v,-1.86,.67,.67,3.48);
       if(socket){
         box(nylon,u,v,4.05,2.5,2.5,8.1);box(black,u,v,8.12,1.73,1.73,.05);box(lead,u,v,8.16,1.11,1.11,.05);box(dark,u,v,8.19,.92,.92,.03);
       }else{
         if(!shroud){box(nylon,u,v,1.31,2.48,2.48,2.54);box(black,u,v,2.63,2.19,2.19,.11)}
         box(lead,u,v,5.26,.64,.64,5.85);put(gold,u,v,8.40,.93,.93,.47,tipShape);
       }
     }
   }else if(ref[0]==='X'){
     const l=ref==='X3'?3.2:2.0;box(black,x,y,.24,l,1.55,.46);box(tin,x,y,.56,l,1.58,.29);box(solder,x,y,.746,l-.3,1.27,.1);
   }else{
     const vert=w<h,d=height;
     box(kind==='cap'?ceramic:kind==='led'?gold:kind==='coil'?nylon:black,x,y,.11+d/2,w,h,d);
     for(const [px,py,pw,ph] of pads){
       box(solder,px,py,.08,pw,ph,.15);box(tin,x+(px-x)*.77,y+(py-y)*.77,.13+d/2,vert?w:Math.min(.42,w*.22),vert?Math.min(.42,h*.22):h,d+.025);
     }
   }
 }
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

 batches.forEach(({mat,shape,group,transforms})=>{
   const instances=new T.InstancedMesh(shape,mat,transforms.length);
   transforms.forEach((m,i)=>instances.setMatrixAt(i,m));instances.frustumCulled=false;group.add(instances)
 });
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
$('#inspect').onclick=()=>toggle(true);$('#leave').onclick=()=>toggle(false);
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
 if((!paused&&!flat&&!wide&&now-last>40)||dirty){
   if(!paused&&!drag)t+=Math.min(.07,(now-last)/1000);last=now;dirty=false;
   refresh(view.clientWidth,view.clientHeight);toolTip()
 }
}
new ResizeObserver(()=>{dirty=true}).observe(view);
new IntersectionObserver(([e])=>{active=e.isIntersecting;dirty=true}).observe(view);
loadBoard('dsp');
swap(true);play();requestAnimationFrame(loop);
function openBoard(key){
 if(!Object.hasOwn(catalog,key))return;
 swap(true);if(key!==id)loadBoard(key);if(!wide)toggle(true);
}
function routeBoard(){
 if(location.hash.startsWith('#board-'))openBoard(location.hash.slice(7));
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
