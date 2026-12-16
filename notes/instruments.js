// Interactive companions to the technical notes. No server or outside data calls.
(() => {
'use strict';
const $=s=>document.querySelector(s), id=document.body.dataset.note;
const C=$('#controls'), box=$('#diagram'), stats=$('#results'), table=$('#values');
const n=(v,k=2)=>Number(v).toFixed(k), pct=v=>n(v*100,2)+'%', dB=v=>n(v)+' dB', seq=(m,f)=>Array.from({length:m},(_,i)=>f(i));
const steps=(m,f,start=0)=>seq(m,i=>f(i+start)), teal='#61ecda',amber='#ffc069',gray='#9ab3cc';
let draw,controls=[],csv='';
function readouts(...items){
 stats.innerHTML=items.map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join('');
}
function slider(label,min,max,start,unit='',step=1){
 const e=document.createElement('label');
 e.innerHTML='<span>'+label+' <output></output></span><input type="range" min="'+min+'" max="'+max+'" value="'+start+'" step="'+step+'">';
 C.append(e);const input=e.querySelector('input');
 const update=()=>{const value=input.value+unit;e.querySelector('output').value=value;input.setAttribute('aria-valuetext',value)};
 input.oninput=()=>{update();draw()};update();controls.push(()=>{input.value=start;update()});return ()=>Number(input.value)
}
function select(label,items,start=0){
 const e=document.createElement('label');
 e.innerHTML='<span>'+label+'</span><select>'+items.map(t=>'<option>'+t+'</option>').join('')+'</select>';
 C.append(e);const s=e.querySelector('select');s.selectedIndex=start;s.onchange=()=>draw();controls.push(()=>s.selectedIndex=start);return ()=>s.selectedIndex
}
function values(head,rows){
 const fmt=v=>typeof v==='number'?Number(v.toPrecision(8)):v;
 table.innerHTML='<table><thead><tr>'+head.map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+fmt(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 csv=[head,...rows].map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')
}
const text=(x,y,t,c='#b1c2ce',a='middle')=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" text-anchor="'+a+'">'+t+'</text>';
const line=(x,y,u,v,c='#293c47',w=1)=>'<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke="'+c+'" stroke-width="'+w+'"/>';
const rect=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="3" fill="'+c+'"/>';
function svg(content,caption){
 box.innerHTML='<svg role="img" aria-label="'+caption+'" viewBox="0 0 560 270">'+content+'</svg>'
}
function plot(head,rows,{mark,zero=true,top,bottom,log=false,ticks,scatter=[],bars=false,colors=[teal,amber,gray]}={}){
 values(head,rows);
 const X=log?Math.log10:v=>v,a=X(rows[0][0]),b=X(rows.at(-1)[0]);
 const ys=rows.flatMap(r=>r.slice(1)).filter(v=>v!==null);
 const lo=bottom??Math.min(zero?0:Infinity,...ys),hi=top??Math.max(...ys);
 const p=x=>62+454*(X(x)-a)/(b-a),q=y=>205-175*(y-lo)/((hi-lo)||1);
 const fmt=v=>Math.abs(v)<1e-9?0:+v.toPrecision(3);
 let s='';
 for(let i=0;i<=4;i++){
  const v=lo+(hi-lo)*i/4;
  s+=line(62,q(v),516,q(v))+text(53,q(v)+5,fmt(v),gray,'end')
 }
 for(const x of ticks||seq(5,i=>log?10**(a+(b-a)*i/4):a+(b-a)*i/4)){
  s+=line(p(x),30,p(x),205)+text(p(x),229,fmt(x))
 }
 s+=text(290,259,head[0]);
 if(mark!=null)s+=line(p(mark),20,p(mark),210,'#a2b9c7',2);
 head.slice(1).forEach((name,j)=>{
  const dots=rows.filter(r=>r[j+1]!=null).map(r=>[p(r[0]),q(r[j+1])]);
  const c=colors[j];
  if(!scatter.includes(j)&&!bars)s+='<polyline fill="none" points="'+dots.map(d=>d.join(',')).join(' ')+'" stroke="'+c+'" stroke-width="3.2" stroke-linejoin="round"/>';
  if(bars)for(const [x,y] of dots)s+=rect(x-10,y,20,205-y,c);
  if(scatter.includes(j)||dots.length<=20)for(const [x,y] of dots)s+='<circle cx="'+x+'" cy="'+y+'" r="5" fill="'+c+'"/>';
 });
 svg(s,head.join(' · '));
 $('#legend').innerHTML=head.slice(1).map((h,j)=>'<span style="color:'+colors[j]+'">● '+h+'</span>').join('')
}
const instruments={
 mixer(){
  const trial=slider('Trial',1,10,1),rows=source.map(([i,v,w,r])=>[i,r,20*Math.log10(v/w)]);
  return ()=>{
   const i=trial()-1,[,v,w]=source[i],r=rows[i];
   plot(['Trial','Reported dB','RMS ratio dB'],rows,{mark:i+1,top:55,bottom:47,ticks:[1,3,5,7,10]});
   readouts(['Output RMS',n(v,4)+' V'],['Noise RMS',n(w*1000,4)+' mV'],['Reported',dB(r[1])],['Recalculated',dB(r[2])])
  }
 },
 room(){
  const cases=select('Archived example',source.map(v=>'Room '+v[0]));
  return ()=>{
   const j=cases(),[id,r,t]=source[j],rows=source.map(([k,a,b])=>[k,a,b]);
   plot(['Room ID','Reference ms','Prediction ms'],rows,{mark:id,scatter:[0,1],ticks:[0,1,4,5],top:800});
   readouts(['Reference',n(r,3)+' ms'],['Prediction',n(t,3)+' ms'],['Signed error',n(t-r,3)+' ms'],['Absolute error',n(Math.abs(t-r),3)+' ms'])
  }
 },
 sensor(){
  const bit=select('Direction',['Write','Read']),ack=select('Ninth clock',['No acknowledgment','Acknowledgment']);
  return ()=>{
   const v=26+bit(),bits=(v.toString(2).padStart(8,'0')+(1-ack())).split('').map(Number);
   let s=text(35,71,'SCL')+text(35,170,'SDA');
   bits.forEach((b,i)=>{
    const x=61+54*i,c=i<7?teal:i===7?amber:gray;
    s+=text(x+26,26,i<7?'A'+(6-i):i===7?'R/W':'ACK',c);
    s+=line(x,89,x+14,89,gray,2)+line(x+14,89,x+14,46,gray,2)+line(x+14,46,x+41,46,gray,2)+line(x+41,46,x+41,89,gray,2)+line(x+41,89,x+54,89,gray,2);
    const Y=190-63*b;
    if(i)s+=line(x,190-63*bits[i-1],x,Y,c,3);
    s+=line(x,Y,x+54,Y,c,3)+text(x+26,226,b,c);
   });
   svg(s,'Address and direction bits with acknowledgment');values(['Clock','Role','SDA'],bits.map((v,i)=>[i+1,i<7?'Address':i===7?'Direction':'ACK',v]));
   readouts(['Seven-bit address','0x0D'],['Address byte','0x'+v.toString(16).toUpperCase()],['Ninth bit',bits[8]?'High · NAK':'Low · ACK'],['Matches capture',!bit()&&!ack()?'Yes':'No'])
  }
 },
 camera(){
  const rep=slider('Replaced matches',0,90,60,'%',5),budget=slider('Draws',16,512,256,'',16);
  return ()=>{
   const I=120-Math.round(rep()*1.2),q=seq(6,j=>(I-j)/(120-j)).reduce((a,b)=>a*b,1);
   const prob=k=>1-(1-q)**k;
   plot(['Draws','Clean pool probability (%)'],seq(33,j=>[j*16,100*prob(j*16)]),{mark:budget(),top:100});
   readouts(['Original matches',I+' / 120'],['One clean draw',n(q*100,5)+'%'],['At least one',pct(prob(budget()))],['Draws for 95%',q===1?'1':Math.ceil(Math.log(.05)/Math.log1p(-q)).toLocaleString('en')])
  }
 },
 lens(){
  const hz=slider('Test tone',250,650,440,' Hz'),size=select('Window length',[1024,2048,4096,8192],1);
  return ()=>{
   const N=1024*2**size(),step=48000/N,index=f=>Math.round(f/step),err=f=>index(f)*step-f;
   plot(['Input tone (Hz)','Nearest-bin error (Hz)'],seq(401,i=>[250+i,err(250+i)]),{mark:hz(),top:step/2,bottom:-step/2});
   readouts(['Frame duration',n(N/48)+' ms'],['Bin index',index(hz())],['Bin center',n(index(hz())*step,4)+' Hz'],['Offset',n(err(hz()),4)+' Hz'])
  }
 },
 rf(){
  const loss=slider('Insertion loss',0,40,30,' dB');
  return ()=>{
   const power=d=>100*10**(-d/10);
   plot(['Loss (dB)','Transmitted power (%)'],seq(81,j=>[j/2,power(j/2)]),{mark:loss()});
   readouts(['Amplitude ratio',n(10**(-loss()/20),5)],['Power fraction',n(power(loss()),3)+'%'])
  }
 },
 qpsk(){
  const db=slider('Eᵦ / N₀',0,10,9,' dB'),size=select('Bits per run',['2,000','20,000','200,000','2,000,000'],1);
  return ()=>{
   const N=2000*10**size(),chance=p=>Math.exp(N*Math.log1p(-p)),p=source[db()];
   plot(['Eᵦ / N₀ (dB)','Zero-error probability (%)'],source.map((p,j)=>[j,100*chance(p)]),{mark:db(),top:100,ticks:[0,2,4,6,8,10]});
   readouts(['Expected errors',n(p*N,4)],['Zero errors',pct(chance(p))],['Reference BER',p.toExponential(3)],['95% upper if zero',(-Math.expm1(Math.log(.05)/N)).toExponential(3)])
  }
 },
 filter(){
  const load=select('Load',['2 kΩ','30 kΩ'],1),r=slider('Winding resistance',0,250,100,' Ω',5);
  return ()=>{
   const R=load()?30000:2000,gain=f=>{
    const w=2*Math.PI*f,X=w*.1,D=r()**2+X**2;
    return 1/Math.hypot(1+100*(1/R+r()/D),100*(w*5e-7-X/D))
   };
   const bench=source.filter(t=>t[1]===R);
   const x=[...new Set([...seq(81,i=>Math.round(100*80**(i/80))),...bench.map(t=>t[0])])].sort((a,b)=>a-b);
   plot(['Frequency (Hz)','Model Vpp','Bench Vpp'],x.map(f=>[f,10*gain(f),bench.find(t=>t[0]===f)?.[2]??null]),{log:true,scatter:[1],top:10,ticks:[100,200,500,1000,2000,4000,8000]});
   readouts(...bench.map(([f,,v])=>[f+' Hz residual',n(v-10*gain(f),3)+' Vpp']))
  }
 },
 color(){
  const a=slider('Single-pixel error',.01,1,.5,'',.01);
  return ()=>{
   const strip=seq(10,i=>[i+1,i===4?a():0,.08]);
   plot(['Pixel','A · isolated','B · uniform'],strip,{top:1,ticks:[1,3,5,7,10]});
   readouts(['A · mean absolute',n(a()/10,3)],['B · mean absolute','0.080'],['A · PSNR',dB(-10*Math.log10(a()**2/10))],['B · PSNR',dB(-20*Math.log10(.08))])
  }
 },
 perspective(){
  const scene=select('Scene',['Desk','Student Union','Crop circle','Pizza'],1);
  return ()=>{
   const [a,b]=source[scene()];
   plot(['Noise σ (px)','Affine error (°)','Metric error (°)'],[0,1,2,4].map((v,i)=>[v,a[i],b[i]]),{ticks:[0,1,2,4],top:4});
   readouts(['Affine change · 0 to 4 px',n(a[3]-a[0],3)+'°'],['Metric change · 0 to 4 px',n(b[3]-b[0],3)+'°'])
  }
 },
 msp430(){
  const size=slider('Side length',8,128,128,' px',8),b=select('Bits per pixel',[8,16,24],1);
  return ()=>{
   const payload=x=>x*x*(b()+1);
   plot(['Side length (px)','Wire time (ms)'],seq(17,j=>[j*8,payload(j*8)/1000]),{mark:size()});
   readouts(['Pixel count',size()**2],['Payload',payload(size())+' B'],['Minimum time',n(payload(size())/1000,3)+' ms'],['Ideal ceiling',n(1e6/payload(size()),1)+' fps'])
  }
 },
 forecast(){
  const year=slider('Year',0,30,10);
  return ()=>{
   plot(['Year','P10','P50','P90'],source,{mark:year(),ticks:[0,5,10,15,20,25,30],top:1000});
   const [,a,b,c]=source[year()];readouts(['P10',n(a,3)],['Median',n(b,3)],['P90',n(c,3)],['Span',n(c-a,3)])
  }
 },
 cnn(){
  const names=['Baseline','Batch normalization','512-unit layer','256-unit layer','Half filters','Mean pooling','Dropout 0.5','ResNet-18 · full','ResNet-18 · last layer'],j=select('Configuration',names,7);
  return ()=>{
   const v=source[j()];
   plot(['Task number','Test error (%)'],source.map((v,i)=>[i,v]),{top:60,bars:true,mark:j(),ticks:seq(9,i=>i)});
   readouts(['Task number',j()],['Test error',n(v)+'%'],['Test accuracy',n(100-v)+'%'],['Change vs. baseline',n(v-source[0])+' pp'])
  }
 },
 reber(){
  const i=slider('Query position',1,7,4),mask=select('Attention',['Causal','Unmasked']);
  return ()=>{
   let s=text(270,21,'Key position'),a=[];
   for(let j=0;j<8;j++){
    s+=text(148+35*j,48,j+1)+text(102,74+j*27,j+1);
    a[j]=[j+1];
    for(let k=0;k<8;k++){
     const valid=mask()||k<=j;
     a[j].push(valid?1:0);
     s+=rect(132+35*k,56+j*27,31,23,!valid?'#20313b':j===i()-1?(k===i()?'#ffc069':'#61ecda'):'#416a70')
    }
   }
   s+=text(43,74+(i()-1)*27,'Query',teal);
   svg(s,'Allowed keys by query position');values(['Query',...seq(8,j=>'Key '+(j+1))],a);
   readouts(['Keys visible',mask()?8:i()],['Target position',i()+1],['Target visible',mask()?'Yes':'No'],['Future keys',mask()?8-i():0])
  }
 },
 compression(){
  const keep=slider('Coefficient slots',1,64,8),kind=select('Signal',['Offset edge','Sinusoid','Ramp']);
  const N=64,constant=()=>1/8;
  const fourier=[seq(N,constant)],haar=[seq(N,constant)];
  for(let k=1;k<N/2;k++)for(const fn of [Math.cos,Math.sin])fourier.push(seq(N,j=>Math.sqrt(2/N)*fn(2*Math.PI*k*j/N)));
  fourier.push(seq(N,j=>(-1)**j/8));
  for(let L=N;L>=2;L/=2)for(let k=0;k<N;k+=L)haar.push(seq(N,j=>j<k||j>=k+L?0:(j<k+L/2?1:-1)/Math.sqrt(L)));
  return ()=>{
   const x=seq(N,j=>[j<23?.2:.85,.5+.4*Math.sin(2*Math.PI*5*j/N),j/63][kind()]);
   const fit=basis=>{
    const co=basis.map(v=>[v,v.reduce((s,b,i)=>s+x[i]*b,0)]).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,keep());
    return seq(N,j=>co.reduce((s,[v,c])=>s+v[j]*c,0))
   };
   const a=fit(fourier),b=fit(haar),snr=y=>{
    const sum=z=>z.reduce((s,v)=>s+v*v,0),err=sum(y.map((v,i)=>x[i]-v));
    return err<1e-22?'Exact¹':dB(10*Math.log10(sum(x)/err))
   };
   plot(['Sample','Original','Fourier','Haar'],x.map((v,i)=>[i,v,a[i],b[i]]),{ticks:[0,16,32,48,63],colors:[gray,teal,amber]});
   readouts(['Fourier SNR',snr(a)],['Haar SNR',snr(b)],['Retained slots',keep()+' / 64'],['¹ Exact if squared error','< 10⁻²²'])
  }
 },
 restoration(){
  const reg=select('Regularization',['0.1','0.01','0.001','0.0001','0.00001'],2),mag=slider('Blur level',-80,0,-30,' dB');
  return ()=>{
   const r=10**(-1-reg()),h=10**(mag()/20),gain=v=>v/(v*v+r);
   plot(['Blur magnitude','Inverse gain'],seq(161,j=>{let v=10**(j/40-4);return [v,gain(v)]}),{mark:h,log:true,ticks:[.0001,.001,.01,.1,1]});
   readouts(['Peak gain',n(.5/Math.sqrt(r))+'×'],['Selected gain',n(gain(h))+'×'],['Blur magnitude',n(h,5)],['Signal retained',pct(h*gain(h))])
  }
 },
 'color-transfer'(){
  const dev=slider('Target deviation',1,25,4),floor=slider('Minimum deviation',1,25,2);
  return ()=>{
   const k=40/Math.max(dev(),floor()),rows=seq(5,i=>{const x=(i-2)*dev()/Math.sqrt(2),y=210+k*x;return [i+1,y,Math.min(y,255)]});
   plot(['Sample','Mapped','Clipped'],rows,{bottom:100,top:280,ticks:[1,2,3,4,5],scatter:[1]});
   const m=rows.reduce((s,t)=>s+t[2],0)/5;
   readouts(['Axis gain',n(k)+'×'],['Clipped samples',rows.filter(r=>r[1]>255).length+' / 5'],['Output mean',n(m)],['Output deviation',n(Math.sqrt(rows.reduce((s,t)=>s+(t[2]-m)**2,0)/5))])
  }
 }
};
draw=instruments[id]();
draw();
$('#reset').onclick=()=>{controls.forEach(f=>f());draw()};
$('#save').onclick=()=>{
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));
 const a=document.createElement('a');a.href=url;a.download=id+'-chart.csv';a.click();
 setTimeout(()=>URL.revokeObjectURL(url),3000)
};
$('#print').onclick=()=>window.print();
})();
