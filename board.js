// Mister Mixer DSP board. Coordinates in mm, extracted from Group 14's KiCad layout.
(()=>{
const root=$('#pcb'),view=$('#viewport'),canvas=$('#circuit'),ports=$('#ports'),hint=$('#hint'),tip=$('#tip');
const {parts,tracks,vias,nets,w:W,h:H}=layoutData;
const names={U2:'STM32H755ZIT6',J7:'JTAG debug',J1:'Power and I²C',J4:'Audio clocks and data',J6:'SPI and I²C',J5:'Rotary encoder',X3:'32.768 kHz crystal',X4:'32 MHz crystal'};
const defaults={U2:23,J4:29,J1:55,J7:14,J6:35,J5:124,X3:4,X4:6};
const name=id=>names[id]||((id[0]==='C'?'Capacitor · ':'Resistor · ')+parts[id].v);
const refs=Object.keys(names).concat(Object.keys(parts).filter(x=>!names[x]).sort((a,b)=>a.localeCompare(b,'en',{numeric:true})));
const part=$('#partlist'),net=$('#netlist');
let selected=-1,wide=false,paused=matchMedia('(prefers-reduced-motion:reduce)').matches,active=true,flat=false,dirty=true;
let zoom=1,yaw=.345,pitch=-.76,layer=0,spread=0,xray=false,t=0,drag=null,dx=0,dy=0,shiftX=0,shiftY=0;
const reset=()=>{zoom=1;yaw=.345;pitch=-.76;shiftX=shiftY=dx=dy=0;dirty=true};
const chips=refs.map(ref=>{
 const {at,pads}=parts[ref],head=ref[0]==='J',mcu=ref==='U2';
 const xs=pads.map(p=>p[0]),ys=pads.map(p=>p[1]);
 const x=head?(Math.max(...xs)+Math.min(...xs))/2:at[0],y=head?(Math.max(...ys)+Math.min(...ys))/2:at[1];
 const w=head?Math.max(...xs)-Math.min(...xs)+(ref==='J7'?9.9:2.54):mcu?20:3;
 const h=head?Math.max(...ys)-Math.min(...ys)+(ref==='J7'?6.4:2.54):mcu?20:2;
 const height=head?8.6:mcu?1.65:.9;
 part.add(new Option(ref+'  ·  '+name(ref),ref));
 return {ref,x,y,w,h,height,pads};
});
function updateNet(){
 const n=+net.value,segments=tracks.filter(s=>s[0]===n),length=segments.reduce((a,[,x,y,u,v])=>a+Math.hypot(u-x,v-y),0);
 const pins=chips.flatMap(c=>c.pads.filter(p=>p[4]===n).map(p=>c.ref+'.'+p[5]));
 $('#connection').textContent=segments.length?length.toFixed(2)+' mm routed · '+vias.filter(v=>v[0]===n).length+' vias · '+pins.length+' pads':'One pad · No routed segments in this layout';
 $('#endpoints').textContent=pins.join('  ·  ');dirty=true;
}
function choose(id){
 part.value=id;
 const {pads,v}=parts[id];
 $('#component-info').textContent=(id==='U2'?'LQFP-144 · 0.5 mm pitch':id[0]==='J'?pads.length+' pins · 2.54 mm pitch':id[0]==='X'?v:id[0]==='C'?'0603 · Chip capacitor':'0805 · Chip resistor');
 net.replaceChildren();
 const ids=[...new Set(pads.map(p=>p[4]).filter(n=>nets[n]))];
 for(const n of ids)net.add(new Option(nets[n],n));
 net.value=defaults[id]||ids[0];updateNet();
}
choose('U2');
part.onchange=()=>choose(part.value);net.onchange=updateNet;
$('#mixer-case').onclick=()=>showProject(projects[0]);
$('#plan').onclick=()=>{resetTools();yaw=pitch=0};
const open=i=>{if(!wide)toggle(true);choose(chips[i].ref)};
function select(i){
 if(selected===i)return;
 selected=i;dirty=true;tip.hidden=i<0;
 const c=chips[i];
 if(c)tip.innerHTML='<b>'+c.ref+'</b>'+name(c.ref);
 hint.textContent=c?'Select to inspect connections':flat?'Mister Mixer · Select a component':'Mister Mixer · Select a part or drag to rotate';
}
chips.slice(0,8).forEach((c,i)=>{
 const b=document.createElement('button');ports.append(b);c.pin=b;b.className='port';
 b.setAttribute('aria-label',c.ref+' · '+name(c.ref));
 b.onpointerenter=e=>{if(!drag&&e.pointerType==='mouse')select(i)};
 b.onpointerleave=()=>select(-1);b.onfocus=()=>select(i);b.onblur=()=>select(-1);
 b.onclick=e=>{if(!e.detail||!moved)open(i)};
});

const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
function orient(c,x,y,w,h){
  Object.assign(c.pin.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
  c.px=x;c.py=y;c.ph=h;
}
function toolTip(){
 if(selected<0)return;
 const c=chips[selected],pad=tip.offsetWidth/2+5;
 tip.style.left=clamp(c.px,pad,view.clientWidth-pad)+'px';
 tip.style.top=Math.max(45,c.py-c.ph*.55-10)+'px';
}
let renderer,refresh;
function fallback(){
 flat=true;root.classList.add('flat');
 
 $('#motion').hidden=true;
 const img=document.createElement('img');img.className='still';img.alt='MM–04 project board';img.src='assets/board.webp';view.prepend(img);
 hint.textContent='Mister Mixer � Select a part';
 refresh=(w,h)=>{
   const size=Math.min(w/1400,h/900);
   chips.slice(0,8).forEach((c,i)=>{
     const [x,y,a,b]=fallbackMap[i];
     orient(c,w/2+(x-700)*size,h/2+(y-450)*size,a*size,b*size)
   });
 };
}

const fallbackMap=[[748,489,194,144],[217,379,309,72],[243,591,36,179],[498,524,36,179],[1010,239,36,179],[1179,318,59,30],[488,360,41,26],[594,553,41,26]];
try{
 renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
 refresh=build(THREE,renderer);
}catch(e){console.warn(e.message);fallback()}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(!flat)fallback();dirty=true});
function build(T,r){
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-10,10,7,-7,.1,600);
 camera.position.z=250;
 const base=new T.Group(), components=new T.Group(), copper=new T.Group(), core=new T.Group();
 scene.add(base);base.add(components,copper,core);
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
 const mask=tex(3271,1470),back=tex(1963,882),xrayArt=tex(2617,1176),plane=tex(1308,588);
 function plot(ctx,type){
   const normal=type===0,bottom=type===1,view=type===2,inner=type===3;
   ctx.translate(ctx.canvas.width/2,ctx.canvas.height/2);ctx.scale(ctx.canvas.width/W,-ctx.canvas.height/H);
   const fill=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x-w/2,y-h/2,w,h)};
   const dot=(x,y,d,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,d/2,0,Math.PI*2);ctx.fill()};
   function silk(str,x,y,h=1.15,a=0,color='#e8efe3'){
    ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(.01,-.01);ctx.fillStyle=color;
    ctx.font='500 '+h*100+'px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(str,0,0);ctx.restore()
   }
   fill(0,0,W,H,normal?'#116146':view?'#081921':inner?'#9b552b':'#113340');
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
   for(const {ref,x,y,w,h,pads,height} of chips){
    for(const [px,py,pw,ph,,,drill] of pads){
     if(drill){dot(px,py,pw+.25,'#112d23');dot(px,py,pw,'#dbb65d');dot(px,py,drill,'#08151a')}
     else if(!bottom&&!inner)fill(px,py,pw,ph,view?'#afbab8':'#bfc7bb');
    }
    if(!normal)continue;
    const head=ref[0]==='J',mcu=ref==='U2';
    const width=head||mcu?w:pads[0][2]+Math.abs(pads[0][0]-pads[1][0]);
    const tall=head||mcu?h:pads[0][3]+Math.abs(pads[0][1]-pads[1][1]);
    ctx.strokeStyle='#d8e7ca';ctx.lineWidth=.15;ctx.strokeRect(x-width/2-.34,y-tall/2-.34,width+.68,tall+.68);
    if(!head&&!mcu)silk(ref,x,y+tall/2+.93,.9);
    ctx.save();ctx.shadowBlur=head?60:mcu?38:9;ctx.shadowOffsetX=height*6;ctx.shadowOffsetY=height*10;
    ctx.shadowColor='#000b';fill(x,y,width,tall,'#021e16aa');ctx.restore();
   }
   if(!normal)return;
   silk('Mister Mixer',-41,-19,2.75);silk('DSP/MCU Board',-41,-22,1.98);silk('V1',-41,-24.6,1.6);
   silk('JTAG PIN HEADER',-55,16.5,1.21);silk('POWER / GND',-61,-8,1.25,Math.PI/2);
   silk('CLOCK / DATA',-30.75,-8,1.25,Math.PI/2);silk('J6   SPI / I2C',45.9,15,1.18,Math.PI/2);
   silk('ROTARY ENCODER',55,-13,1.26);silk('STM32H755',3.5,-26,1.48);silk('U2',-8.7,5.55,1.2);
   dot(-7.6,4.8,.68,'#fff6d7');silk('J5',62,-3.8);silk('J7',-29,26.6);
   for(const [ref,labels] of Object.entries({J4:['MCLK','SD','FS','SCK','','','FS','SD','MCLK','SCK'],J1:['GND','','5V','','','SDA','SCL','','3V3',''],J6:['MOSI','MISO','SCK','','CH1','GND','CH2','','SDA','SCL']})){
     parts[ref].pads.forEach(([x,y],i)=>silk(labels[i],x+(ref==='J6'?-4:4),y,1.07))
   }
 }
 plot(mask,0);plot(back,1);plot(xrayArt,2);plot(plane,3);
 panel(0x937335,-.8,1.53);
 const top=face(mask,W,H,0,0,0,core),traces=face(xrayArt,W,H,0,0,.017,core);
 const stack=[];
 for(let i=1;i<=3;i++){
   const group=new T.Group();stack.push(group);base.add(group);
   panel(i===3?0x06543b:0x7c5632,-.20,.35,group);face(i===3?back:plane,W,H,0,0,0,group);
 }
 const nylon=metal(0x202224,0x222325),tin=metal(0xb9bcbc,0x6e6a66,14),lead=metal(0x99712f,0xbdaa74,10),resin=metal(0x202123,0x131417);
 const tipShape=new T.CylinderGeometry(.22,.5,1,4);tipShape.rotateY(Math.PI/4);tipShape.rotateX(Math.PI/2);
 for(const {ref,x,y,w,h,pads} of chips){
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
   }else if(ref[0]==='J'){
     const shroud=ref==='J7',socket=['J5','J6'].includes(ref);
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
     const cap=ref[0]==='C',vert=pads[0][0]===pads[1][0],a=cap?1.6:2,b=cap?.8:1.25,d=cap?.8:.46;
     box(cap?ceramic:black,x,y,.12+d/2,vert?b:a,vert?a:b,d);
     for(const [px,py,pw,ph] of pads){
       box(solder,px,py,.088,pw,ph,.16);box(tin,x+(px-x)*.78,y+(py-y)*.78,.13+d/2,vert?b:.36,vert?.36:b,d+.025);
     }
   }
 }
 // Overlay only tracks on the selected net. Traces through the rear side are projected here as well.
 const overlay=tex(2048,920);overlay.translate(1024,460);overlay.scale(2048/W,-920/H);
 const mark=face(overlay,W,H,0,0,.075,core);mark.renderOrder=2;
 const border=new T.LineSegments(new T.EdgesGeometry(cube),new T.LineBasicMaterial({color:0x73ffe2}));
 base.add(border);
 let lastNet;
 function highlight(key){
   if(key===lastNet)return;
   lastNet=key;overlay.clearRect(-69,-32,138,64);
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
 let lastSize='';
 return (width,height)=>{
   if(!width||!height)return;
   if(lastSize!==width+':'+height){
     r.setPixelRatio(Math.min(2,window.devicePixelRatio*1.8));r.setSize(width,height,false);lastSize=width+':'+height
   }
   if(!paused&&Math.abs(spread-layer)>.003){spread+=.135*(layer-spread);dirty=true}else spread=layer;

   components.position.z=spread*13;
   stack.forEach((group,i)=>{group.position.z=-1.6-i*.35-(i+1)*spread*12;group.visible=spread>.002||i===2});
   top.visible=!xray;traces.visible=xray;components.visible=!xray;
   const c=selected>=0?chips[selected]:wide?chips[refs.indexOf(part.value)]:null;
   border.visible=!!c;
   if(c){
     border.scale.set(c.w+1,c.h+1,.1);border.position.set(c.x,c.y,xray?.18:c.height+components.position.z+.18);
   }
   mark.visible=!!c;
   if(c)highlight(selected>=0?defaults[c.ref]:+net.value);
   const tilt=pitch+(wide||paused?0:.021*Math.sin(t*.57)+dy*.045),ang=yaw+(wide||paused?0:.025*Math.sin(t*.32)+dx*.047);
   base.rotation.set(tilt,0,ang,'XYZ');
   base.updateMatrixWorld();
   const co=Math.abs(Math.cos(ang)),si=Math.abs(Math.sin(ang));
   const sx=(co*W+si*H),sy=(si*W+co*H)*Math.cos(tilt)+(10+50*spread)*Math.abs(Math.sin(tilt));
   const scale=Math.min(width*(wide?.92:.967)/sx,height*(wide?.91:.86)/sy)*zoom;
   const x=width/scale/2,y=height/scale/2;
   camera.left=-x;camera.right=x;camera.top=y;camera.bottom=-y;
   camera.position.x=-shiftX/scale;camera.position.y=y*(wide?0:.045)+2.25-10*spread+shiftY/scale;
   camera.updateProjectionMatrix();camera.updateMatrixWorld();
   function point(x,y,z){
     vec.set(x,y,z).applyMatrix4(base.matrixWorld).project(camera);
     return [(vec.x+1)*width/2,(1-vec.y)*height/2];
   }

   for(const c of chips.slice(0,8)){
     const [u,v]=point(c.x,c.y,xray?0:c.height+components.position.z);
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
  drag={x:e.clientX,y:e.clientY,ang:yaw,tilt:pitch,sx:shiftX,sy:shiftY,pan:e.shiftKey&&wide};
});
view.addEventListener('pointermove',e=>{
 if(!e.isPrimary||flat)return;
 if(drag){
   const a=e.clientX-drag.x,b=e.clientY-drag.y;
   if(Math.abs(a)+Math.abs(b)>5){
     if(!moved)view.setPointerCapture(e.pointerId);
     moved=true;select(-1);
     if(drag.pan){shiftX=drag.sx+a;shiftY=drag.sy+b}
     else{yaw=drag.ang+a*.007;pitch=clamp(drag.tilt-b*.006,-1.24,0)}
   }
 }else if(e.pointerType==='mouse'){
   const rect=view.getBoundingClientRect();
   dx=((e.clientX-rect.left)/rect.width-.5)*2;dy=((e.clientY-rect.top)/rect.height-.5)*2;
 }
 dirty=true;
});
window.addEventListener('pointerup',()=>{drag=null});
view.onpointercancel=()=>{drag=null};
view.onpointerleave=()=>{dx=dy=0;dirty=true;select(-1)};
view.addEventListener('wheel',e=>{
 if(wide&&!flat){e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.0013),.62,4.5);dirty=true}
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
 wide=flag;select(-1);root.classList.toggle('wide',flag);
 if(flag){
   root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Project board inspector');
   document.body.append(root);
   $('main').inert=$('header').inert=$('footer').inert=true;
   $('#leave').focus();
 }else{
   $('main').inert=$('header').inert=$('footer').inert=false;
   root.removeAttribute('role');root.removeAttribute('aria-modal');
   $('.exhibit').prepend(root);$('#inspect').focus({preventScroll:true});
   resetTools();
 }
 reset();dirty=true;
}
function resetTools(){
 reset();xray=false;layer=0;
 $('#explode').setAttribute('aria-pressed','false');$('#traces').setAttribute('aria-pressed','false')
}
$('#inspect').onclick=()=>toggle(true);$('#leave').onclick=()=>toggle(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&wide&&!dialog.open&&!e.defaultPrevented)toggle(false)});
$('#home-view').onclick=()=>resetTools();
$('#explode').onclick=e=>{layer=layer?0:1;e.currentTarget.setAttribute('aria-pressed',!!layer);if(layer&&xray)$('#traces').click();dirty=true};
$('#traces').onclick=e=>{xray=!xray;e.currentTarget.setAttribute('aria-pressed',xray);if(xray&&layer)$('#explode').click();dirty=true};
$('#plus').onclick=()=>{zoom=Math.min(4.5,zoom*1.2);dirty=true};
$('#less').onclick=()=>{zoom=Math.max(.62,zoom/1.2);dirty=true};
function swap(board){
 root.hidden=!board;$('.signal').hidden=board;
 $('#board-switch').setAttribute('aria-pressed',board);$('#scope-switch').setAttribute('aria-pressed',!board);
 $('#motion').hidden=!board||flat;$('#inspect').hidden=!board;dirty=true;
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
 if((!paused&&!flat&&now-last>40)||dirty){
   if(!paused&&!drag)t+=Math.min(.07,(now-last)/1000);last=now;dirty=false;
   refresh(view.clientWidth,view.clientHeight);toolTip()
 }
}
new ResizeObserver(()=>{dirty=true}).observe(view);
new IntersectionObserver(([e])=>{active=e.isIntersecting;dirty=true}).observe(view);
swap(true);play();requestAnimationFrame(loop);
})();





