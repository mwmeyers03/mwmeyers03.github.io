const AutoMix=(()=>{
 const roles=typeof AlbumModel==='undefined'?[]:AlbumModel.names;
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
   const {vector,tone}=MixSpectrum.extract(data,sr,from,to,envelope);
   return {rms,crest,peak:db(peak*peak),spectrum,features,occupancy,envelope,duration:span/sr,vector:[...features,...vector],tone}
 }
 // Two compact ensembles fitted offline on paired raw and mixed performances.
 function forest(trees,x){
   let sum;
   for(const nodes of trees){
     let j=0;
     while(nodes[j][0]>=0){
       const [col,threshold,right]=nodes[j];
       j=Math.fround(x[col])<=threshold?j+1:right
     }
     const leaf=nodes[j];
     sum??=Array(leaf.length-1).fill(0);
     for(let i=1;i<leaf.length;i++)sum[i-1]+=leaf[i]/trees.length
   }
   return sum
 }
 function predict(f,assigned=-1){
   const votes=forest(AlbumModel.classifier,f.vector);
   const score=Math.max(...votes),best=votes.indexOf(score);
   const guess=score<.35?9:best,role=assigned<0?guess:assigned;
   const features=f.vector.concat(roles.map((_,i)=>Number(i===role)));
   const [level,bass,mid,air,crest]=forest(AlbumModel.regressor,features);
   // A low vote share is a reason to back off tone and level decisions.
   const trust=assigned>=0?1:clamp(score*1.65,.32,1);
   return {role,score,guess,target:-25+trust*(level+25),tilt:[bass,mid,air].map(n=>n*trust),crest}
 }
 // Profile offsets in dB by role. The lowest-frequency instruments get
 // first claim on the bass band. Voice and lead take priority in the mids.
 const genres={
   Balanced:[0,0,0,0,0,0,0,0,0,0,0],
   Electronic:[2,0,1,2,-1,-2,0,1,0,0,-1],
   Rock:[1,2,-1,0,-2,2,-2,0,1,0,-1],
   Acoustic:[-2,-1,-2,-1,1,1,-2,0,2,0,0],
   Vocal:[-2,-2,-3,-1,-2,-2,-3,-2,3,-1,0]
 };
 const priority=[[5,1,1],[1,3,3],[0,0,5],[4,1,0],[1,2,2],[1,3,2],[0,1,1],[1,4,3],[0,5,4],[1,2,2],[0,2,2]];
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
 function recommend(measures,assignments,genre,states,locks,spread=true){
   const valid=measures.map((m,i)=>m&&!states[i].mute&&states[i].db>-60);
   const tracks=measures.map((m,i)=>{
     if(!m)return null;
     const result=predict(m,assignments[i]);
     const target=result.target+genres[genre][result.role];
     return {...result,requested:target-m.rms,locked:locks[i]||!valid[i]}
   });
   // If a quiet source hits the top of its fader, make room by bringing
   // the other strips down. Limit the influence of a weak/noisy source.
   const headroom=clamp(Math.max(0,...tracks.map(t=>t&&!t.locked?t.requested-6:0)),0,8);
   for(const [i,t] of tracks.entries())if(t){
     t.db=Math.round(clamp(t.requested-headroom,-45,Math.min(6,-2-measures[i].peak)));
     t.level=measures[i].rms+t.db
   }
   let balance=0;
   const sides=new Map();
   return tracks.map((t,i)=>{
     if(!t||t.locked)return t;
     const m=measures[i],r=t.role;
     const changes={db:t.db,pan:states[i].pan};
     if(spread&&changes.pan===0){
       const distance=[0,3,8].includes(r)?0:Math.min(70,AlbumModel.pan[r]);
       const sign=sides.has(r)?-sides.get(r):balance>=0?-1:1;
       sides.set(r,sign);
       changes.pan=sign*distance
     }
     balance+=changes.pan*10**(t.level/20);
     for(const [b,key] of bands.entries()){
       const weight=m.spectrum[b];
       let mask=0;
       for(const [j,other] of tracks.entries()){
         if(j===i||!valid[j]||priority[other.role][b]<=priority[r][b])continue;
         const delta=(other.locked?measures[j].rms+states[j].db:other.level)-t.level;
         mask+=overlap(m,measures[j])*Math.sqrt(weight*measures[j].spectrum[b])*clamp(10**(delta/20),.05,2)
       }
       const tone=(genre==='Electronic'&&b===0&&[0,3].includes(r)||genre==='Vocal'&&b===1&&r===8||genre==='Rock'&&b===1&&r===5)?2:0;
       changes[key]=clamp(tone+Math.round(t.tilt[b]*.75-Math.min(3,mask*1.9)),-5,4);
     }
     const intensity=({Rock:10,Electronic:6,Acoustic:-12,Vocal:3})[genre]||0;
     changes.comp=Math.round(clamp(24+1.2*(m.crest-7)+3*t.crest+intensity+(r===8?10:0),8,64));
     changes.echo=Math.round([0,3,0,0,7,10,5,17,10,0,6][r]*({Rock:.6,Electronic:1.55,Acoustic:.35,Vocal:.58}[genre]||1));
     return {...t,changes}
   })
 }
 return {roles,genres,measure,predict,recommend,clamp}
})();
