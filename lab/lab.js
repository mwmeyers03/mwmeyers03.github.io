// Independent teaching experiment. Keep this separate from the UCF model data.
(()=>{
const lab=document.getElementById('lab');
lab.innerHTML=`<div class="lab-info"><div class="eyebrow"><span></span>Signal lab</div>
<h2>Same start. <br>Different echoes.</h2>
<p>Can you predict a room’s decay from 50 milliseconds of sound? These two synthetic filters have exactly the same opening. Listen to the full response to hear where they diverge.</p>
<a class="text-link" href="https://github.com/mwmeyers03/echo-identifiability" target="_blank" rel="noopener">Full study on GitHub <svg><use href="#out"/></svg></a>
<a class="text-link" href="lab/index.html">Read the 50 ms proof <svg><use href="#out"/></svg></a>
<small>Interactive experiment developed with Codex · Separate from the UCF study</small></div>
<div class="lab-console">
<div class="console-head"><span>Feedback delay</span><div class="lab-toggle" role="group" aria-label="Observation window"><button aria-pressed="false">First 50 ms</button><button aria-pressed="true">Full decay</button></div></div>
<canvas id="echoes" width="1200" height="450" aria-label="Pair of synthetic impulse responses with the same leading samples"></canvas>
<div class="lab-controls">
<label>Delay <output id="dtext"></output><input aria-label="Round-trip delay" type="range" min="55" max="100" step="5" value="60" id="period"></label>
<label>Gain B <output id="gtext"></output><input aria-label="Gain B" type="range" min="30" max="85" step="5" value="80" id="gain"></label></div>
<div class="hear"><button class="button" id="listen-a"></button><button class="button" id="listen-b"></button></div>
<p id="bound" aria-live="polite"></p>
</div>`;
const g=$('#echoes').getContext('2d'),period=$('#period'),gain=$('#gain'),a=$('#listen-a'),b=$('#listen-b');
const B=new Float64Array(800);
let seed=123,early=false,ctx,src,playing=null;
for(let i=0;i<B.length;i++){seed=seed*16807%2147483647;B[i]=(seed/2147483647-.5)*Math.exp(-i/210)*.28}
B[0]=1;B[121]=-.5;B[275]=.24;
const time=v=>-3*Number(period.value)/1000/Math.log10(v);
function captions(){
 [a,b].forEach((btn,i)=>{
 const v=i?gain.value/100:.25;
 btn.innerHTML=icon(btn===playing?'pause':'play')+(btn===playing?'Stop ':'Play ')+(i?'B':'A')+' · '+(early?'50 ms':time(v).toFixed(3)+' s')
 })
}
function stop(){
 if(src){src.onended=null;src.stop();src.disconnect();src=null}
 playing=null;captions()
}
function draw(){
 stop();
 $('#dtext').value=period.value+' ms';$('#gtext').value=(gain.value/100).toFixed(2);
 const duration=early?.05:Math.ceil(time(gain.value/100)*10)/10;
 g.fillStyle='#081219';g.fillRect(0,0,1200,450);
 g.font='28px Mono, monospace';g.lineWidth=1;g.textAlign='center';
 for(let j=0;j<=5;j++){
   const x=84+j*210;
   g.fillStyle='#26333d';g.fillRect(x,24,1,376);
   g.fillStyle='#a3b8c5';g.fillText(Math.round(duration*200*j)+' ms',x,433)
 }
 for(let ch=0;ch<2;ch++){
   const y=112+193*ch,v=ch?gain.value/100:.25;
   g.fillStyle=ch?orange:teal;g.fillText(ch?'B':'A',38,y+7);g.fillRect(84,y,1050,2.4);
   for(let k=0;k<duration*1000/period.value;k++){
     const t0=k*Number(period.value)/1000;
     const level=Math.pow(v,k);
     for(let j=0;j<B.length;j++){
       const x=84+(t0+j/16000)*1050/duration;
       if(x>1134)break;
       const h=B[j]*level*84;
       g.fillRect(x,y,3,-h);
     }
   }
 }
 const err=(time(gain.value/100)-time(.25))/2;
 $('#bound').textContent=early?'All 800 samples match at 16 kHz. The first repeat arrives at '+period.value+' ms.':'With only the first 50 ms, the smallest possible worst-case error for this pair is '+err.toFixed(3)+' s.';
}
function hear(btn,v){
 if(playing===btn){stop();return}
 stop();
 for(const el of document.querySelectorAll('audio'))el.pause();
 try{
 ctx??=new AudioContext();ctx.resume();
 const d=Number(period.value)*16;
 const count=early?1:Math.ceil(-4/Math.log10(v));
 const buffer=ctx.createBuffer(1,d*(count-1)+800,16000);
 const x=buffer.getChannelData(0);
 for(let k=0;k<count;k++)for(let j=0;j<800;j++)x[k*d+j]=.55*B[j]*v**k;
 src=ctx.createBufferSource();src.buffer=buffer;src.connect(ctx.destination);src.onended=()=>{src=null;playing=null;captions()};src.start();playing=btn;captions()
 }catch{$('#bound').textContent='Audio unavailable in this browser. The traces show the same comparison.'}
}
a.onclick=()=>hear(a,.25);b.onclick=()=>hear(b,gain.value/100);
period.oninput=gain.oninput=draw;
bind($('.lab-toggle'),i=>{early=i===0;draw()})(1);
document.addEventListener('play',stop,true);document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
new MutationObserver(()=>{if(dialog.open)stop()}).observe(dialog,{attributes:true,attributeFilter:['open']});
})();

