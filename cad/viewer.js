(()=>{
const $=id=>document.getElementById(id),canvas=$('scene'),svg=$('plan'),box=$('viewport');
const T=THREE, camera=new T.OrthographicCamera(-1,1,1,-1,.1,2400),world=new T.Scene(),root=new T.Group();
camera.position.z=1000;
let renderer;
try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})}catch{$('model').disabled=true}
world.add(root,new T.HemisphereLight(0xffffff,0x7099b9,.77));
for(const [x,y,z,c,p] of [[-3,5,6,0xfff0dc,.95],[5,-2,2,0x99dfff,.48],[0,5,-2,0x99dfff,.48]]){
 const lamp=new T.DirectionalLight(c,p*.83);lamp.position.set(x,y,z);world.add(lamp)
}
const names={pair:'Top v3 + base v9',t3:'Top · v3',t2:'Top · v2',b9:'Base · v9',b8:'Base · v8',b7:'Base · v7',sep:'September · 2022',aug:'August · 2022'};
const descriptions={
 pair:'The two profiles share four hole centers. Toggle the PCB overlay to see how the board layouts register with the base.',
 b9:'Three new quarter-inch holes join the existing twelve. Look for the power board mounting pattern at the lower right.',
 b8:'Two mounting patterns moved by 5 mm from v7. The analog pattern stayed in place.',
 b7:'The earliest saved base has three rectangular mounting patterns, each with four holes.',
 t3:'The large opening moved 30.64 mm left and 25.99 mm up from v2. Its width and height stayed the same.',
 t2:'This earlier top has four rectangular openings and only one round hole.',
 sep:'The September outline keeps the tab width while simplifying the outer profile. Compare the drawing to see the change.',
 aug:'This taller profile has thirteen edges. Both outlines use the lower left corner of the mounting tab as a reference.'
};
const area=a=>Math.abs(a.reduce((s,[x,y],i)=>{const [u,v]=a[(i+1)%a.length];return s+x*v-u*y},0)/2);
const mm=x=>x.toFixed(3)+' mm';
$('reduction').textContent=((1-area(profiles.sep)/area(profiles.aug))*100).toFixed(1)+'%';
$('delta').textContent=mm(Math.max(...profiles.check.map(([x,y],i)=>{
 const [u,v]=profiles.sep[[0,7,6,5][i]];return Math.hypot(x-u+profiles.sep[0][0],y-v+profiles.sep[0][1])
})));
const boardHoles=id=>Object.entries(mixerBoards[id].parts).filter(([r])=>r.startsWith('H')).map(([,p])=>p.at);
function placement(key,id){
 const holes=profiles[key].holes.filter(([x,y,r])=>r===1.6&&(id==='analog'?x<330:y>150));
 const pads=boardHoles(id);
 const mean=(a,j)=>a.reduce((s,p)=>s+p[j],0)/a.length;
 const x=mean(holes,0)-mean(pads,0),y=mean(holes,1)+mean(pads,1);
 const error=Math.max(...pads.map(([u,v])=>Math.min(...holes.map(([a,b])=>Math.hypot(u+x-a,y-v-b)))));
 return {x,y,error}
}
$('error').textContent=mm(placement('b9','analog').error);
let fin=false,key='pair',imperial=false,twoD=!renderer,compare=true,zoom=1,yaw=.28,tilt=-.93,drag=null;
const num=(v,n=1)=>Number(v.toFixed(n));
const unit=()=>imperial?'in':'mm',dim=v=>num(v/(imperial?25.4:1),imperial?3:2)+' '+unit();
const pressed=(id,v)=>$(id).setAttribute('aria-pressed',String(v));
const align=(key)=>key==='pair'?'b9':key;
const other=()=>key==='aug'?'sep':'aug';
const allowBoards=()=>!fin&&!key.startsWith('t');
const cache={};
function flatShape(points){
 const p=new T.Shape();
 points.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));p.closePath();return p
}
function makePart(k){
 const profile=profiles[k],isFin=Array.isArray(profile);
 const shape=isFin?flatShape(profile):flatShape([[0,0],[440,0],[440,-207],[0,-207]]);
 if(!isFin){
   for(const [x,y,r] of profile.holes){const p=new T.Path();p.absarc(x,-y,r,0,2*Math.PI);shape.holes.push(p)}
   for(const [x,y,w,h] of profile.windows)shape.holes.push(flatShape([[x,-y],[x+w,-y],[x+w,-y-h],[x,-y-h]]))
 }
 const depth=isFin?5.207:3,geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:20});
 const mesh=new T.Mesh(geo,new T.MeshPhongMaterial({
   color:isFin?0xa06639:k.startsWith('t')?0x51dbca:0x5d96db,shininess:70,specular:isFin?0x473627:0x16434a,
   transparent:!isFin,opacity:isFin?1:.2,depthWrite:isFin,side:T.DoubleSide
 }));
 const lines=new T.LineSegments(new T.EdgesGeometry(geo,24),new T.LineBasicMaterial({color:isFin?0xffd992:0x92e7f2,transparent:true,opacity:isFin?.96:.76}));
 lines.renderOrder=5;mesh.add(lines);
 if(isFin)mesh.position.set(-76,-62,0);
 else mesh.position.set(-220,103.5,0);
 return mesh
}
function hardware(){
 const group=new T.Group(),steel=new T.MeshPhongMaterial({color:0x93aabc,shininess:90,specular:0xeeeeee});
 for(const [x,y,r] of profiles.t3.holes){
   if(!profiles.b9.holes.some(([u,v])=>u===x&&v===y))continue;
   for(const [radius,z,h,n] of [[r*.94,20,45,24],[r*1.8,42,3,6],[r*1.75,-2,4,6]]){
     const bolt=new T.Mesh(new T.CylinderGeometry(radius,radius,h,n),steel);
     bolt.rotation.x=Math.PI/2;bolt.position.set(x-220,103.5-y,z);group.add(bolt)
   }
 }
 return group
}
function build(){
 root.clear();
 if(!renderer||twoD)return;
 const keys=key==='pair'?['b9','t3']:[key];
 keys.forEach((k,i)=>{
   const g=cache[k]??=makePart(k);g.position.z=i?+$('separation').value:0;g.renderOrder=i+1;root.add(g)
 });
 if(key==='pair')root.add(cache.posts??=hardware());
 if(allowBoards()&&compare){
   for(const id of ['analog','power']){
     const {x,y}=placement(align(key),id);
     const g=cache[id]??=makePCB(T,renderer,id,true).base;
     g.position.set(x-220,103.5-y,12);root.add(g)
   }
 }
}
function dimensioned(){
 const art=[],line=(x,y,u,v)=>art.push('<path d="M'+x+' '+y+' L'+u+' '+v+'" stroke="#87a7bc" stroke-width=".7"/>');
 const text=(x,y,t,rot=0,color='#e2f4fc')=>art.push('<text transform="translate('+x+' '+y+') rotate('+rot+')" text-anchor="middle" fill="'+color+'" font-family="monospace" font-size="10">'+t+'</text>');
 function hdim(x,u,y,t){
   line(x,y,u,y);for(const a of [x,u])line(a,y-4,a,y+4);text((x+u)/2,y-5,t)
 }
 function vdim(x,y,v,t){
   line(x,y,x,v);for(const a of [y,v])line(x-4,a,x+4,a);text(x-5,(y+v)/2,t,-90)
 }
 svg.setAttribute('viewBox',fin?'-12 -30 490 335':'-42 -43 530 300');
 if(fin){
   const x=val=>val*1.83+90,y=val=>274-val*1.83;
   for(const k of compare?[other(),key]:[key]){
     art.push('<polygon points="'+profiles[k].map(([a,b])=>x(a)+','+y(b)).join(' ')+'" stroke-width="1.5" '+(k===key?'fill="#bc833c40" stroke="#ffd195"':'stroke-dasharray="5 4" fill="none" stroke="#86d6e5"')+'/>');
   }
   const pts=profiles[key],a=Math.min(...pts.map(p=>p[0])),b=Math.max(...pts.map(p=>p[0])),h=Math.max(...pts.map(p=>p[1]));
   hdim(x(a),x(b),y(h)-9,dim(b-a));hdim(x(0),x(152.4),291,dim(152.4));vdim(433,y(h),274,dim(h));
   if(compare)text(299,20,'Dashed · '+names[other()].split(' ')[0],0,'#86d6e5');
 }else{
   for(const k of key==='pair'?['b9','t3']:[key]){
     const d=profiles[k],c=k[0]==='b'?'#7bb4ff':'#69f4d5';
     art.push('<g stroke="'+c+'" fill="'+c+'0b"><rect width="440" height="207"/>');
     for(const [x,y,r] of d.holes)art.push('<circle cx="'+x+'" cy="'+y+'" r="'+r+'"/>');
     d.windows.forEach(([x,y,w,h])=>{
       art.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"/>');
       if(w>100)text(x+w/2,y+h/2+3,dim(w)+' × '+dim(h),0,c)
     });art.push('</g>')
   }
   hdim(0,440,-12,dim(440));vdim(-15,0,207,dim(207));
   if(compare&&allowBoards()){
     for(const id of ['analog','power']){
       const b=mixerBoards[id],{x,y}=placement(align(key),id);
       art.push('<rect x="'+(x-b.w/2)+'" y="'+(y-b.h/2)+'" width="'+b.w+'" height="'+b.h+'" stroke="#ffc87f" stroke-dasharray="4 3" fill="none"/>');
       for(const [u,v] of boardHoles(id)){line(x+u-4,y-v,x+u+4,y-v);line(x+u,y-v-4,x+u,y-v+4)}
     }
     text(220,229,'Dashed · PCB outlines     + · PCB hole centers',0,'#ffc87f');
   }
 }
 svg.innerHTML=art.join('')
}
function draw(){
 if(twoD){dimensioned();return}
 const w=box.clientWidth,h=box.clientHeight;if(!w||!h)return;
 renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));renderer.setSize(w,h,false);
 root.rotation.set(tilt,0,yaw,'XYZ');root.updateMatrixWorld(true);
 const bounds=new T.Box3();
 for(const x of (fin?[-109,95]:[-220,220]))for(const y of (fin?[-62,key==='sep'?29:87]:[-104,104]))for(const z of [0,key==='pair'?+$('separation').value+3:fin?5:compare&&allowBoards()?37:3]){
   bounds.expandByPoint(new T.Vector3(x,y,z).applyMatrix4(root.matrixWorld))
 }
 const extent=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
 const scale=zoom*Math.min(w*.9/extent.x,h*.82/extent.y);
 camera.left=-(camera.right=w/(2*scale));camera.bottom=-(camera.top=h/(2*scale));camera.position.x=center.x;camera.position.y=center.y;
 camera.updateProjectionMatrix();renderer.render(world,camera)
}
function refresh(){
 const p=profiles[align(key)],pair=key==='pair';
 $('rev').value=key;
 $('type').textContent=fin?'SolidWorks / DXF':'Autodesk Fusion';
 $('part').textContent=fin?'Fin outline':pair?'Acrylic stack':key[0]==='t'?'Top panel':'Base panel';
 $('corner').textContent=(twoD?'PLAN':'3D')+' / '+names[key].toUpperCase();
 $('comment').textContent=descriptions[key];
 const stats=fin?[['Overall width',dim(Math.max(...p.map(a=>a[0]))-Math.min(...p.map(a=>a[0])))],['Height',dim(Math.max(...p.map(a=>a[1])))],['Profile area',num(area(p)/(imperial?645.16:1),2)+' '+unit()+'²'],['Edges',p.length]]:[['Width',dim(440)],['Depth',dim(207)],['Round holes',pair?'15 + 10':p.holes.length],['Openings',pair?4:p.windows.length]];
 $('dims').innerHTML=stats.map(([a,b])=>'<div>'+a+'<b>'+b+'</b></div>').join('');
 $('spread').hidden=twoD||!pair;$('distance').textContent=dim(+$('separation').value);
 $('compare').hidden=!fin&&!allowBoards();$('compare').textContent=fin?'Compare outlines':'Overlay PCB layouts';
 $('scene').hidden=twoD;svg.toggleAttribute('hidden',!twoD);document.querySelector('.zoom').hidden=twoD;
 $('hint').textContent=twoD?(fin?'Gold · active outline':'Blue · base     /     Mint · top'):'Drag or use arrow keys to rotate · + / − to zoom';
 for(const [id,flag] of Object.entries({'panel-tab':!fin,'fin-tab':fin,model:!twoD,drawing:twoD,mm:!imperial,inch:imperial,compare:compare&&(!fin||twoD)}))pressed(id,flag);
 build();draw()
}
function reset(){zoom=1;yaw=fin?-.23:.24;tilt=fin?-.57:-.92;refresh()}
function choose(k){
 key=k;fin=k==='sep'||k==='aug';compare=!fin;
 $('rev').replaceChildren(...Object.entries(names).filter(([id])=>Array.isArray(profiles[id])===fin).map(([id,label])=>new Option(label,id)));
 if(location.hash!=='#method'||key!=='pair')history.replaceState(null,'','#'+(fin?'fin':'panels'));reset()
}
$('fin-tab').onclick=()=>choose('sep');$('panel-tab').onclick=()=>choose('pair');$('home').onclick=reset;
$('see-fin').onclick=()=>{twoD=true;choose('sep');compare=true;refresh();document.querySelector('.console').scrollIntoView()};
$('rev').onchange=e=>{key=e.target.value;reset()};
$('separation').oninput=refresh;
$('compare').onclick=()=>{if(fin&&!twoD){twoD=true;compare=true}else compare=!compare;refresh()};
$('model').onclick=()=>{twoD=false;refresh()};$('drawing').onclick=()=>{twoD=true;refresh()};
$('mm').onclick=()=>{imperial=false;refresh()};$('inch').onclick=()=>{imperial=true;refresh()};
function scale(f){zoom=Math.max(.65,Math.min(3,zoom*f));draw()}
$('plus').onclick=()=>scale(1.25);$('minus').onclick=()=>scale(.8);
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,yaw,tilt}};
canvas.onpointermove=e=>{if(drag){yaw=drag.yaw+(e.clientX-drag.x)*.008;tilt=drag.tilt-(e.clientY-drag.y)*.008;draw()}};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>drag=null;
canvas.onkeydown=e=>{
 if(e.key.startsWith('Arrow')){
   e.preventDefault();yaw+=.08*((e.key==='ArrowRight')-(e.key==='ArrowLeft'));tilt+=.08*((e.key==='ArrowUp')-(e.key==='ArrowDown'));draw()
 }else if(e.key==='Home')reset();else if(e.key==='+')scale(1.25);else if(e.key==='-')scale(.8)
};
window.addEventListener('hashchange',()=>{if(location.hash==='#fin'||location.hash==='#panels'){choose(location.hash==='#fin'?'sep':'pair');window.scrollTo(0,0)}});
choose(location.hash==='#fin'?'sep':'pair');new ResizeObserver(draw).observe(box);
})();
