// Identical feature extraction in the browser and the training pipeline.
// Frequency edges in Hz keep 44.1 and 48 kHz sessions comparable.
const MixSpectrum=(()=>{
 const N=2048,edges=[55,80,115,165,235,335,480,680,960,1360,1920,2720,3840,5440,7680,10880,15000,19000];
 const real=new Float64Array(N),imag=new Float64Array(N),rev=new Uint16Array(N);
 const win=new Float64Array(N),sin=new Float64Array(N),cos=new Float64Array(N);
 for(let i=0;i<N;i++){
   rev[i]=(rev[i>>1]>>1)|((i&1)<<10);
   const phi=2*Math.PI*i/N;
   cos[i]=Math.cos(phi);sin[i]=-Math.sin(phi);win[i]=.5-.5*cos[i];
 }
 function fft(){
   imag.fill(0);
   for(let w=1;w<N;w*=2){
     const step=N/(2*w);
     for(let m=0;m<N;m+=2*w)for(let i=m,k=0;i<m+w;i++,k+=step){
       const j=i+w,a=real[j]*cos[k]-imag[j]*sin[k],b=imag[j]*cos[k]+real[j]*sin[k];
       real[j]=real[i]-a;imag[j]=imag[i]-b;real[i]+=a;imag[i]+=b
     }
   }
 }
 const log=x=>10*Math.log10(Math.max(1e-7,x));
 function extract(data,sr,from,to,env){
   const active=[];let peak=0,delta=0,sum=0;
   env.forEach((v,i)=>{
     if(v>0)active.push(i);
     peak=Math.max(peak,v);sum+=v;delta+=Math.abs(v-(env[i-1]||0))
   });
   const bins=new Uint8Array(N/2);
   for(let i=1,b=0;i<N/2;i++){
     if(i*sr/N>19000)break;
     while(b<edges.length-1&&i*sr/N>edges[b])b++;
     bins[i]=b+1
   }
   const n=Math.min(active.length,60),energy=new Float64Array(edges.length+1);
   const mu=energy.slice(),sd=energy.slice(),frame=energy.slice();
   const length=Math.round(.05*sr);
   for(let j=0;j<n;j++){
     const ix=active[Math.floor((j+.5)*active.length/n)];
     const start=from+Math.round(Math.max(0,to-from-length)*ix/Math.max(1,env.length-1))+Math.max(0,Math.floor((Math.min(length,to-from)-N)/2));
     for(let i=0;i<N;i++){
       const t=start+i;
       real[rev[i]]=t>=to?0:win[i]*(data[1]?(data[0][t]+data[1][t])*.5:data[0][t])
     }
     fft();frame.fill(0);
     let total=1e-16;
     for(let i=1;i<N/2&&bins[i];i++){
       const p=real[i]**2+imag[i]**2;
       frame[bins[i]]+=p;total+=p
     }
     for(let b=1;b<frame.length;b++){
       const v=log(frame[b]/total);
       energy[b]+=frame[b];mu[b]+=v/n;sd[b]+=v*v/n
     }
   }
   const total=energy.reduce((s,x)=>s+x,1e-16);
   const shape=Array.from(energy.slice(1),v=>log(v/total));
   const spread=Array.from(sd.slice(1),(v,i)=>Math.sqrt(Math.max(0,v-mu[i+1]**2)));
   const tone=[0,0,0];
   for(let i=1;i<energy.length;i++)tone[i<=4?0:i<=13?1:2]+=energy[i]/total;
   return {vector:[...shape,...spread,delta/(sum||1),sum/((peak||1)*env.length)],tone:tone.map(log)}
 }
 return {extract}
})();
