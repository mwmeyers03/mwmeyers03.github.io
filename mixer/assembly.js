// Mixer exploded view and stacked view. Board-local XY in millimetres,
// cabinet positions inferred from Fig. 8.9. Cable bends are illustrative.
function mixerAssembly(canvas,overlay,renderer,compact=false){
 const T=THREE, V=T.Vector3;
 const scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,.1,2000);
 camera.position.z=800;
 const root=new T.Group();scene.add(root);
 const layouts={analog:[0,80,0],adc:[-78,-66,0],power:[100,-33,0],dsp:[89,-106,0]};
 const boardNames={analog:'Analog',adc:'ADC / DAC',dsp:'DSP',power:'Power'};
 const boards={},links=new T.Group(),mates=new T.Group();
 const ctx=overlay?.getContext('2d');
 let stacked=false,width=0,height=0,scale=1,ratio=1,route=[],paths=[],focus=-1,showLabels=true,showRoute=true;
 const pose={angle:compact?.19:.055,tilt:compact?-.88:-.68,zoom:1,panX:0,panY:0};
 const v=(...p)=>new V(...p);
 const vec=new V();
 function project(p){
   vec.copy(p).applyMatrix4(root.matrixWorld).project(camera);
   return [(vec.x+1)*width*.5,(1-vec.y)*height*.5];
 }
 const origin=k=>boards[k].position;
 const local=(key,x,y,z=0)=>v(x,y,z).add(origin(key));
 const pad=(key,z=0)=>{const p=MixerPath.pin(key);return local(p.board,p.x,p.y,z)};
 const point=(p,z=1.2)=>local(p.board,p.x,p.y,z);
 const solid=(color,shine=20)=>new T.MeshPhongMaterial({color,shininess:shine,specular:0x424549});
 const cube=new T.BoxGeometry(1,1,1);
 function block(g,p,w,h,d,m){
   const obj=new T.Mesh(cube,m);obj.position.copy(p);obj.scale.set(w,h,d);g.add(obj);
 }
 function wire(g,path,d,m){
   const curve=new T.CatmullRomCurve3(path);
   const obj=new T.Mesh(new T.TubeGeometry(curve,36,d,7,false),m);g.add(obj);
 }
 function jumper(a,b,z,offset=0){
   const l=a.clone().lerp(b,.26),r=a.clone().lerp(b,.74);
   return [a,a.clone().add(v(0,0,6)),l.add(v(0,offset,z-l.z)),r.add(v(0,offset*.5,z-r.z)),b.clone().add(v(0,0,6)),b];
 }
 function flatCable(a,b){
   const k=(Number(a.pad)-1),lane=(k%2?.56:-.56);
   const start=point(a,10),end=point(b,10);
   const p=start.clone().lerp(end,.3),q=start.clone().lerp(end,.7);
   p.z=27;q.z=27;
   return [start,start.clone().add(v(lane,0,7)),p,q,end.clone().add(v(lane,0,7)),end];
 }
 function digital(a,b){
   const first=a.board==='adc'?a:b,second=a.board==='adc'?b:a;
   const start=point(first,8),end=point(second,stacked?-3:.5);
   if(stacked){
     // In the physical stack this is a mated header. Extend the data lanes
     // along the same spline used by both the exploded mesh and tracer.
     if(layout!=='exploded'||!lift)return [start,end];
     const k=Number(first.pad),h=(10+4.2*k)*lift;
     const p=start.clone().lerp(end,.31),q=start.clone().lerp(end,.7);
     p.z+=h;p.y-=(46+k)*lift;q.z+=h*.6;q.y-=(39+k)*lift;
     const points=[start,p,q,end.clone().add(v(0,0,-7*lift)),end];
     return a===first?points:points.reverse()
   }
   const k=+first.pad;
   const points=[start,start.clone().add(v(0,0,8)),v(-56,-67-k*2.4,19),v(16,-72-k*2.4,18),end.clone().add(v(0,0,10)),end];
   return a===first?points:points.reverse();
 }
 for(const [k,xyz] of Object.entries(layouts)){
   const g=renderer?makePCB(T,renderer,k,true).base:new T.Group();
   boards[k]=g;root.add(g);g.position.set(...xyz);
 }
 root.add(links,mates);
 if(renderer){
   scene.add(new T.HemisphereLight(0xf3ffff,0x293b58,.69));
   for(const [x,y,z,color,intensity] of [[-5,5,9,0xfff4db,.86],[4,-7,5,0x99cfff,.46],[5,8,3,0xedffff,.32]]){
     const l=new T.DirectionalLight(color,intensity);l.position.set(x,y,z);scene.add(l);
   }
   const plastic=solid(0x141a20),gray=solid(0x8c99a4,10),stripe=solid(0xcd4a46);
   for(const [board,jack] of [['analog','J11'],['adc','J1']]){
     const p=packageSize(board,jack);
     block(links,local(board,p.x,p.y,9.5),27,6.8,5,plastic);
     block(links,local(board,p.x,p.y,12.3),27.5,6.95,.9,plastic);
   }
   for(let i=1;i<=20;i++){
     const p=flatCable(MixerPath.pin('A.J11.'+i),MixerPath.pin('C.J1.'+i));
     wire(links,p,.665,i===1?stripe:gray);
   }
   for(const i of [1,2,3,4,7,8,9,10]){
     const a=MixerPath.pin('C.J13.'+i),b=MixerPath.pin('D.J4.'+i);
     wire(mates,digital(a,b),.69,solid(i===2||i===8?0x589fba:0x435068));
   }
   for(const [a,b,z,color,bend] of [
     ['P.J23.1','A.J16.5',20,0xc84639,6],['P.J24.1','A.J16.4',18,0x4674c3,3],
     ['P.J28.1','A.J16.3',15,0xe5ac48,2],['P.J26.2','A.J16.1',14,0x242734,1],
     ['P.J1.1','A.J17.2',29,0xc49555,-18],['P.J28.5','C.J8.3',23,0xe6ab43,12],
     ['P.J29.2','C.J8.1',17,0xbc4f48,11],['P.J26.1','C.J8.5',19,0x202436,9]
   ]){
     block(links,pad(a,7.5),2.45,2.45,8.7,plastic);
     block(links,pad(b,7.5),2.45,2.45,8.7,plastic);
     wire(links,jumper(pad(a,11),pad(b,11),z,bend),.78,solid(color));
   }
   // Standoffs at mounting holes. Keep the component side visible.
   for(const [key,g] of Object.entries(boards)){
     for(const [ref,p] of Object.entries(mixerBoards[key].parts))if(ref.startsWith('H')){
       const standoff=new T.Mesh(new T.CylinderGeometry(2.65,2.65,7,6),solid(0xb79a55));
       standoff.rotation.x=Math.PI/2;standoff.position.set(...p.at,-5);g.add(standoff);
       const screw=new T.Mesh(new T.CylinderGeometry(2.55,2.6,1.4,18),solid(0x8996a6));
       screw.rotation.x=Math.PI/2;screw.position.set(...p.at,.85);g.add(screw);
       block(g,v(...p.at,1.6),3.15,.5,.1,plastic);block(g,v(...p.at,1.61),.5,3.15,.1,plastic);
     }
   }
 }
 const cabinet=compact?null:mixerCabinet(T,root,renderer,boards,project);
 let layout='spread',lift=1,powered=true;
 function setStack(value){
   stacked=value;
   // Align J4.1 over J13.1. The second header spacing differs by 0.025 mm.
   if(stacked){
     const j4=MixerPath.pin('D.J4.1');
     boards.dsp.position.copy(pad('C.J13.1',12.8)).sub(v(j4.x,j4.y,0));
   }else boards.dsp.position.set(...layouts.dsp);
   if(layout==='exploded'){
     boards.dsp.position.add(v(164*lift,-43*lift,24*lift));
   }
   mates.visible=!stacked||layout==='exploded'&&lift>0;
   if(mates.visible){
     mates.children.forEach((mesh,j)=>{
       const i=[1,2,3,4,7,8,9,10][j];
       const path=digital(MixerPath.pin('C.J13.'+i),MixerPath.pin('D.J4.'+i));
       mesh.geometry.dispose();
       mesh.geometry=new T.TubeGeometry(new T.CatmullRomCurve3(path),40,.78,8,false)
     });
   }
   compute();
 }
 function link({a,b,kind,points}){
   if(kind==='track')return points.map(p=>local(a.board,...p,1));
   if(kind==='device')return [point(a),point(b)];
   if(kind==='header'&&stacked&&!(layout==='exploded'&&lift))return [point(a),point(b)];
   const guide=kind==='ribbon'?flatCable(a,b):kind==='header'?digital(a,b):
     kind==='rail'?jumper(point(a,11),point(b,11),a.ref==='J1'?29:20,a.ref==='J1'?-18:6):[point(a),point(b)];
   return [point(a),...new T.CatmullRomCurve3(guide).getPoints(40),point(b)];
 }
 function compute(){
   paths=route.map((s,i)=>[s.lines,...s.other].map(chain=>chain.map(edge=>{
     const pts=link(edge);
     return {pts,kind:edge.kind,board:edge.a.board,edge};
   })));
 }
 const colors={analog:'#63ffda',adc:'#75e3ff',dsp:'#c5a3ff',power:'#ffc56b'};
 function drawMap(){
   const g=canvas.getContext('2d');g.setTransform(ratio,0,0,ratio,0,0);g.clearRect(0,0,width,height);
   for(const [id,group] of Object.entries(boards)){
     const [x,y]=project(group.position),b=mixerBoards[id];
     g.save();g.translate(x,y);g.rotate(-pose.angle);g.scale(scale,-scale);
     g.fillStyle='#105440';g.strokeStyle='#498779';g.lineWidth=.5;
     g.fillRect(-b.w/2,-b.h/2,b.w,b.h);g.strokeRect(-b.w/2,-b.h/2,b.w,b.h);
     g.beginPath();
     for(const [,u,v,r,t] of b.tracks){g.moveTo(u,v);g.lineTo(r,t)}g.stroke();
     for(const ref in b.parts){
       const c=packageSize(id,ref);
       g.fillStyle=c.kind==='can'?'#b0bccc':'#111b20';g.fillRect(c.x-c.w/2,c.y-c.h/2,c.w,c.h);
       for(const [a,d,w,h] of c.pads){g.fillStyle='#cfb677';g.fillRect(a-w/2,d-h/2,w,h)}
     }
     g.restore();
   }
   for(const [a,b] of [['A.J11.1','C.J1.1'],['P.J23.1','A.J16.5'],['P.J29.2','C.J8.1'],['C.J13.2','D.J4.2']]){
     g.strokeStyle='#82989f';g.lineWidth=a==='A.J11.1'?10:3;g.beginPath();g.moveTo(...project(pad(a)));g.lineTo(...project(pad(b)));g.stroke();
   }
 }
 let projected=[];
 function projectRoute(){
   projected=paths.map(chains=>chains.map(chain=>chain.map(seg=>({...seg,points:seg.pts.map(project)}))));
 }
 let pending;
 function schedule(){
   if(pending)return;
   pending=requestAnimationFrame(()=>{pending=null;render()});
 }
 function render(){
   width=canvas.clientWidth;height=canvas.clientHeight;if(!width||!height)return;
   ratio=Math.min(compact?1.7:2,Math.max(1,devicePixelRatio));
   if(renderer){
     if(canvas.width!==Math.floor(width*ratio)||canvas.height!==Math.floor(height*ratio)){
       renderer.setPixelRatio(ratio);renderer.setSize(width,height,false)
     }
   }else{canvas.width=width*ratio;canvas.height=height*ratio}
   if(overlay){overlay.width=width*ratio;overlay.height=height*ratio;ctx.setTransform(ratio,0,0,ratio,0,0)}
   root.rotation.set(renderer?pose.tilt:layout==='exploded'?-.94:0,0,pose.angle,'XYZ');root.updateMatrixWorld(true);
   const bounds=new T.Box3();
   for(const [id,g] of Object.entries(boards)){
     const b=mixerBoards[id];
     for(const a of [-1,1])for(const s of [-1,1])for(const z of [0,id==='analog'?24:9]){
       bounds.expandByPoint(local(id,a*b.w/2,s*b.h/2,z).applyMatrix4(root.matrixWorld));
     }
   }
   cabinet?.extend(bounds);
   const dim=bounds.getSize(v()),center=bounds.getCenter(v());
   scale=Math.min(width*(compact?.98:.92)/dim.x,height*(compact?.96:.88)/dim.y)*pose.zoom;
   camera.right=width/scale/2;camera.top=height/scale/2;
   camera.left=-camera.right;camera.bottom=-camera.top;
   camera.position.x=center.x-pose.panX/scale;camera.position.y=center.y+pose.panY/scale;
   camera.updateProjectionMatrix();camera.updateMatrixWorld();
   if(renderer)renderer.render(scene,camera);else{
     drawMap();cabinet?.fallback(canvas.getContext('2d'),scale)
   }
   cabinet?.hud();
   projectRoute();paint(0);
 }
 function paint(progress,audio){
   if(!ctx)return;
   ctx.clearRect(0,0,width,height);
   const lines=[],cables=[];
   const active=focus<0?projected.map((s,i)=>i):[focus];
   const color=(seg,i)=>route.length<10?'#ffc56b':i>=4&&i<=6?'#b69dff':'#63ffda';
   function stroke(points,style,w,dash=[]){
     ctx.lineWidth=w;ctx.strokeStyle=style;ctx.setLineDash(dash);ctx.beginPath();
     points.forEach(([x,y],j)=>j?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();
   }
   if(cabinet?.focus)return;
   if(powered&&cabinet?.visible)cabinet.glow(ctx,scale);
   if(showRoute&&powered){
     ctx.lineCap='round';ctx.lineJoin='round';
     projected.forEach((chains,i)=>chains.forEach((chain,j)=>chain.forEach(seg=>{
       const bright=active.includes(i),c=color(seg,i),pt=seg.points;
       const dash=['device','zone','rail'].includes(seg.kind)?[3,4]:[];
       const level=audio?Math.min(1,Math.sqrt(i<5?audio.pre:i<7?audio.post:audio.output)*1.7):1;
       ctx.globalAlpha=bright?.49+.51*level:.32;
       if(bright)stroke(pt,'#04121bcc',5,dash);
       stroke(pt,c,bright?(width>500?2.6:2):1.1,dash);
       const cable=audio&&bright&&!j&&['header','ribbon'].includes(seg.kind)&&layout==='exploded';
       if(cable){
         cables.push({points:pt,c,level,stage:i});
         ctx.globalAlpha=1;
       }
       if(bright&&!j)for(let k=1;k<pt.length;k++){
         const a=pt[k-1],b=pt[k],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(d)lines.push({a,b,d,c,level});
       }
     })));
     ctx.globalAlpha=1;ctx.setLineDash([]);
     const dot=(p,c,r)=>{
       ctx.beginPath();ctx.arc(...p,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();ctx.strokeStyle='#08121a';ctx.lineWidth=1.5;ctx.stroke();
     };
     if(lines.length){
       dot(lines[0].a,lines[0].c,4.7);dot(lines.at(-1).b,lines.at(-1).c,4.7);
       const length=lines.reduce((s,l)=>s+l.d,0);
       const count=audio?6:1;
       const motion=audio&&matchMedia('(prefers-reduced-motion:reduce)').matches?0:progress;
       // Each interconnect gets a directional chase even when a short
       // cable falls between two pulses on the complete route.
       for(const {points,c,level,stage} of cables){
         if(level<.035)continue;
         const phase=(motion*2+stage*.37)%1;
         const at=phase*(points.length-1);
         ctx.shadowBlur=9;ctx.shadowColor=c;
         for(let j=0;j<9;j++){
           const f=at-j*.85,k=Math.floor(f);
           if(k<0||k>=points.length-1)continue;
           const p=points[k].map((x,n)=>x+(points[k+1][n]-x)*(f-k));
           ctx.globalAlpha=(1-j/9)*Math.min(1,level*2+.1);
           ctx.beginPath();ctx.arc(...p,(width<500?2.3:3.5)*(1-j*.07),0,Math.PI*2);
           ctx.fillStyle=j<2?'white':c;ctx.fill()
         }
         ctx.globalAlpha=1;ctx.shadowBlur=0;
       }
       for(let j=0;j<count;j++){
         let pos=length*((motion+j/count)%(audio?1:2));
         for(const {a,b,c,d,level} of lines){
           if(pos<=d){
             if(level>.035){
               ctx.shadowColor=c;ctx.shadowBlur=12;
               dot(a.map((v,i)=>v+(b[i]-v)*pos/d),'white',audio?1.4+level*3:5);
               ctx.shadowBlur=0;
             }
             break;
           }
           pos-=d;
         }
       }
     }
   }
   cabinet?.guides(ctx);
   if(showLabels){
     for(const [id,b] of Object.entries(boards)){
       const board=mixerBoards[id];
       const [x,y]=project(local(id,layout==='exploded'&&id==='dsp'?board.w*.28:layout==='exploded'&&id==='adc'?-board.w*.32:0,id==='adc'&&layout==='stack'?board.h*.27:-board.h*.43,2));
       ctx.font='500 '+(width<500?10:12)+'px Mono,monospace';
       const label=boardNames[id],w=ctx.measureText(label).width+18;
       ctx.fillStyle='#071119ea';ctx.beginPath();ctx.roundRect(x-w/2,y-11,w,22,4);ctx.fill();
       ctx.fillStyle=colors[id];ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,x,y+1);
     }
     if(!cabinet?.wiring)cabinet?.labels(ctx);
   }
 }
 function centerStage(){
   pose.panX=pose.panY=0;pose.zoom=1;render();
   if(focus<0)return;
   const points=projected[focus].flatMap(c=>c.flatMap(s=>s.points));
   const range=i=>[Math.min(...points.map(p=>p[i])),Math.max(...points.map(p=>p[i]))];
   const [l,r]=range(0),[t,b]=range(1);
   pose.zoom=Math.max(1,Math.min(5,width*.66/(r-l||1),height*.64/(b-t||1)));
   pose.panX=(width-l-r)/2*pose.zoom;pose.panY=(height-t-b)/2*pose.zoom;render();
 }
 function dispose(){
   scene.traverse(o=>{
     if(o.isInstancedMesh)o.dispose?.();
     o.geometry?.dispose();
     if(o.material?.map){o.material.map.dispose();o.material.map.image.width=1}
     o.material?.dispose();
   });renderer?.renderLists.dispose();
 }
 return {render,paint,pose,dispose,centerStage,
   layout:(name,t)=>{
     layout=name;lift=t;cabinet.arrange(name,t);setStack(name!=='spread');schedule()
   },
   inspect:name=>{
     cabinet.inspect(name);
     pose.panX=pose.panY=0;pose.zoom=1;
     render();
     const [p,size]=cabinet.target(name),[x,y]=project(p);
     pose.zoom=Math.min(6,.91*Math.min(width/(name==='wiring'?342:size),height/size)/scale);
     pose.panX=(width/2-x)*pose.zoom;pose.panY=(height/2-y)*pose.zoom;
     render()
   },
   power:on=>{powered=on;cabinet.power(on);render()},
   trace:(list,n)=>{route=list;focus=n;compute();projectRoute();paint(0)},
   options:(labels,signal)=>{showLabels=labels;showRoute=signal;paint(0)}
 };
}
