'use strict';
(()=>{
const $=id=>document.getElementById(id);
const nf=(n,d=2)=>n.toFixed(d).replace('-','−');
const mint='#5de8d4',orange='#ffb568',sky='#90bcff',silver='#aec1ce',grid='#273844',white='#eff6ff';
function title(id,rows){
 $(id).innerHTML=rows.map(([label,value])=>'<div><span>'+label+'</span><b>'+value+'</b></div>').join('');
}
function download(name,rows){
 const href=URL.createObjectURL(new Blob([rows.map(r=>r.join(',')).join('\r\n')],{type:'text/csv'}));
 const a=document.createElement('a');a.href=href;a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(href),5000);
}
function chart(id){
 const c=$(id),ctx=c.getContext('2d'),W=c.clientWidth,H=c.clientHeight,ratio=Math.min(2,window.devicePixelRatio||1);
 if(c.width!==Math.round(W*ratio)||c.height!==Math.round(H*ratio)){c.width=Math.round(W*ratio);c.height=Math.round(H*ratio)}
 ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,W,H);
 const text=(s,x,y,align='center',color=silver,size=W<450?10:12)=>{
   ctx.fillStyle=color;ctx.font=size+'px Mono,monospace';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(s,x,y)
 };
 const line=(points,color=grid,width=1)=>{
   ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();for(const [x,y] of points)ctx.lineTo(x,y);ctx.stroke()
 };
 const dot=(x,y,r,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,RF.tau);ctx.fill()};
 return {ctx,W,H,text,line,dot};
}
function axes(id,xticks,yticks){
 const p=chart(id),{W,H,line,text}=p;
 const x=f=>34+(W-52)*(f-xticks[0])/(xticks.at(-1)-xticks[0]);
 const y=v=>H-32-(H-47)*(v-yticks[0])/(yticks.at(-1)-yticks[0]);
 for(const f of xticks){line([[x(f),15],[x(f),H-32]]);text(f,x(f),H-18)}
 for(const v of yticks){line([[34,y(v)],[W-18,y(v)]]);text(v,27,y(v),'right')}
 text('Frequency (GHz)',W/2+7,H-4,'center',silver,10);
 return {...p,x,y};
}
function residualPlot(){
 const {ctx,x,y,line,dot}=axes('residual',[15,20,25,30,35],[0,1,2,3]);
 const edge=RF.guide(20,1).fc;
 ctx.fillStyle='#ffb5680a';ctx.fillRect(x(edge),y(3),x(35)-x(edge),y(0)-y(3));
 line([[x(edge),y(3)],[x(edge),y(0)]],'#af8253');
 for(const [f,e] of residuals)dot(x(f),y(e),3,f<edge?mint:orange);
}
let phase=0,paused=matchMedia('(prefers-reduced-motion:reduce)').matches,visible=true,last=0;
function modeData(){return RF.guide(+$('freq').value,+$('mode').value)}
function updateGuide(){
 const g=modeData(),i=+$('mode').value;
 const n=RF.modes.filter((m,k)=>RF.guide(g.f,k).beta>0).length;
 $('freq-out').textContent=nf(g.f)+' GHz';
 $('mode-label').textContent=RF.names[i]+' / '+(g.beta?'Propagating':'Evanescent');
 $('field-key').textContent='Axial '+(i===4?'E':'H')+' field';
 title('guide-values',[['Cutoff',nf(g.fc,3)+' GHz'],
   [g.beta?'Wavelength':'1/e length',nf(g.beta?g.wavelength:1000/g.alpha,1)+' mm'],
   [g.beta?'Group delay':'Exit field',g.beta?nf(g.delay*1e12,0)+' ps':nf(-20*g.alpha*.05/Math.LN10,1)+' dB']]);
 $('regime').textContent=[n===0?'No mode propagates.':n===1?'Only TE₁₀ propagates.':n+' modes can propagate.','The selected field '+(g.beta?'travels along the guide.':'decays with distance.')].join(' ');
 for(const b of document.querySelectorAll('[data-freq]'))b.setAttribute('aria-pressed',+b.dataset.freq===g.f);
 $('motion').textContent=paused?'Play phase':'Pause phase';
 drawField()
}
const slice=document.createElement('canvas');slice.width=180;slice.height=90;
const sctx=slice.getContext('2d'),pixels=sctx.createImageData(180,90);
const basis=RF.modes.map(([m,n],k)=>{
 const fn=k===4?Math.sin:Math.cos;
 return Float32Array.from({length:180*90},(_,i)=>fn(Math.PI*m*(i%180)/179)*fn(Math.PI*n*(1-Math.floor(i/180)/89)))
});
function drawField(){
 const {ctx,W,H,text,line,dot}=chart('field'),g=modeData(),idx=+$('mode').value;
 const a=W*.31,h=a/2,b=a+W*.07,t=W-6-b,mid=H*.49;
 const data=pixels.data,pattern=basis[idx];
 for(let i=0;i<pattern.length;i++){
   const v=pattern[i]*Math.cos(phase),u=Math.abs(v);
   data[4*i]=15+(v<0?240:78)*u;data[4*i+1]=30+(v<0?148:202)*u;
   data[4*i+2]=40+(v<0?53:172)*u;data[4*i+3]=255;
 }
 sctx.putImageData(pixels,0,0);ctx.drawImage(slice,4,mid-h/2,a,h);
 ctx.lineWidth=1.6;ctx.strokeStyle='#a89169';ctx.strokeRect(4,mid-h/2,a,h);
 text('10 × 5 mm',4+a/2,14,'center',white);
 text('Input aperture',4+a/2,H-11);
 text('50 mm path',b+t/2,14,'center',white);
 const amp=(H-73)*.43, x=u=>b+u*t, y=v=>mid-v*amp;
 for(let j=0;j<=5;j++)line([[x(j/5),y(1)],[x(j/5),y(-1)]]);
 for(const n of [-1,0,1])line([[x(0),y(n)],[x(1),y(n)]],n===0?'#476070':grid);
 const values=Array.from({length:501},(_,i)=>i/500);
 const envelope=u=>Math.exp(-g.alpha*.05*u);
 if(!g.beta)for(const sign of [-1,1])line(values.map(u=>[x(u),y(sign*envelope(u))]),'#987652');
 const coords=values.map(u=>[x(u),y(envelope(u)*Math.cos(phase-g.phase*u))]);
 line(coords,g.beta?mint:orange,2);
 ctx.lineTo(x(1),mid);ctx.lineTo(x(0),mid);ctx.closePath();ctx.fillStyle=g.beta?'#5de8d422':'#ffb56822';ctx.fill();
 dot(...coords[0],3,white);dot(...coords.at(-1),3,white);
 text('0',b,H-11,'left');text('Distance (mm)',b+t/2,H-11);text('50',W-5,H-11,'right');
}
function animate(now){
 if(!paused&&visible&&!document.hidden&&now-last>32){
   phase=(phase+Math.min(70,now-last)*RF.tau/4000)%RF.tau;last=now;drawField()
 }
 requestAnimationFrame(animate)
}
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting}).observe($('field'));
$('freq').oninput=$('mode').oninput=updateGuide;
for(const b of document.querySelectorAll('[data-freq]'))b.onclick=()=>{$('freq').value=b.dataset.freq;updateGuide()};
$('motion').onclick=()=>{paused=!paused;updateGuide()};
$('guide-save').onclick=()=>{
 const i=+$('mode').value;
 download('waveguide-model',[
 ['mode','frequency_GHz','cutoff_GHz','beta_rad_per_m','alpha_Np_per_m','model_delay_ps','wavelength_mm'],
 ...Array.from({length:401},(_,j)=>{
 const g=RF.guide(7.5+27.5*j/400,i);
 return [RF.names[i],g.f,g.fc,g.beta,g.alpha,g.delay===null?'':g.delay*1e12,g.wavelength??''];
 })]);
};
$('res-save').onclick=()=>download('hfss-phase-comparison',[['frequency_GHz','phase_residual_degrees','single_mode'],...residuals.map(([f,e])=>[f,e,Number(f<RF.guide(20,1).fc)])]);

