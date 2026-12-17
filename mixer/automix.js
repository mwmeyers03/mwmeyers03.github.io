// In-browser supervised nearest-neighbour model. The training set comes from
// the eight labeled reference stems and the levels in their hand-built mix.
// EQ, compression, echo and the live gain rider are separate DSP policies.
const AutoMix=(()=>{
 const roles=[...MixerAudio.voices,'Vocal','Other'];
 const bands=['low','mid','high'];
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 const db=p=>10*Math.log10(Math.max(1e-12,p));
 const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
 // Measure up to 192 evenly spaced 50 ms windows, folding to mono just
 // like the channel strips. Gating keeps gaps from pulling gain upward.
 function measure(buffer,from=0,to=buffer.length){
   const sr=buffer.sampleRate,size=Math.round(.05*sr),span=to-from;
   const n=Math.min(192,Math.max(1,Math.ceil(span/size)));
   const data=Array.from({length:Math.min(2,buffer.numberOfChannels||1)},(_,i)=>buffer.getChannelData(i));
   const a=1-Math.exp(-2*Math.PI*180/sr),b=1-Math.exp(-2*Math.PI*3500/sr);
   const frames=[];
   let peak=0;
   for(let j=0;j<n;j++){
     const start=from+Math.round(Math.max(0,span-size)*j/Math.max(1,n-1)),end=Math.min(to,start+size);
     let lo=0,wide=0,prev=0,s=0,l=0,m=0,h=0,cross=0;
     for(let t=start;t<end;t++){
       const x=data[1]?(data[0][t]+data[1][t])*.5:data[0][t];
       lo+=a*(x-lo);wide+=b*(x-wide);
       s+=x*x;l+=lo*lo;m+=(wide-lo)**2;h+=(x-wide)**2;
       if(x*prev<0)cross++;prev=x;peak=Math.max(peak,Math.abs(x));
     }
     frames.push({p:s/Math.max(1,end-start),l,m,h,cross:cross*sr/Math.max(1,end-start)});
   }
   const gate=Math.max(1e-7,...frames.map(f=>f.p*.0025));
   const live=frames.filter(f=>f.p>=gate);
   if(!live.length)return null;
   const rms=db(mean(live.map(f=>f.p))),crest=db(peak*peak)-rms;
   const energy=['l','m','h'].map(k=>mean(live.map(f=>f[k]))),sum=energy.reduce((a,b)=>a+b);
   const spectrum=energy.map(e=>e/sum),occupancy=live.length/n;
   const features=[...spectrum.map(v=>Math.max(-40,db(v))/9),crest/8,occupancy,Math.log2(1+mean(live.map(f=>f.cross))/100)];
   const envelope=frames.map(f=>f.p<gate?0:Math.sqrt(f.p));
   return {rms,crest,peak:db(peak*peak),spectrum,features,occupancy,envelope,duration:span/sr}
 }
 function fit(training){
   const examples=[],targets=[];
   training.forEach((buffer,role)=>{
     const full=measure(buffer);
     // Pull extreme reference levels toward a common active-window level.
     const target=.62*(full.rms+MixerAudio.blank(role).db)+.38*(-22);
     targets.push(target);
     // The full loop and non-overlapping single- and two-beat-pair excerpts.
     for(const count of [1,4,8])for(let j=0;j<count;j++){
       const f=measure(buffer,Math.floor(j*buffer.length/count),Math.floor((j+1)*buffer.length/count));
       if(f)examples.push({role,target,x:f.features})
     }
   });
   targets.push(-19,-23);
   return function predict(f){
     const nearest=examples.map(({x,role,target})=>{
       const d=x.reduce((s,v,j)=>s+(v-f.features[j])**2,0);
       return {d,role,target,w:1/(.025+d)}
     }).sort((a,b)=>a.d-b.d).slice(0,7);
     const votes=roles.map(()=>0);
     let total=0,value=0;
     for(const n of nearest){votes[n.role]+=n.w;total+=n.w;value+=n.target*n.w}
     const score=Math.max(...votes)/total;
     const role=score<.55||nearest[0].d>2.8?9:votes.indexOf(Math.max(...votes));
     return {role,score,target:role===9?targets[9]:value/total,targets}
   }
 }
 // Profile offsets in dB by role. The lowest-frequency instruments get
 // first claim on the bass band. Voice and lead take priority in the mids.
 const genres={
   Balanced:[0,0,0,0,0,0,0,0,0,0],
   Electronic:[2,0,1,2,-1,-2,0,1,0,0],
   Rock:[1,2,-1,0,-2,2,-2,0,1,0],
   Acoustic:[-2,-1,-2,-1,1,1,-2,0,2,0],
   Vocal:[-2,-2,-3,-1,-2,-2,-3,-2,3,-1]
 };
 const priority=[[5,1,1],[1,3,3],[0,0,5],[4,1,0],[1,2,2],[1,3,2],[0,1,1],[1,4,3],[0,5,4],[1,2,2]];
 function overlap(a,b){
   // Match elapsed time across sources. Short recordings loop on their
   // own clocks. Cosine similarity discounts non-overlapping attacks.
   const span=Math.max(a.duration,b.duration);
   const at=(f,t)=>f.envelope[Math.floor(((t/f.duration)%1)*f.envelope.length)]||0;
   let cross=0,aa=0,bb=0;
   for(let n=0;n<192;n++){
     const t=span*(n+.5)/192,x=at(a,t),y=at(b,t);
     cross+=x*y;aa+=x*x;bb+=y*y
   }
   return cross/Math.sqrt(aa*bb+1e-20)
 }
 function recommend(measures,predict,assignments,genre,states,locks){
   const valid=measures.map((m,i)=>m&&!states[i].mute&&states[i].db>-60);
   const tracks=measures.map((m,i)=>{
     if(!m)return null;
     const guess=predict(m),assigned=assignments[i]>=0,role=assigned?assignments[i]:guess.role;
     const target=(assigned?guess.targets[role]:guess.target)+genres[genre][role];
     return {role,guess:guess.role,requested:target-m.rms,locked:locks[i]||!valid[i]}
   });
   // If a quiet source hits the top of its fader, make room by bringing
   // the other strips down. Limit the influence of a weak/noisy source.
   const headroom=clamp(Math.max(0,...tracks.map(t=>t&&!t.locked?t.requested-6:0)),0,8);
   for(const [i,t] of tracks.entries())if(t){
     t.db=Math.round(clamp(t.requested-headroom,-45,Math.min(6,-2-measures[i].peak)));
     t.level=measures[i].rms+t.db
   }
   return tracks.map((t,i)=>{
     if(!t||t.locked)return t;
     const m=measures[i],r=t.role;
     const changes={db:t.db};
     for(const [b,key] of bands.entries()){
       const weight=m.spectrum[b];
       let mask=0;
       for(const [j,other] of tracks.entries()){
         if(j===i||!valid[j]||priority[other.role][b]<=priority[r][b])continue;
         const delta=(other.locked?measures[j].rms+states[j].db:other.level)-t.level;
         mask+=overlap(m,measures[j])*Math.sqrt(weight*measures[j].spectrum[b])*clamp(10**(delta/20),.05,2)
       }
       const tone=(genre==='Electronic'&&b===0&&[0,3].includes(r)||genre==='Vocal'&&b===1&&r===8||genre==='Rock'&&b===1&&r===5)?2:0;
       changes[key]=tone-Math.round(Math.min(4,mask*2.6));
     }
     const intensity=({Rock:10,Electronic:6,Acoustic:-12,Vocal:3})[genre]||0;
     changes.comp=Math.round(clamp(28+2.1*(m.crest-7)+intensity+(r===8?12:0),8,64));
     changes.echo=Math.round([0,3,0,0,7,10,5,17,10,0][r]*({Rock:.6,Electronic:1.55,Acoustic:.35,Vocal:.58}[genre]||1));
     return {...t,changes}
   })
 }
 return {roles,genres,measure,fit,recommend,clamp}
})();
