// Shared KiCad footprint renderer for the single board and assembly views.
function packageSize(id,ref){
 const {parts}=mixerBoards[id];

 const {at,pads,pkg,back,a}=parts[ref],xs=pads.map(p=>p[0]),ys=pads.map(p=>p[1]);
 const minX=Math.min(...xs),minY=Math.min(...ys),maxX=Math.max(...xs),maxY=Math.max(...ys);
 let [x,y]=at, w=maxX-minX+1,h=maxY-minY+1,height=1,kind='chip';
 const middle=()=>{x=(minX+maxX)/2;y=(minY+maxY)/2};
 const size=(u,v,z)=>{[w,h]=a%180?[v,u]:[u,v];height=z};
 if(ref[0]==='H'){kind='hole';size(3.2,3.2,0)}
 else if(ref==='U2'){kind='mcu';size(20,20,1.65)}
 else if(ref[0]==='X'){kind='xtal';size(ref==='X3'?3.2:2,1.6,.8)}
 else if(pkg.includes('Jack_XLR')){kind='xlr';x-=7.62;size(23.6,24,24)}
 else if(pkg.startsWith('ACJ')){kind='jack';x-=5.525;y+=5.525;size(15.8,15.8,16.6)}
 else if(pkg.startsWith('TerminalBlock')){kind='terminal';middle();size(20,8,10)}
 else if(ref[0]==='J'){
   kind=pkg.includes('Socket')?'socket':pads.length===20?'shroud':'header';middle();
   const wideRow=maxX-minX>maxY-minY;
   w=maxX-minX+(kind==='shroud'?(wideRow?9.9:6.4):2.54);
   h=maxY-minY+(kind==='shroud'?(wideRow?6.4:9.9):2.54);height=back?1:8.6;
 }else if(pkg.startsWith('CP_Elec')){
   const [d,z]=pkg.slice(8).split('x').map(Number);kind='can';size(d,d,z);
 }else if(/^(IC|U)/.test(ref)){
   kind='ic';size(...(pkg.startsWith('XC6902')?[3.8,2,1.4]:pkg.startsWith('SOT230')?[3.6,6.5,1.7]:pads.length===30?[4.4,7.8,1.2]:pads.length===16?[3.9,4.9,1.2]:pads.length===5?[1.6,2.9,1.2]:pkg.startsWith('HV')||pkg.startsWith('SOP65')?[3,3,1]:[3.9,4.9,1.6]));
 }else{
   kind=ref[0]==='L'?'coil':ref.startsWith('DZ')||ref==='D1'&&id==='power'?'diode':ref[0]==='D'?'led':ref[0]==='C'?'cap':'res';
   size(...(kind==='coil'?[3,3,2]:kind==='diode'?[4.5,3.6,2]:pkg.includes('0402')?[1,.5,.46]:pkg.includes('0603')?[1.6,.8,.8]:pkg.includes('2512')?[6.3,3.2,.6]:[2,1.25,kind==='res'?.45:1]));
 }
 return {ref,x,y,w,h,height,pads,kind,back};
}
function makePCB(T,r,id,small=false){
 const {w:W,h:H,parts,nets,tracks,planes,labels,vias}=mixerBoards[id];
 const chips=Object.keys(parts).map(ref=>packageSize(id,ref));
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 function pour(ctx,side,color){
 for(const [s,n,p] of planes)if(s===side){
   ctx.beginPath();for(let i=0;i<p.length;i+=2)ctx.lineTo(p[i]/100,p[i+1]/100);
   ctx.fillStyle=color(n);ctx.fill('evenodd');
 }
}

  const base=new T.Group(), underside=new T.Group(), components=new T.Group(), copper=new T.Group(), core=new T.Group();
 base.add(components,copper,core,underside);
 let rng=753;
 const rand=()=> (rng=rng*16807%2147483647)/2147483647;

  const flatMat=color=>new T.MeshBasicMaterial({color});
 const metal=(color,specular=0x829aab,shininess=28)=>new T.MeshPhongMaterial({color,specular,shininess});
 const black=metal(0x0b0d10,0x15191e),dark=metal(0x070e16,0x141b21),gold=metal(0xe79c36,0x633f15,20),
 solder=metal(0x697579,0x333b3c,19),edge=metal(0x0c494c),ceramic=metal(0x977354,0x392d22),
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
 const art=n=>{const width=small?Math.min(n,Math.round(Math.min(2100,W*10))):n;return tex(width,Math.round(width*H/W))};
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
   // Place generated reference text only where the artwork has clearance.
   const obstacles=normal?[
     ...chips.map(c=>[c.x,c.y,c.w/2+.25,c.h/2+.25]),
     ...chips.flatMap(c=>c.pads.map(([x,y,w,h])=>[x,y,w/2,h/2])),
     ...vias.map(([,x,y,d])=>[x,y,d/2,d/2])
   ]:[];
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
    if(!mcu){
      const size=head?1.25:.9,rx=size*.32*ref.length,ry=size*.42;
      for(const target of [y+tall/2+size*.98,y-tall/2-size*.98]){
        if(Math.abs(target)+ry>H/2||obstacles.some(([u,v,a,b])=>Math.abs(x-u)<rx+a&&Math.abs(target-v)<ry+b))continue;
        silk(ref,x,target,size);obstacles.push([x,target,rx,ry]);break;
      }
    }
    // Contact shadows stay under the footprint when the board scale changes.
    const density=ctx.canvas.width/W;
    ctx.save();ctx.shadowBlur=density*Math.min(2.5,.22+height*.23);
    ctx.shadowOffsetX=density*height*.15;ctx.shadowOffsetY=density*height*.23;
    ctx.shadowColor='#000b';fill(x,y,width,tall,'#021e1699');ctx.restore();
    if(kind==='led'){
      const glow=ctx.createRadialGradient(x,y,0,x,y,3.25);
      glow.addColorStop(0,'#80ffcb');glow.addColorStop(.27,'#1be68183');glow.addColorStop(1,'#00e09100');
      ctx.save();ctx.globalCompositeOperation='lighter';fill(x,y,6.5,6.5,glow);ctx.restore();
    }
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
 plot(mask,0);if(!small){plot(back,1);plot(xrayArt,2);plot(plane,3);plot(plane2,4)}
 panel(0x937335,-.8,1.53);
 const top=face(mask,W,H,0,0,0,core),traces=face(xrayArt,W,H,0,0,.017,core);
 const rearMask=face(back,W,H,0,0,-1.58,core);rearMask.rotation.y=Math.PI;
 rearMask.material.map.repeat.x=-1;rearMask.material.map.offset.x=1;
 const stack=[];
 for(let i=1;!small&&i<=3;i++){
   const group=new T.Group();stack.push(group);base.add(group);
   panel(i===3?0x06543b:0x7c5632,-.20,.35,group);face(i===3?back:i===2?plane2:plane,W,H,0,0,0,group);
 }
 // Dimensions in mm. Package bodies are illustrative; contacts land on KiCad pad coordinates.
 const nylon=metal(0x20242a,0x242830),tin=metal(0x757c82,0x444c54,29),
   lead=metal(0xa4783c,0xccab63,18),resin=metal(0x1e2124,0x101317),
   nickel=metal(0x707c82,0x808c98,42),groove=metal(0x343c45,0x454e55,28),
   recess=flatMat(0x020507),lens=flatMat(0x9cffe2),die=flatMat(0x36e889),
   housing=metal(0x0c674f,0x12312a),rib=metal(0x138260,0x245343);
 const tipShape=new T.CylinderGeometry(.22,.5,1,4);tipShape.rotateY(Math.PI/4);tipShape.rotateX(Math.PI/2);
 // Shared lathed profiles give the hardware real rims, inner walls and chamfers.
 function turned(profile,segs=32){
   const g=new T.LatheGeometry(profile.map(([radius,z])=>new T.Vector2(radius,z)),segs);
   return g.rotateX(Math.PI/2);
 }
 const ferrule=turned([[.49,0],[.5,.06],[.5,.87],[.465,1],[.375,1],[.32,.88],[.32,0]],44);
 const sleeve=turned([[.47,0],[.5,.12],[.5,.82],[.485,.96],[.446,1],[.41,.97],[.405,0]],44);
 const nut=turned([[.45,0],[.5,.18],[.5,.82],[.445,1],[.329,1],[.329,0]],6);
 const flared=turned([[.5,0],[.44,.23],[.37,.43],[.29,.8],[.28,1],[.02,1]],12);
 const collar=turned([[.47,0],[.5,.08],[.5,.22],[.478,.28],[.475,.36],[.5,.41],[.5,.92],[.49,.985],[.46,1],[.11,1]],32);
 const heel=turned([[.025,0],[.29,0],[.34,.14],[.415,.56],[.50,.92],[.50,1]],12);
 // An octagonal molded outline, with a narrow bevel that catches the grazing light.
 function mold(cut,bevel){
   const s=new T.Shape(),a=.5-cut;
   s.moveTo(-a,-.5);s.lineTo(a,-.5);s.lineTo(.5,-a);s.lineTo(.5,a);
   s.lineTo(a,.5);s.lineTo(-a,.5);s.lineTo(-.5,a);s.lineTo(-.5,-a);s.closePath();
   const g=new T.ExtrudeGeometry(s,{depth:1,bevelEnabled:true,bevelThickness:bevel*2,bevelSize:bevel,bevelSegments:1});
   g.center();g.scale(1/(1+bevel*2),1/(1+bevel*2),1/(1+bevel*4));return g;
 }
 const beveled=mold(.05,.026),clipped=mold(.16,.018);
 // Print component legends as one textured mesh, rather than one draw per part.
 const ink=tex(2048,512),verts=[],uv=[];let tx=2,ty=2,row=0;
 function stamp(x,y,z,w,h,angle,lines,px=96,color='#c1bbb1'){
   const py=Math.ceil(px*h/w);
   if(tx+px+2>ink.canvas.width){tx=2;ty+=row+4;row=0}
   if(ty+py+2>ink.canvas.height)return;
   row=Math.max(row,py);
   ink.textBaseline='middle';ink.textAlign='center';ink.fillStyle=color;
   ink.font='600 '+Math.floor(.81*py/lines.length)+'px monospace';
   lines.forEach((line,i)=>ink.fillText(line,tx+px/2,ty+py*(i+.53)/lines.length,px*.97));
   const co=Math.cos(angle),si=Math.sin(angle);
   for(const [i,j] of [[0,1],[1,1],[1,0],[0,1],[1,0],[0,0]]){
     const dx=(i-.5)*w,dy=(.5-j)*h;
     verts.push(x+co*dx-si*dy,y+si*dx+co*dy,z);
     uv.push((tx+i*px)/ink.canvas.width,1-(ty+j*py)/ink.canvas.height);
   }
   tx+=px+4;
 }
 function ohms(v){
   if(/^0R?$/.test(v))return '0';
   if(v==='0.22')return 'R22';
   const value=parseFloat(v)*(/k$/i.test(v)?1000:/M$/.test(v)?1e6:1);
   if(!Number.isFinite(value)||value<10)return '';
   const exp=Math.floor(Math.log10(value))-1;
   return Math.round(value/10**exp)+String(exp);
 }
 function stem(x,y,z,d,h,mat,profile,group=components){
   put(mat,x,y,z,d,d,h,profile,group);
 }
 for(const {ref,x,y,w,h,pads,kind,back,height} of chips){
   const {v:value,a,pkg}=parts[ref],angle=a*Math.PI/180;
   // Show soldered terminal tails only at plated holes, not locator pegs or M3 cuts.
   for(const [u,v,p,,net,pin,hole] of pads)if(hole&&pin){
     const side=back?components:underside;
     if(back)stem(u,v,0,p*.89,.52,solder,flared,side);
     else stem(u,v,-2.21,p*.89,.61,solder,heel,side);
     const gauge=Math.min(hole*.63,.95);
     put(tin,u,v,back?.45:-2.43,gauge,gauge,back?1.42:2.75,cube,side);
   }
   if(kind==='mcu'||kind==='ic'){
     const mcu=kind==='mcu',z=height*.5;
     // Gull-wing terminations: heel under the package, vertical bend and soldered toe.
     for(const [px,py,pw,ph] of pads){
       const dx=px-x,dy=py-y;
       box(solder,px,py,.061,pw,ph,.104);
       if(Math.abs(dx)<w*.4&&Math.abs(dy)<h*.4)continue;
       const hor=pkg.startsWith("XC6902")||Math.abs(dx)/w>Math.abs(dy)/h,s=Math.sign(hor?dx:dy);
       const gap=Math.abs(hor?dx:dy)-(hor?w:h)/2;
       if(gap<.04)continue;
       const len=hor?pw:ph,b=(hor?ph:pw)*.7,foot=Math.min(.44*len,.44*gap+.19),heelX=gap*.42;
       const leg=(offset,dz,l,t)=>box(tin,px+(hor?s*offset:0),py+(hor?0:s*offset),dz,hor?l:b,hor?b:l,t);
       leg(-.5*(gap+heelX+.12),z,gap-heelX+.25,.13);
       leg(-heelX,(z+.17)/2,.16,z-.067);
       leg((foot-heelX)*.5,.16,foot+heelX+.12,.125);
     }
     put(black,x,y,height*.42,w,h,height*.63,beveled);
     put(resin,x,y,height*.77,w*.99,h*.99,height*.46,beveled);
     const first=pads.find(p=>p[5]==='1')||pads[0];
     if(mcu){
       stamp(x-2.8,y+.39,height+.018,9.8,4.32,0,['STM32H755','ZIT6'],410);
       stamp(x-4.25,y-4.04,height+.018,6.6,1.42,0,['LQFP144'],208,'#8e928e');
       stamp(x+4.7,y+5.67,height+.018,4,1.85,0,['ARM'],150);
       for(const d of [-1,1]){
         disc(black,x+d*8.2,y-d*8.2,height+.002,1.52,.012);
         disc(nylon,x+d*8.2,y-d*8.2,height+.012,1.23,.012);
       }
       disc(dark,x-8.24,y+6.33,height+.003,.62,.018);
       const code=tex(128,128);code.fillStyle='#a4a598';
       for(let i=0;i<14;i++)for(let j=0;j<14;j++)if(rand()>.50||i===0||j===13)code.fillRect(5+i*8,5+j*8,8,8);
       face(code,4,4,x+4.5,y-3.3,height+.02,components);
     }else{
       disc(black,x+Math.sign(first[0]-x)*w*.36,y+Math.sign(first[1]-y)*h*.36,height+.014,Math.min(.49,w*.16,h*.16),.024);
       const marking=value.split(/[-_]/)[0].slice(0,10);
       stamp(x,y,height+.025,Math.max(w,h)*.86,Math.min(w,h)*.25,h>w?Math.PI/2:0,[marking],144);
     }
   }else if(kind==='xlr'){
     // Vertical combo receptacle with recessed face, latch and two chassis ears.
     put(black,x,y,4.55,23.6,24,8.5,clipped);
     disc(nylon,x,y,10.2,23.8,7.2);
     for(const s of [-1,1]){
       const u=x+s*9.15,v=y-s*10.16;
       put(black,u,v,10.85,7.25,5.7,5.65,clipped);
       disc(recess,u,v,13.73,3,.2);
       stem(u,v,13.7,3.7,.44,groove,sleeve);
       disc(tin,u,v,14.25,3.46,.34);
       for(const dir of [1,-1])put(black,u,v,14.44,2.1,.36,.05,cube,components,s*dir*.785);
     }
     stem(x,y,12.5,23.25,11,black,sleeve);
     stem(x,y,22.7,23.32,.85,nylon,sleeve);
     disc(recess,x,y,14.5,19.8,2);
     disc(nylon,x,y,18.39,17.65,6.4);
     stem(x,y,21.23,17.76,.53,black,sleeve);
     // Shiny spring contacts down in each dark socket.
     for(const [dx,dy] of [[-5.95,1.65],[5.95,1.65],[0,-6.14]]){
       disc(recess,x+dx,y+dy,21.6,3.04,.14);
       stem(x+dx,y+dy,21.62,3.31,.65,black,ferrule);
       stem(x+dx,y+dy,21.68,2.2,.11,lead,sleeve);
     }
     disc(recess,x,y,21.72,7,.18);
     stem(x,y,21.59,8.37,.79,black,sleeve);
     stem(x,y,21.76,6.2,.22,groove,sleeve);
     box(dark,x,y+6,21.67,4.25,2.9,.16);
     put(nickel,x,y+9.75,22.5,4.7,4.5,1.7,beveled);
     put(tin,x,y+11.15,23.42,7.05,4.2,1.23,beveled);
     for(const off of [-1,0,1])box(groove,x,y+11.3+off*.72,24.04,5.28,.22,.12);
   }else if(kind==='jack'){
     put(black,x,y,5.7,15.8,15.8,11.3,beveled);
     put(nylon,x,y,11.14,15.72,15.72,1.2,clipped);
     disc(recess,x,y,11.8,12,.16);
     stem(x,y,11.72,13,.72,nickel,sleeve);
     stem(x,y,12.06,14.2,2.26,tin,nut);
     stem(x,y,13.96,10.4,2.62,nickel,ferrule);
     for(let n=0;n<4;n++)stem(x,y,14.21+n*.44,10.56,.19,tin,sleeve);
     disc(recess,x,y,14.39,6.7,.35);
     stem(x,y,14.52,6.7,.5,groove,sleeve);
   }else if(kind==='terminal'){
     // Split the housing around each wire tunnel. The top faces have inset screw wells.
     box(housing,x,y,1.18,w,h,2.32);
     box(housing,x,y+1.15,4.47,w,h-2.3,4.35);
     for(const [u,v] of pads){
       box(groove,u,v-1.8,4.3,3.79,.23,3.86);
       box(recess,u,v-1.99,4.25,3.32,.22,3.38);
       box(lead,u,v-2.11,5.03,2.8,.23,.56);
       for(const side of [-1,1])box(rib,u+side*2.21,v-3.18,4.45,.58,2.45,4.34);
       put(rib,u,v,7.16,4.95,8.68,1.85,beveled);
       put(housing,u,v+.72,8.9,4.93,6.74,2.1,beveled);
       disc(recess,u,v+.53,9.98,3.96,.09);
       stem(u,v+.53,9.92,4.53,.46,housing,sleeve);
       disc(tin,u,v+.53,10.11,3.32,.27);
       put(dark,u,v+.53,10.26,3.14,.5,.066,cube,components,rand()*2.1);
       box(rib,u,v-3.11,8.13,4.72,.52,.38);
     }
   }else if(kind==='can'){
     put(black,x,y,.39,w*1.04,h*1.04,.78,clipped);
     for(const [u,v,p,q] of pads)box(tin,u,v,.11,p,q,.2);
     stem(x,y,.65,w,height-.66,nickel,collar);
     disc(tin,x,y,height-.013,w*.89,.076);
     // Dark stripe faces the negative terminal, including on rotated footprints.
     const mark=angle;
     put(black,x+w*.298*Math.cos(mark),y+w*.298*Math.sin(mark),height+.046,w*.17,w*.62,.047,cube,components,mark);
     stamp(x-w*.074*Math.cos(mark),y-w*.074*Math.sin(mark),height+.048,w*.48,w*.215,mark,[value.split('_')[0]],96,'#37434b');
   }else if(kind==='hole'){
     disc(groove,x,y,.025,3.6,.05,core);disc(recess,x,y,.06,3.2,.04,core);
   }else if(back){
     for(const [u,v] of pads){
       put(nylon,u,v,-2.85,2.49,2.49,2.54,clipped,underside);
       put(lead,u,v,-6.75,.64,.64,5.9,cube,underside);
       put(gold,u,v,-9.76,.41,.41,.15,cube,underside);
     }
   }else if(ref[0]==='J'){
     const shroud=kind==='shroud',socket=kind==='socket';
     if(shroud){
       put(black,x,y,1.14,w,h,2.25,beveled);
       for(const s of [-1,1]){
         put(nylon,x+s*(w/2-.56),y,4.39,1.12,h,8.77,beveled);
         put(nylon,x+s*(w/4+1.03),y-h/2+.5,4.39,w/2-2.06,1,8.77,beveled);
         for(const delta of [-2,2])box(black,x+s*(w/2-.51),y+delta,4.1,1.45,1.08,7.98);
       }
       put(nylon,x,y+h/2-.5,4.39,w,1,8.77,beveled);
       box(dark,x,y,2.26,w-2,h-2,.05);
     }
     for(const [u,v] of pads){
       if(socket){
         put(nylon,u,v,4.05,2.53,2.53,8.1,beveled);
         box(black,u,v,8.12,1.73,1.73,.05);
         box(lead,u,v,8.16,1.11,1.11,.05);
         box(recess,u,v,8.19,.92,.92,.03);
       }else{
         if(!shroud)put(nylon,u,v,1.31,2.5,2.5,2.54,clipped);
         box(lead,u,v,5.26,.64,.64,5.85);
         put(gold,u,v,8.40,.93,.93,.47,tipShape);
       }
     }
   }else if(kind==='xtal'){
     for(const [px,py,pw,ph] of pads)box(solder,px,py,.06,pw,ph,.095);
     put(black,x,y,.27,w,h,.41,beveled);put(tin,x,y,.56,w,h,.29,beveled);
     put(nickel,x,y,.74,w-.24,h-.18,.16,beveled);
     stamp(x,y,.83,w*.72,.48,0,[ref==='X3'?'32.768':'32M'],112,'#152129');
   }else{
     const vert=w<h,cap=kind==='cap',passive=kind==='res'||cap;
     const d=passive?(cap?height:.43):height;
     for(const [px,py,pw,ph,no,pin] of pads){
       box(solder,px,py,.077,pw,ph,.14);
       const bw=vert?w:Math.min(.42,w*.22),bh=vert?Math.min(.42,h*.22):h;
       const px1=x+(px-x)*.79,py1=y+(py-y)*.79;
       box(tin,px1,py1,.12+d/2,bw,bh,passive?d+.026:d*.47);
       if(kind==='diode'&&pin==='1')box(white,x+(px-x)*.57,y+(py-y)*.57,d+.138,bw,bh,.05);
     }
     if(kind==='led'){
       box(white,x,y,.23,w,h,.33);
       put(die,x,y,.46,w*.83,h*.83,.24,beveled);
       box(lens,x,y,.6,w*.51,h*.59,.049);
     }else{
       put(cap?ceramic:kind==='coil'?nylon:black,x,y,.11+d/2,w,h,d,passive?cube:beveled);
       if(kind==='res'&&Math.max(w,h)>1.4)stamp(x,y,d+.132,Math.max(w,h)*.49,Math.min(w,h)*.39,angle,[ohms(value)],60);
       if(kind==='coil')stamp(x,y,d+.135,2,.83,angle,[value],88);
     }
   }
 }
 if(verts.length){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   components.add(new T.Mesh(geo,new T.MeshBasicMaterial({map:texture(ink),transparent:true,depthWrite:false})));
 }

  batches.forEach(({mat,shape,group,transforms})=>{
   const instances=new T.InstancedMesh(shape,mat,transforms.length);
   transforms.forEach((m,i)=>instances.setMatrixAt(i,m));instances.frustumCulled=false;group.add(instances)
 });

 traces.visible=rearMask.visible=false;
 stack.forEach(g=>g.visible=false);
 return {base,components,core,underside,stack,top,traces,rearMask,face,cube,art};
}
