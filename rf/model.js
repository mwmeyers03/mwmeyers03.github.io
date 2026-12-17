// SI inside the propagation and network equations. UI frequencies in GHz, lengths in mm.
'use strict';
const RF = (()=>{
  const v = 299792458 / Math.sqrt(1.0006 * 1.0000004);
  const tau = Math.PI*2;
  const N = 2048;
  const modes = [[1,0],[2,0],[0,1],[1,1],[1,1]];
  const names = ['TE₁₀','TE₂₀','TE₀₁','TE₁₁','TM₁₁'];
  function guide(f, index=0, width=10){
    const [m,n] = modes[index], a=width*1e-3, b=a/2;
    const fc=v/2*Math.hypot(m/a,n/b)*1e-9;
    const beta=tau*1e9*Math.sqrt(Math.max(0,f*f-fc*fc))/v;
    const alpha=tau*1e9*Math.sqrt(Math.max(0,fc*fc-f*f))/v;
    const vg=v*Math.sqrt(Math.max(0,1-(fc/f)**2));
    return {f,fc,beta,alpha,vg,phase:beta*.05,delay:vg>0?.05/vg:null,wavelength:beta?1000*tau/beta:null};
  }
  function notch(f,cfg){
    // Series RLC branch in shunt across a 50 ohm through path.
    if(!cfg.enabled)return {re:1,im:0,transmission:1,reflection:0,loss:0};
    const R=cfg.resistance, X=tau*cfg.inductance*(f-cfg.center**2/f);
    const den=(R+25)**2+X*X;
    return {re:1-25*(R+25)/den,im:25*X/den,transmission:(R*R+X*X)/den,reflection:625/den,loss:50*R/den};
  }
  function raised(t){
    const roll=.35, x=Math.abs(t);
    if(x<=(1-roll)/2)return 1;
    if(x>=(1+roll)/2)return 0;
    return .5+.5*Math.cos(Math.PI*(x-(1-roll)/2)/roll);
  }
  // A periodic QPSK packet and one fixed noise realization for paired comparisons.
  let seed=0x38410;
  function random(){
    seed^=seed<<13; seed^=seed>>>17; seed^=seed<<5;
    return ((seed>>>0)+.5)/4294967296;
  }
  const symbols=Array.from({length:N},()=>{
    const x=(random()<.5?-1:1)*Math.SQRT1_2, y=(random()<.5?-1:1)*Math.SQRT1_2;
    const r=Math.sqrt(-2*Math.log(random())), phase=tau*random();
    return [x,y,r*Math.cos(phase),r*Math.sin(phase)];
  });
  function fft(real,imag,inv=false){
    const n=real.length;
    for(let i=1,j=0;i<n;i++){
      let k=n>>1;
      while(j&k){j^=k;k>>=1}
      j|=k;
      if(i<j){
        [real[i],real[j]]=[real[j],real[i]];
        [imag[i],imag[j]]=[imag[j],imag[i]];
      }
    }
    for(let len=2;len<=n;len*=2){
      for(let j=0;j<len/2;j++){
        const phi=(inv?1:-1)*tau*j/len, a=Math.cos(phi), b=Math.sin(phi);
        for(let k=j;k<n;k+=len){
          const h=k+len/2, re=a*real[h]-b*imag[h], im=b*real[h]+a*imag[h];
          real[h]=real[k]-re;imag[h]=imag[k]-im;real[k]+=re;imag[k]+=im;
        }
      }
    }
    if(inv)for(let i=0;i<n;i++){real[i]/=n;imag[i]/=n}
  }
  const sr=symbols.map(s=>s[0]),si=symbols.map(s=>s[1]);fft(sr,si);
  function transfer(t,cfg){
    // Aliasing at the matched-filter output, sampled at one sample per symbol.
    const g=guide(cfg.carrier,0,6);
    let r=0,i=0;
    for(const u of [t,t-1]){
      const weight=raised(u);if(!weight)continue;
      const offset=u*cfg.rate/1000,f=cfg.carrier+offset;
      const h=notch(f,cfg);
      const phase=g.phase-guide(f,0,6).phase+tau*offset*1e9*g.delay;
      const a=Math.cos(phase),b=Math.sin(phase);
      r+=weight*(h.re*a-h.im*b);i+=weight*(h.re*b+h.im*a);
    }
    return [r,i];
  }
  function packet(cfg){
    let hr=0,hi=0;
    const real=[],imag=[];
    for(let k=0;k<N;k++){
      const [r,i]=transfer(k/N,cfg);
      hr+=r/N;hi+=i/N;
      real[k]=r*sr[k]-i*si[k];imag[k]=i*sr[k]+r*si[k];
    }
    fft(real,imag,true);
    const gain=hr*hr+hi*hi, sigma=cfg.quiet?0:.5*10**(-cfg.db/20);
    let errors=0,errorPower=0;
    const iq=symbols.map(([x,y,nr,ni],j)=>{
      const re=real[j]+sigma*nr,im=imag[j]+sigma*ni;
      const a=(re*hr+im*hi)/gain,b=(im*hr-re*hi)/gain;
      const miss=Number(a*x<0)+Number(b*y<0);
      errors+=miss;errorPower+=(x-a)**2+(y-b)**2;
      return [x,y,a,b,miss];
    });
    return {iq,errors,evm:100*Math.sqrt(errorPower/N),gain};
  }
  const initial={enabled:true,center:38,inductance:4,resistance:.8,carrier:38.28,rate:400,db:12,quiet:false};
  return {v,tau,N,modes,names,guide,notch,raised,fft,packet,initial};
})();
if(typeof module!=='undefined')module.exports=RF;
