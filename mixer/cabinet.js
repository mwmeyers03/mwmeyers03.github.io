// Fig. 8.9 reconstruction. The panel envelope follows the report.
// Fusion v3 supplies the dimensions of individual openings. Coordinates in mm.
function mixerCabinet(T,root,renderer,boards,project){
 const V=(...p)=>new T.Vector3(...p);
 function group(parent,x=0,y=0,z=0){
   const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
 }
 const frame=group(root),base=group(frame),deck=group(frame),supply=group(frame,227,75),pi=group(deck,137,-69),display=group(deck,-60,-15),rocker=group(deck,247,-94),harness=group(frame),loom=group(deck);
 const sheet=profiles.t3.windows,[,,sw,sh]=sheet[1];
 const outer=[-195,-177.8,508,355.6];
 const mount=[[-184,-166],[302,-166],[-184,166],[302,166]];
 const apertures=[[-4,134,...sheet[0].slice(2)],[-60,-15,sw,sh],[247,-94,...sheet[3].slice(2)],[227,75,111,159]];
 const glass=(color,opacity)=>new T.MeshPhongMaterial({color,opacity,transparent:true,side:T.DoubleSide,depthWrite:false,specular:0x245161,shininess:50});
 const mat=(color,shine=28)=>new T.MeshPhongMaterial({color,shininess:shine,specular:0x30363f});
 const cube=new T.BoxGeometry(1,1,1);
 const alloy=mat(0x89969e,60),bright=mat(0xc6cdd0),steel=mat(0x485463),plastic=mat(0x11151e),rubber=mat(0x090d11),brass=mat(0xca943a),green=mat(0x12734d),ceramic=mat(0xb89d70),chip=mat(0x222732),blue=mat(0x205c9b);
 const indicator=new T.MeshBasicMaterial({color:0x42ff92});
 function mesh(g,geom,m,x,y,z){
   const o=new T.Mesh(geom,m);o.position.set(x,y,z);g.add(o);return o
 }
 function box(g,x,y,z,w,h,d,m){const o=mesh(g,cube,m,x,y,z);o.scale.set(w,h,d);return o}
 function disc(g,x,y,z,r,d,m,n=24){
   const geom=new T.CylinderGeometry(r,r,d,n);geom.rotateX(Math.PI/2);
   return mesh(g,geom,m,x,y,z)
 }
 function screw(g,x,y,z,r=2.5){
   disc(g,x,y,z,r,1.2,alloy);
   box(g,x,y,z+.65,r*1.4,.48,.15,rubber);box(g,x,y,z+.65,.48,r*1.4,.15,rubber)
 }
 function cable(g,points,r,m){
   return mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),42,r,9,false),m,0,0,0);
 }
 function decal(g,x,y,z,w,h,draw){
   const c=document.createElement('canvas');c.width=768;c.height=Math.round(768*h/w);
   const ctx=c.getContext('2d');ctx.scale(c.width/w,c.height/h);draw(ctx);
   const tex=new T.CanvasTexture(c);tex.anisotropy=4;
   return mesh(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}),x,y,z)
 }
 function panel(g,upper){
   const [x,y,w,h]=outer,s=new T.Shape();
   s.moveTo(x,y);s.lineTo(x+w,y);s.lineTo(x+w,y+h);s.lineTo(x,y+h);s.closePath();
   const drill=(x,y,r)=>{const p=new T.Path();p.absarc(x,y,r,0,2*Math.PI);s.holes.push(p)};
   for(const [x,y] of mount)drill(x,y,3.175);
   if(upper){
     for(const [x,y,w,h] of apertures){
       const p=new T.Path();p.moveTo(x-w/2,y-h/2);p.lineTo(x-w/2,y+h/2);p.lineTo(x+w/2,y+h/2);p.lineTo(x+w/2,y-h/2);p.closePath();s.holes.push(p)
     }
     for(const x of [112.5,161.5])for(const y of [-98,-40])drill(x,y,1.6);
   }else{
     for(const key of ['analog','adc','power']){
       const g=boards[key];
       for(const [name,p] of Object.entries(mixerBoards[key].parts))if(name.startsWith('H'))drill(g.position.x+p.at[0],g.position.y+p.at[1],1.6);
     }
   }
   const geometry=new T.ExtrudeGeometry(s,{depth:3,bevelEnabled:false,curveSegments:12});
   const sheet=mesh(g,geometry,glass(upper?0x92dbdb:0x719dc4,upper?.085:.16),0,0,0);
   sheet.renderOrder=upper?4:1;
   const rim=new T.LineSegments(new T.EdgesGeometry(geometry,25),new T.LineBasicMaterial({color:upper?0xa5ebef:0x7bacc5,transparent:true,opacity:.68}));
   rim.renderOrder=5;g.add(rim)
 }
 function makeSupply(){
   // Perforated folded cover over a dark chassis. The pattern is drawn at model scale.
   box(supply,0,0,16,99,148,48,alloy);
   for(const x of [-49.6,49.6])box(supply,x,0,17,1,150,50,steel);
   decal(supply,0,3,41,100,142,c=>{
     const a=c.createLinearGradient(0,0,100,123);
     a.addColorStop(0,'#72808b');a.addColorStop(.48,'#d9dce0');a.addColorStop(1,'#8897a4');
     c.fillStyle=a;c.fillRect(0,0,100,142);
     for(let j=0;j<26;j++)for(let i=0;i<16;i++){
       const x=5+i*5.85+(j%2)*2.8,y=5+j*5.21;
       c.beginPath();c.arc(x,y,2,0,Math.PI*2);
       c.fillStyle=(x>50&&x<77&&y>42&&y<81)?'#686136':'#273337';c.fill();
       c.strokeStyle='#eff9ff';c.lineWidth=.32;c.beginPath();c.arc(x,y,2,0,Math.PI);c.stroke();
     }
     c.translate(35,61);c.scale(.53,.53);
     c.fillStyle='#e3e8e9';c.fillRect(7,103,74,26);
     c.fillStyle='#1b2931';c.font='bold 6px Arial';c.fillText('MEAN WELL',11,112);
     c.font='bold 9px monospace';c.fillText('RT-65B',11,124);
     for(let i=0;i<14;i++)c.fillRect(55+i*1.5,115,i%3?.55:1.2,9)
   });
   for(const x of [-47,47])for(const y of [-68,70])screw(supply,x,y,42,2.2);
   box(supply,0,-71,10,93,16,19,rubber);
   for(let i=0;i<9;i++){
     const x=-40+i*10;
     box(supply,x,-72,20,8,10,1,brass);screw(supply,x,-72,21,3.1);
     box(supply,x-4.7,-72,19,1,13,12,plastic)
   }
   disc(supply,44,-65,41,1.7,2,indicator);
 }
 function makePi(){
   box(pi,0,0,0,56,85,1.6,green);
   // The bench photo shows the solder side. Reveal the ports and CPU
   // on the component side when inspecting or separating the assembly.
   const back=decal(pi,0,0,-.83,56,85,c=>{
     c.fillStyle='#19744e';c.fillRect(0,0,56,85);
     let s=341;
     function rand(){s=(s*16807)%2147483647;return s/2147483647}
     for(let i=0;i<190;i++){
       const x=3+rand()*48,y=3+rand()*78;
       c.strokeStyle='#21805b';c.lineWidth=.25;c.beginPath();c.moveTo(x,y);c.lineTo(x+2,y-2);c.lineTo(x+2,y-5);c.stroke();
       c.fillStyle=i%8?'#b1bdb3':'#c39d5c';c.fillRect(x,y,.45+rand()*.7,.6)
     }
     c.fillStyle='#e8dfbf';
     for(let i=0;i<20;i++)for(let j=0;j<2;j++){
       c.beginPath();c.arc(4+j*2.54,18+i*2.54,.84,0,Math.PI*2);c.fill()
     }
     for(const x of [12,30,48])for(const y of [4,8,11])for(let i=0;i<4;i++)c.fillRect(x+i*2-3,y,1,1.25);
     c.save();c.translate(42,58);c.rotate(-Math.PI/2);c.font='bold 3px Arial';c.fillText('Raspberry Pi 5',0,0);c.restore()
   });
   back.rotation.y=Math.PI;back.scale.x=-1;
   box(pi,2,36,-1.5,14,13,1.2,steel);
   box(pi,2,41,-2,11,10,1.1,plastic);
   for(const x of [-24.5,24.5])for(const y of [-29,29])disc(pi,x,y,-1,2.4,.5,brass);
   for(const x of [-24.5,24.5])for(const y of [-29,29]){
     disc(pi,x,y,-4,2.8,7,brass,6);screw(pi,x,y,1.4,2.2)
   }
   box(pi,-23,0,2.1,5,51,2.7,plastic);
   for(let i=0;i<20;i++)for(const j of [-1,1])box(pi,-23+j*1.27,(i-9.5)*2.54,5,.68,.68,7.5,brass);
   for(const [x,y,w,h] of [[-5,7,16,16],[11,9,11,14],[-8,-14,12,11],[10,-11,9,9],[-8,29,11,9]]){
     box(pi,x,y,1.7,w,h,1.75,chip);disc(pi,x-w*.37,y+h*.34,2.65,.6,.2,alloy)
   }
   box(pi,-5,7,2.8,13,13,.9,alloy);
   decal(pi,-5,7,3.3,12,12,c=>{c.fillStyle='#b4bdc3';c.fillRect(0,0,12,12);c.fillStyle='#37414c';c.font='bold 2.45px monospace';c.fillText('BCM2712',1,6)});
   for(const [x,usb] of [[-16,false],[2,true],[20,true]]){
     box(pi,x,-34,8,usb?14:16,18,14,bright);box(pi,x,-43.1,8,12,1,11,rubber);
     if(usb)for(const z of [5,11])box(pi,x,-43.7,z,10,.9,1.4,x===2?blue:plastic)
   }
   for(const y of [24,10,-5]){box(pi,25,y,3.1,8,9,4.4,bright);box(pi,29,y,3,1,7,2,plastic)}
   for(const x of [4,16]){box(pi,x,32,2,4,14,2.5,plastic);box(pi,x,32,3.4,2,13,.5,ceramic)}
   for(let i=0;i<64;i++){
     const x=-17+i%12*3.1,y=19+Math.floor(i/12)*2;
     if((x>0&&y>24)||(x<0&&x>-15&&y>23))continue;
     box(pi,x,y,1.2,2,1,.8,i%3?ceramic:steel)
   }
   disc(pi,24,38,1.6,1,1,indicator);
   decal(pi,-16,1,1,4,35,c=>{c.fillStyle='#16784d';c.fillRect(0,0,4,35);c.rotate(-Math.PI/2);c.font='bold 3px Arial';c.fillStyle='#fff';c.fillText('Raspberry Pi 5',-32,3)});
 }
 if(renderer){
   panel(base,false);panel(deck,true);
   for(const [x,y] of mount){
     disc(base,x,y,24,3,54,alloy);disc(base,x,y,0,6,4,steel,6);disc(deck,x,y,4,6,3,bright,6);screw(deck,x,y,6,3.1);
     disc(base,x,y,-5,7,6,rubber)
   }
   makeSupply();makePi();
   // Two patch leads and blue tape as photographed in Fig. 8.9.
   for(const [jack,side] of [['J5',-1],['J1',1]]){
     const [x,jy]=mixerBoards.analog.parts[jack].at,y=jy+80;
     disc(frame,x,y,38.5,6.8,31,steel);
     disc(frame,x,y,47.5,6.95,15,rubber);
     for(let j=0;j<5;j++)disc(frame,x,y,57.5+j*2.2,5.2-j*.38,2,rubber);
     cable(frame,[[x,y,66.5],[x,y+4,76],[x+10*side,158,83],[x+43*side,181,82],[x+64*side,203,77]],3.25,plastic);
     const plug=group(frame,x+64*side,203,77);plug.rotation.z=-side*.76;plug.rotation.x=-1.75;
     disc(plug,0,0,7,5,17,rubber);disc(plug,0,0,22,2.6,14,alloy);disc(plug,0,0,26,2.7,1,plastic)
   }
   const tape=mat(0x0a217e,8);
   for(const [x,y,z,w,h,a] of [[65,0,17,36,49,-.13],[73,-25,18,31,23,.19]]){
     const patch=box(loom,x,y,z,w,h,.65,tape);patch.rotation.z=a;
     for(let j=0;j<4;j++){
       const fold=box(loom,x+j*4-7,y,z+.48,.65,h*.77,.5,mat(j%2?0x274bae:0x182f83));
       fold.rotation.z=a+j*.02
     }
   }
   for(let j=0;j<3;j++){
     cable(loom,[[41,5-j*5,14],[75,4-j*6,12],[97,-28-j*4,7],[79,-62-j*4,6],[44,-46-j*4,12]],.87,[brass,blue,rubber][j])
   }
   box(display,0,0,3,212,130,3,blue);box(display,0,0,8,205,122,9,rubber);
   box(display,0,0,13,sw+3,sh+3,1,plastic);
   for(const x of [-103,103])for(const y of [-61,61])screw(display,x,y,6);
   box(rocker,0,0,6,44,67,24,plastic);box(rocker,0,5,19,35,38,4,rubber);
   box(rocker,0,5,21,29,30,2,mat(0x810e18));
   for(const x of [-17,17])for(const y of [-28,28])screw(rocker,x,y,18.6,1.9);
   // Panel USB-C port and recessed inlet beside the rocker.
   box(deck,247,-54,4,25,12,8,plastic);
   for(const x of [238,256])screw(deck,x,-54,8,1.25);
   box(deck,247,-54,8,10,4,1,bright);box(deck,247,-54,9,8,3,2,rubber);
   box(rocker,0,-19,19,28,15,3,rubber);
   for(const x of [-7,0,7])box(rocker,x,x===0?-16:-21,20.6,1.8,5,.4,brass);
   // Control leads stay with the upper assembly.
   for(const y of [-45,-59])box(loom,171,y,14,12,9,7,plastic);
   box(loom,139,-118,16,12,14,8,rubber);
   box(loom,247,-54,12,12,6,8,plastic);
   cable(loom,[[166,-59,13],[193,-54,15],[175,-10,14],[39,-44,9]],2.2,rubber);
   cable(loom,[[166,-45,13],[207,-34,18],[239,-48,16],[247,-54,12]],2.4,rubber);
   cable(loom,[[139,-118,16],[140,-129,13],[97,-139,7],[39,-67,9]],3.3,plastic);
   // The harness flexes with the deck. Route positions are illustrative.
   for(const m of [mat(0xca4442),mat(0x3962a1),mat(0xf1c04a),rubber,rubber]){
     cable(harness,[[0,0,0],[0,0,1]],1,m)
   }
 }
 const screen=document.getElementById('lcd'),toggle=document.getElementById('rocker');
 let layout='spread',amount=1,enabled=false,focused=false;
 function arrange(mode,lift){
   layout=mode;amount=lift;
   enabled=['assembled','exploded','touch'].includes(mode);frame.visible=enabled;
   focused=mode==='touch';
   const t=mode==='exploded'?amount:0;
   base.position.z=-11.5-69*t;
   deck.position.set(0,68*t,37+157*t);display.position.z=6+50*t;
   pi.position.z=11+53*t;rocker.position.z=0;
   supply.position.set(227+32*t,75,13*t);
   loom.visible=t<.12;
   inspect('');
   harness.children.forEach((wire,i)=>{
     const pts=i===4?[[263+32*t,6,22+13*t],[287+32*t,-30,18+35*t],[285,-84+48*t,24+98*t],[255,-71+68*t,34+157*t]]:
     [[195+i*10+32*t,6,18+13*t],[196+i*8+24*t,-29,22+23*t],[161+i*6,-58-i*7,14+20*t],[123+i*5,-48,17],[102.225+i*5,-15.3,10]];
     wire.geometry.dispose();
     wire.geometry=new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),42,i===4?3.6:1.55,9,false)
   });
   screen.hidden=!enabled;toggle.hidden=!enabled||focused;
 }
 function extend(bounds){
   if(!enabled)return;
   if(focused)bounds.makeEmpty();
   const add=p=>bounds.expandByPoint(p.applyMatrix4(root.matrixWorld));
   if(focused){
     for(const x of [-106,106])for(const y of [-66,66])add(V(-60+x,-15+y,56.5))
   }else for(const x of [-195,313])for(const y of [-177.8,177.8]){
     add(V(x,y,base.position.z-7));add(V(x,y+deck.position.y,deck.position.z+8))
   }
   if(!focused)add(V(170,225,84));
   if(!focused)for(const x of [-165,45])add(V(x,50+deck.position.y,deck.position.z+display.position.z+14));
 }
 function position(node,x,y,z,w,h){
   const a=project(V(x-w/2,y+h/2,z)),b=project(V(x+w/2,y+h/2,z)),d=project(V(x-w/2,y-h/2,z));
   node.style.transform='matrix('+[(b[0]-a[0])/node.offsetWidth,(b[1]-a[1])/node.offsetWidth,(d[0]-a[0])/node.offsetHeight,(d[1]-a[1])/node.offsetHeight,...a].join(',')+')'
 }
 function hud(){
   if(!enabled)return;
   const y=deck.position.y,z=deck.position.z;
   position(screen,-60,y-15,z+display.position.z+14,sw,sh);
   if(!focused)position(toggle,247,y-89,z+22,29,30)
 }
 function labels(ctx){
   if(!enabled||focused)return;
   const dy=deck.position.y,dz=deck.position.z;
   const items=[['Raspberry Pi 5',137,-119+dy,dz+pi.position.z],['RT-65B',227,117,43],['Switch',247,-134+dy,dz+17],['Touchscreen',-60,55+dy,dz+display.position.z+14]];
   for(const [s,x,y,z] of items){
     const [u,v]=project(V(x,y,z)),w=ctx.measureText(s).width+12;
     ctx.fillStyle='#08151eee';ctx.fillRect(u-w/2,v-10,w,20);ctx.fillStyle='#f5d69c';ctx.fillText(s,u,v+1)
   }
 }
 function fallback(c,scale){
   if(!enabled)return;
   const rect=(x,y,z,w,h,color)=>{
     const [u,v]=project(V(x,y,z));c.fillStyle=color;c.fillRect(u-w*scale/2,v-h*scale/2,w*scale,h*scale);
   };
   rect(59,0,0,508,355.6,'#a6e5ff18');
   rect(227,75,20,100,150,'#96a5a9');
   for(let i=0;i<15;i++)for(let j=0;j<22;j++)rect(185+i*6,12+j*6,21,3,3,'#405260');
   rect(137,-69+deck.position.y,48,56,85,'#10704b');rect(131,-60+deck.position.y,50,19,19,'#becad0');
   rect(-60,-15+deck.position.y,55,205,122,'#080c11');rect(247,-94+deck.position.y,50,44,67,'#181d28')
 }
 function guides(ctx){
   if(!renderer||layout!=='exploded'||amount<.12)return;
   ctx.save();ctx.setLineDash([3,5]);ctx.lineWidth=1;ctx.strokeStyle='#b1d7ed59';
   const join=(a,b)=>{
     ctx.beginPath();ctx.moveTo(...project(V(...a)));ctx.lineTo(...project(V(...b)));ctx.stroke()
   };
   const {y,z}=deck.position;
   for(const [x,t] of mount)join([x,t,base.position.z+50],[x,t+y,z]);
   for(const x of [-163,43])join([x,-76+y,z],[x,-76+y,z+display.position.z]);
   for(const x of [112.5,161.5])join([x,-98+y,z],[x,-98+y,z+pi.position.z]);
   ctx.restore()
 }
 let wiring=false;
 function inspect(name){
   wiring=name==='wiring';
   const back=renderer&&name!=='pi'&&layout==='assembled';
   pi.scale.z=back?-1:1;
   pi.position.z=back?18:11+(layout==='exploded'?53*amount:0)
 }
 const leds=[];
 for(const [key,board] of Object.entries(boards)){
   for(const part of Object.values(mixerBoards[key].parts))if(part.v==='LED'){
     leds.push([board,V(...part.at,3)])
   }
 }
 function glow(ctx,scale){
   if(!renderer||focused)return;
   ctx.save();ctx.globalCompositeOperation='lighter';
   const r=Math.max(4,Math.min(33,15*scale));
   for(const [board,p] of leds){
     const [x,y]=project(p.clone().add(board.position));
     const light=ctx.createRadialGradient(x,y,0,x,y,r);
     light.addColorStop(0,'#a6ffb5');light.addColorStop(.12,'#20fc6cbb');light.addColorStop(.38,'#10ed6440');light.addColorStop(1,'#10ed6400');
     ctx.fillStyle=light;ctx.fillRect(x-r,y-r,2*r,2*r)
   }
   ctx.restore()
 }
 function target(name){
   const pos=deck.position;
   if(name==='wiring')return [V(0,-15,11),268];
   if(name==='pi')return [pi.position.clone().add(pos),115];
   if(name==='supply')return [supply.position.clone().add(V(0,0,33)),185];
   if(name==='rocker')return [rocker.position.clone().add(pos).add(V(0,0,18)),100];
   return [boards[name].position.clone(),{analog:350,adc:190,dsp:148,power:92}[name]]
 }
 return {get wiring(){return wiring},inspect,glow,target,arrange,extend,hud,labels,fallback,guides,power:on=>indicator.color.setHex(on?0x42ff92:0x234537),get visible(){return enabled},get focus(){return focused}};
}
