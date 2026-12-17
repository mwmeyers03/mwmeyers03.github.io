// Node IDs are local to a board. Never equate two net numbers across files.
// An arrow across a component is a functional step, not a copper short.
const MixerPath=(()=>{
 const ids={A:'analog',C:'adc',D:'dsp',P:'power'};
 function pin(key){
   const [prefix,ref,pad]=key.split('.');
   const board=ids[prefix], data=mixerBoards[board],part=data.parts[ref];
   const p=part?.pads.find(v=>v[5]===pad);
   if(!p||!data.nets[p[4]]) throw Error('Missing terminal '+key);
   return {board,ref,pad,key,net:p[4],label:data.nets[p[4]],value:part.v,x:p[0],y:p[1]};
 }
 // Follow line endpoints, including branches that land within the pad.
 // Sides only meet at a plated hole or a via. Zones are not track segments.
 const cache=new Map();
 function copper(a,b){
   const key=a.key+'>'+b.key;
   if(cache.has(key))return cache.get(key);
   const board=mixerBoards[a.board],vertices=new Map();
   const point=(x,y,s)=>{
     const id=[x,y,s].join('/');
     if(!vertices.has(id))vertices.set(id,{x,y,s,edges:[],dist:Infinity});
     return vertices.get(id);
   };
   const join=(u,v)=>{
     const d=Math.hypot(u.x-v.x,u.y-v.y);
     u.edges.push([v,d]);v.edges.push([u,d]);
   };
   function at(x,y,s,radius){
     const v=point(x,y,s);
     v.r=Math.max(radius,v.r||0);
     return v;
   }
   for(const [n,x,y,u,v,w,s] of board.tracks)if(n===a.net)join(at(x,y,s,w/2),at(u,v,s,w/2));
   for(const [n,x,y,d] of board.vias)if(n===a.net)join(at(x,y,'F.Cu',d/2),at(x,y,'B.Cu',d/2));
   // Intersect round track ends even when their centerlines differ slightly.
   for(const u of vertices.values())for(const v of vertices.values()){
     if(u.s===v.s&&u!==v&&Math.hypot(u.x-v.x,u.y-v.y)<=u.r+v.r)join(u,v);
   }
   const pads=new Map();
   for(const [ref,part] of Object.entries(board.parts)){
     for(const [x,y,w,h,n,i,drill] of part.pads){
       if(n!==a.net)continue;
       const p=point(x,y,'pad');
       for(const v of vertices.values())if(v.s!=='pad'&&(drill||v.s==='F.Cu')&&Math.hypot(Math.max(0,Math.abs(v.x-x)-w/2),Math.max(0,Math.abs(v.y-y)-h/2))<=v.r)join(p,v);
       pads.set(ref+'.'+i,p);
     }
   }
   const start=pads.get(a.ref+'.'+a.pad),end=pads.get(b.ref+'.'+b.pad);
   start.dist=0;
   const queue=new Set(vertices.values());
   while(queue.size){
     let u;
     for(const v of queue)if(!u||v.dist<u.dist)u=v;
     if(!isFinite(u.dist)||u===end)break;
     queue.delete(u);
     for(const [v,d] of u.edges)if(v.dist>u.dist+d){v.dist=u.dist+d;v.prev=u}
   }
   let v=end,points=[];
   while(v){points.unshift([v.x,v.y]);v=v.prev}
   if(!isFinite(end.dist))points=null;
   cache.set(key,points);return points;
 }
 function chain(path){
   const nodes=path.split(' ').map(pin);
   return nodes.slice(1).map((b,i)=>{
     const a=nodes[i];
     if(a.board!==b.board){
       const power=a.board==='power';
       if(!power&&a.pad!==b.pad)throw Error('Check header pin at '+a.key);
       return {a,b,kind:power?'rail':a.ref==='J11'||b.ref==='J11'?'ribbon':'header'};
     }
     if(a.net===b.net){
       const points=copper(a,b);
       return {a,b,kind:points?'track':'zone',points};
     }
     if(a.ref!==b.ref)throw Error('Net mismatch '+a.key+' to '+b.key);
     return {a,b,kind:'device'};
   });
 }
 function route(ch=1,output='left',mode='audio'){
   const i=ch-1, mic=i<4,right=output.endsWith('right'),hp=output.startsWith('hp');
   const jack=['J3','J9','J4','J10','J5','J20','J6','J7'][i],amp=['U16','U19','U17','U20','U15','U15','U18','U18'][i];
   const gainPin=mic?6:ch%2?7:1,ic=mic?'IC1':'IC5';
   const cap=['C70','C100','C72','C102','C59','C58','C81','C80'][i];
   const p=mic?3:ch%2?5:3;
   const inCap=['C20','C19','C1','C2','C227','C226','C3','C4'][i],inputPin=[3,4,1,2][i%4];
   const n=2*ch-1,m=right?19:17,letter=right?'R':'L',side=right?'right':'left';
   const driver=right?'U34':'U35',dac=right?'C40':'C39';
   const stage=(name,title,text,path,other=[])=>({name,title,text,lines:chain(path),other:other.map(chain)});
   if(mode==='power'){
     const reg=mic?'IC5':'IC7',feed=mic?'R12':'R16';
     return [
       stage('Supply','External supply','The external supply enters J25 with +12 V, −12 V, 5 V and ground. The highlighted example follows the positive feed to the selected preamp.','P.J25.1 P.J23.1'),
       stage('Harness','Analog rail','J23 and J16 carry the positive rail on their respective boards. The jumper shape and terminal pairing are inferred from the rail labels.','P.J23.1 A.J16.5'),
       stage('Filtering','Local regulation','The positive input goes through R1 and the first regulator. The preamps and output stages branch from this filtered rail.','A.J16.5 A.R1.2 A.R1.1 A.IC1.1 A.IC1.3'),
       stage('Preamp','Supply to '+amp,'The second stage feeds '+(mic?'the SSM2019 microphone preamps.':'the OPA2134 line preamps.')+' Rail labels are KiCad net names. This view follows the positive supply only.','A.IC1.3 A.'+feed+'.2 A.'+feed+'.1 A.'+reg+'.1 A.'+reg+'.3 A.'+amp+'.'+(mic?7:8))
     ];
   }
   if(mode==='phantom'){
     if(!mic)throw Error('Phantom power requires an XLR input');
     const [feed,plus,minus]=[[56,44,46],[82,74,76],[54,45,47],[83,75,77]][i];
     return [
     stage('Input','Boost supply','The 12 V input passes through the current-sense resistor and the inductor. This is a functional diagram of the archived circuit.','P.J25.1 P.R4.1 P.R4.2 P.L2.2 P.L2.1'),
     stage('Switch','MC34063 switching node','IC3 switches the inductor node. D1 feeds the boosted rail and C8 stores charge. The layout calls this node 36V.','P.L2.1 P.D1.2 P.D1.1 P.IC1.5',['P.L2.1 P.IC3.1']),
     stage('Regulate','Phantom supply output','The archived layout labels the regulator output 36V_LDO. J1 makes it available to the analog board.','P.IC1.5 P.IC1.1 P.J1.1'),
     stage('Enable','Phantom header','The link between J1 and J17 is illustrative. J17 pin 2 to pin 3 represents an enabled switch. The model does not assert the physical switch position.','P.J1.1 A.J17.2 A.J17.3'),
     stage('Bias','Matched microphone feeds','The two 5.1 kΩ resistors bias the two XLR conductors together. The 47 µF coupling capacitors separate the DC supply from the preamp input.','A.J17.3 A.R'+feed+'.2 A.R'+feed+'.1 A.R'+plus+'.1 A.R'+plus+'.2 A.'+jack+'.2',['A.R'+feed+'.1 A.R'+minus+'.1 A.R'+minus+'.2 A.'+jack+'.3'])
     ];
   }
   const neg=['C71','C101','C73','C103'][i];
   const analogIn='A.'+jack+'.'+(mic?2:3)+' A.'+cap+'.'+(mic?'1 A.'+cap+'.2':'2 A.'+cap+'.1')+' A.'+amp+'.'+p;
   const audio=[
     stage('Input',mic?'Balanced microphone input':'Line input',mic?'XLR pins 2 and 3 feed separate coupling capacitors. Follow the positive leg in mint and the companion leg alongside it.':'The jack feeds a 0.1 µF coupling capacitor into one half of a dual OPA2134.',analogIn,mic?['A.'+jack+'.3 A.'+neg+'.1 A.'+neg+'.2 A.'+amp+'.2']:[]),
     stage('Gain',mic?'SSM2019 preamplifier':'OPA2134 preamplifier','The amplifier output becomes AIN_'+ch+'. Follow the board copper to pin '+n+' on the 20-pin connector.','A.'+amp+'.'+p+' A.'+amp+'.'+gainPin+' A.J11.'+n),
     stage('Ribbon','Across the shielded ribbon','Pin '+n+' carries AIN_'+ch+' to the converter board. Even pins carry analog ground. Pins 17 and 19 bring the two output channels back.','A.J11.'+n+' C.J1.'+n),
     stage('ADC','PCM1865 conversion','The 10 µF coupling capacitor feeds '+ic+' pin '+inputPin+'. The two converters share the digital audio data net labeled DIN.','C.J1.'+n+' C.'+inCap+'.'+(inputPin<3?'2 C.'+inCap+'.1':'1 C.'+inCap+'.2')+' C.'+ic+'.'+inputPin+' C.'+ic+'.18'),
     stage('Receive','Serial audio into the MCU','The data route passes through R12 to converter header J13 pin 2. The matching DSP header J4 routes SAI1_SD_B to the STM32.','C.'+ic+'.18 C.R12.1 C.R12.2 C.J13.2 D.J4.2 D.U2.2'),
     stage('Mix','STM32H755 processing','The selected input is routed to the '+side+' mix bus in this example. The dotted link inside U2 stands for digital processing. Firmware settings determine the actual mix.','D.U2.2 D.U2.37'),
     stage('Transmit','Serial audio to the DAC','SAI2_SD_B leaves U2 pin 37. The return through header pin 8 reaches the PCM1780 DATA input via R36 and R22.','D.U2.37 D.J4.8 C.J13.8 C.R36.2 C.R36.1 C.R22.1 C.R22.2 C.U9.6'),
     stage('DAC','Stereo conversion','PCM1780 pin '+(right?14:15)+' drives the '+side+' output. The analog signal passes through '+dac+' and returns on ribbon pin '+m+'.','C.U9.6 C.U9.'+(right?14:15)+' C.'+dac+'.1 C.'+dac+'.2 C.J1.'+m+' A.J11.'+m),
     stage('Filter','Post-DAC low-pass filter','VOUT_'+letter+' enters the OPA2134 active filter. The output feeds both the line driver and headphone branch. The trace follows the forward path through this feedback circuit.',right?'A.J11.19 A.R18.1 A.R18.2 A.R24.1 A.R24.2 A.U10.6 A.U10.7 A.R28.1 A.R28.2':'A.J11.17 A.R17.1 A.R17.2 A.R23.1 A.R23.2 A.U10.2 A.U10.1 A.R27.2 A.R27.1')
   ];
   const source=right?'A.R28.2':'A.R27.1',out=right?'J21':'J1';
   audio.push(hp?stage('Output','Headphone amplifier','The '+side+' signal passes through a coupling capacitor and series resistor to the TPA6110A2. Both channels share the J2 headphone jack.',source+(right?' A.C45.1 A.C45.2 A.R30.1 A.R30.2 A.U11.4 A.U11.5 A.J2.4':' A.C44.2 A.C44.1 A.R29.1 A.R29.2 A.U11.8 A.U11.7 A.J2.3')):
     stage('Output','Balanced '+side+' output','The NE5532 buffers one leg and inverts the other. The two polarities reach pins 4 and 3 of '+out+'.',source+' A.'+driver+'.5 A.'+driver+'.7 A.'+out+'.4',['A.'+driver+'.7 A.'+(right?'R169':'R167')+'.1 A.'+(right?'R169':'R167')+'.2 A.'+driver+'.2 A.'+driver+'.1 A.'+out+'.3']));
   return audio;
 }
 return {route,pin};
})();