const units={carrier:'GHz',rate:'MBd',db:'dB',center:'GHz',inductance:'nH',resistance:'Ω'};
function readConfig(){
 const cfg={enabled:$('enabled').checked,quiet:$('quiet').checked};
 for(const key in units){
   cfg[key]=+$(key).value;
   $(key+'-out').textContent=(key==='carrier'||key==='center'?nf(cfg[key]):cfg[key])+' '+units[key];
 }
 return cfg;
}
let sweep,packet,lastConfig;
function responsePlot(cfg){
 const {ctx,x,y,W,line,dot}=axes('sweep',[34,35,36,37,38,39,40,41,42],[-45,-36,-27,-18,-9,0]);
 const half=.675*cfg.rate/1000;
 ctx.fillStyle='#87afff30';ctx.fillRect(x(cfg.carrier-half),y(0),x(cfg.carrier+half)-x(cfg.carrier-half),y(-45)-y(0));
 line([[x(cfg.carrier),y(0)],[x(cfg.carrier),y(-45)]],sky);
 const db=p=>Math.max(-45,10*Math.log10(p));
 if(cfg.enabled)line(sweep.map(([f,n])=>[x(f),y(db(n.reflection))]),orange,1.7);
 line(sweep.map(([f,n])=>[x(f),y(db(n.transmission))]),mint,2);
 dot(x(cfg.carrier),y(db(RF.notch(cfg.carrier,cfg).transmission)),W>450?4:3,white);
}
function constellation(iq){
 const {ctx,W,H,line,text,dot}=chart('iq');
 const max=Math.max(1.2,...iq.flatMap(p=>[Math.abs(p[2]),Math.abs(p[3])]));
 const scale=Math.ceil(max*2)/2,center=W/2,s=(W/2-20)/scale;
 const x=a=>center+s*a,y=b=>center-s*b;
 ctx.fillStyle='#081117';ctx.fillRect(0,0,W,H);
 for(let i=-2;i<=2;i++){
   const c=i*scale/2;
   line([[x(c),20],[x(c),H-20]],i?grid:'#48616e');
   line([[20,y(c)],[W-20,y(c)]],i?grid:'#48616e');
 }
 for(const [, ,a,b,miss] of iq)dot(x(a),y(b),miss?1.8:1.25,miss?'#ffb568cf':'#5de8d465');
 for(const a of [-Math.SQRT1_2,Math.SQRT1_2])for(const b of [-Math.SQRT1_2,Math.SQRT1_2]){
   line([[x(a)-5,y(b)],[x(a)+5,y(b)]],white,2);line([[x(a),y(b)-5],[x(a),y(b)+5]],white,2)
 }
 text('Q',center,10);text('I',W-10,center);text('±'+scale,20,H-10,'left');
}
function updateLink(){
 const c=readConfig();
 for(const key of ['resistance','center','inductance'])$(key).disabled=!c.enabled;
 $('db').disabled=c.quiet;
 $('center-label').textContent=c.enabled?'Notch '+nf(c.center)+' GHz':'Bypass';
 $('capacitor').textContent=c.enabled?'C = '+nf(1e6/(RF.tau*c.center)**2/c.inductance,3)+' fF · ideal equivalent':'Through path only';
 sweep=Array.from({length:801},(_,i)=>[34+i/100,RF.notch(34+i/100,c)]);
 packet=RF.packet(c);lastConfig=c;
 const base=c.enabled?RF.packet({...c,enabled:false}):packet;
 const h=RF.notch(c.carrier,c);
 title('metrics',[['Carrier S₂₁',nf(10*Math.log10(h.transmission),1)+' dB'],['RMS EVM',nf(packet.evm,1)+'%'],['Bit errors',packet.errors+' / 4096']]);
 const inside=Math.abs(c.center-c.carrier)<=.675*c.rate/1000+1e-9;
 $('insight').textContent=c.enabled?(inside?'The resonance falls inside the signal band. ':'The resonance lies outside the signal band. ')+
   'At the carrier, '+nf(h.transmission*100,1)+'% of power passes, '+nf(h.reflection*100,1)+'% reflects and '+nf(h.loss*100,1)+'% dissipates.':'The guide carries the full signal. Only guide dispersion and any enabled receiver noise remain.';
 $('compare').textContent='With the notch bypassed, the same packet gives '+base.errors+' bit errors and '+nf(base.evm,2)+'% EVM.';
 responsePlot(c);constellation(packet.iq);
}
const plot=$('sweep');
function tune(e){
 const f=34+8*(e.clientX-plot.getBoundingClientRect().left-34)/(plot.clientWidth-52);
 const prev=$('carrier').value;
 $('carrier').value=f.toFixed(2);
 if(prev!==$('carrier').value)updateLink();
}
plot.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return;
 plot.setPointerCapture(e.pointerId);tune(e);
};
plot.onpointermove=e=>{if(plot.hasPointerCapture(e.pointerId))tune(e)};
for(const k of Object.keys(RF.initial))$(k).oninput=updateLink;
$('restore').onclick=()=>{
 for(const [k,v] of Object.entries(RF.initial))$(k)[typeof v==='boolean'?'checked':'value']=v;
 updateLink()
};
for(const b of document.querySelectorAll('[data-case]'))b.onclick=()=>{
 $('enabled').checked=true;
 $('carrier').value=+$('center').value+({center:0,edge:.675*+$('rate').value/1000,clear:+$('center').value>39?-1.6:1.6})[b.dataset.case];
 updateLink()
};
function meta(){
 return ['carrier_GHz','symbol_rate_MBd','EbN0_dB','noise_off','notch_enabled','f0_GHz','L_nH','R_ohm'];
}
function values(){
 const c=lastConfig;return [c.carrier,c.rate,c.db,+c.quiet,+c.enabled,c.center,c.inductance,c.resistance];
}
$('packet-save').onclick=()=>download('qpsk-packet',[['symbol','I_sent','Q_sent','I_equalized','Q_equalized','error_bits',...meta()],...packet.iq.map((row,i)=>[i,...row,...values()])]);
$('sweep-save').onclick=()=>download('notch-model',[['frequency_GHz','S21_re','S21_im','S11_re','S11_im','transmitted','reflected','dissipated',...meta()],...sweep.map(([f,h])=>[f,h.re,h.im,h.re-1,h.im,h.transmission,h.reflection,h.loss,...values()])]);
function init(){updateGuide();residualPlot();updateLink()}
init();requestAnimationFrame(animate);
document.fonts.ready.then(init);
window.addEventListener('resize',init);
})();
