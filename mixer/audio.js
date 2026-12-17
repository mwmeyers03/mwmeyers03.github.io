// Original four-bar loop. Synthesize the voices once, then schedule all eight
// buffers on one Web Audio clock. This also works when opened over file://.
const MixerAudio=(()=>{
 const voices=['Kick','Snare','Hi-hat','Bass','Keys','Guitar','Pad','Lead'];
 const defaults=[-3,-6,-11,-4,-7,-8,-11,-8];
 const pan=[0,6,-28,0,-25,37,16,-7];
 const blank=i=>({db:defaults[i],pan:pan[i],mute:false,solo:false,low:0,mid:0,high:0,comp:0,echo:i===7?24:i===5?13:0});
 const gain=db=>db<=-60?0:10**(db/20);
 const beat=.6, period=beat*16;
 function stems(ctx){
   const sr=24000,n=Math.round(period*sr),pi2=2*Math.PI;
   let seed=43;
   const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1);
   const buffers=voices.map(()=>ctx.createBuffer(1,n,sr));
   const tracks=buffers.map(b=>b.getChannelData(0));
   function play(k,start,length,note,velocity){
     const a=tracks[k],offset=Math.round(start*beat*sr),len=Math.round(length*beat*sr);
     const f=440*2**((note-69)/12),phi=pi2*f/sr;
     let prev=0;
     for(let j=0;j<len;j++){
       const t=j/sr,x=j*phi,r=rnd(),s=Math.sin;
       let v;
       switch(k){
         case 0:v=s(pi2*(49*t+2.5*(1-Math.exp(-41*t))))*Math.exp(-8*t)+r*.22*Math.exp(-420*t);break;
         case 1:v=.7*(r-.38*prev)*Math.exp(-16*t)+(.57*s(1190*t)+.25*s(1991*t))*Math.exp(-22*t);break;
         case 2:v=(r-prev)*(.65+.28*s(40500*t))*Math.exp(-6/(length*beat)*t);break;
         case 3:v=(s(x)+.32*s(x*2)+.13*s(x*3)*Math.exp(-9*t))*Math.exp(-2*t);break;
         case 4:v=(s(x+1.7*s(x*2)*Math.exp(-7*t))+.4*s(x*1.003)) * Math.exp(-2.6*t);break;
         case 5:v=(s(x)+.58*s(2*x)+.22*s(3*x)+.21*r*Math.exp(-95*t))*Math.exp(-7.2*t);break;
         case 6:v=(s(x)+s(x*1.005)+.3*s(x*1.998))*(1-Math.exp(-4*t))*(.8+.2*s(10.47*t));break;
         case 7:v=(s(x+.19*s(31*t))+.19*s(2*x)+.06*s(3*x))*Math.exp(-2.6*t);break;
       }
       const env=Math.min(1,j/(k<3?9:165),(len-j)/(k===6?12600:k<3?250:1220));
       a[(offset+j)%n]+=velocity*v*env;prev=r;
     }
   }
   // Dm9, G13, Cmaj9, Am9
   const chords=[[53,57,60,64],[53,59,64,69],[52,55,59,62],[55,59,60,64]];
   chords.forEach((ch,b)=>{
     const o=b*4,root=[38,31,36,33][b];
     for(const d of [0,1.75,2.5,...(b===3?[3.5]:[])] )play(0,o+d,.8,0,d===0?1:.78);
     for(const d of [1,3])play(1,o+d+.024,.61,0,1);
     play(1,o+3.78,.18,0,.18);
     for(let i=0;i<8;i++)play(2,o+i/2+(i%2?.045:0),i===7?.46:.19,0,i%2?.75:.51);
     for(const [d,m,l] of [[0,0,.81],[1.54,12,.24],[1.85,7,.5],[2.55,0,.76],[3.52,12,.31]])play(3,o+d,l,root+m,1);
     ch.forEach((m,i)=>{
       play(4,o+.006*i,1.65,m,1);play(4,o+2.54+.009*i,1.22,m,.63);
       play(6,o,4.3,m+12,.65);
     });
     [0,2,1,3].forEach((i,j)=>play(5,o+[.54,1.28,2.05,3.54][j],.61,ch[i]+12,.8));
   });
   for(const [d,m,l] of [[.03,76,1],[1.52,72,.4],[2,69,.46],[2.54,72,.8],[4.04,71,1.3],[5.54,69,.4],[6,67,1.24],[8,64,.88],[9,67,.38],[9.54,71,.36],[10,74,.44],[10.54,76,1.15],[12,72,1],[13.54,71,.44],[14,69,1.5]])play(7,d,l,m,1);
   tracks.forEach((a,i)=>{
     let peak=0;for(const x of a)peak=Math.max(peak,Math.abs(x));
     for(let j=0;j<n;j++)a[j]*=.54/peak;
   });
   return buffers;
 }
 function graph(ctx,buffers,states,master,when){
   const meter=parent=>{
     const node=ctx.createAnalyser();node.fftSize=2048;parent.connect(node);
     const data=new Float32Array(node.fftSize);
     return {node,data,read(){
       node.getFloatTimeDomainData(data);let peak=0;
       for(const x of data)peak=Math.max(peak,Math.abs(x));
       return peak
     }};
   };
   const mix=ctx.createGain(),limiter=ctx.createDynamicsCompressor(),out=ctx.createGain();
   limiter.threshold.value=-5;limiter.knee.value=3;limiter.ratio.value=20;limiter.attack.value=.002;limiter.release.value=.16;
   mix.connect(limiter).connect(out).connect(ctx.destination);
   const split=ctx.createChannelSplitter(2);out.connect(split);
   const sides=[0,1].map(i=>{const g=ctx.createGain();split.connect(g,i);return meter(g)});
   const channels=states.map((s,i)=>{
     const input=ctx.createGain();
     input.channelCount=1;input.channelCountMode='explicit'; // mono console strip
     function eq(prev,type,freq){
       const node=ctx.createBiquadFilter();node.type=type;node.frequency.value=freq;node.Q.value=.85;prev.connect(node);return node
     }
     const low=eq(input,'lowshelf',160),mid=eq(low,'peaking',1100),high=eq(mid,'highshelf',5000);
     const comp=ctx.createDynamicsCompressor();
     comp.attack.value=.008;comp.release.value=.15;comp.ratio.value=4;comp.knee.value=6;
     const fader=ctx.createGain(),stereo=ctx.createStereoPanner();
     high.connect(comp).connect(fader).connect(stereo).connect(mix);
     const send=ctx.createGain(),delay=ctx.createDelay(1),feedback=ctx.createGain();
     delay.delayTime.value=.45;feedback.gain.value=.29;
     high.connect(send).connect(delay).connect(comp);delay.connect(feedback).connect(delay);
     const ch={input,low,mid,high,comp,fader,stereo,send,feedback,source:null,pre:meter(input),post:meter(fader)};
     return ch;
   });
   function update(m,initial=false){
     const solo=states.some(s=>s.solo);
     const set=(param,x)=>initial?param.value=x:param.setTargetAtTime(x,ctx.currentTime,.012);
     channels.forEach((ch,i)=>{
       const s=states[i];
       for(const k of ['low','mid','high'])set(ch[k].gain,s[k]);
       set(ch.comp.threshold,-.36*s.comp);
       set(ch.send.gain,s.echo/100);
       set(ch.fader.gain,s.mute||solo&&!s.solo?0:gain(s.db));
       set(ch.stereo.pan,s.pan/100);
     });
     set(out.gain,gain(m));
   }
   function assign(i,buffer,at){
     const ch=channels[i],s=ctx.createBufferSource(),gate=ctx.createGain();
     s.buffer=buffer;s.loop=true;
     s.connect(gate).connect(ch.input);
     if(ch.source){
       const now=ctx.currentTime;
       ch.gate.gain.setTargetAtTime(0,now,.006);ch.source.stop(now+.05);
       gate.gain.value=0;gate.gain.setTargetAtTime(1,at,.006);
     }
     s.start(at,Math.max(0,at-when)%buffer.duration);
     ch.source=s;ch.gate=gate;
   }
   update(master,true);buffers.forEach((b,i)=>assign(i,b,when));
   return {channels,sides,assign,update,limiter,when};
 }
 return {voices,blank,stems,graph,period}
})();
