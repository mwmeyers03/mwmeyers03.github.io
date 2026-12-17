const $ = s=>document.querySelector(s);
const icon = (id,cls='')=>`<svg aria-hidden="true" class="${cls}"><use href="#${id}"/></svg>`;
const menu=$('.menu'), nav=$('nav'), dialog=$('dialog'), detail=$('#detail');
function toggleMenu(open){
  nav.classList.toggle('open',open);
  menu.setAttribute('aria-expanded',open);
  menu.setAttribute('aria-label',open?'Close navigation':'Open navigation');
  menu.innerHTML=icon(open?'close':'bars');
}
menu.onclick=()=>toggleMenu(!nav.classList.contains('open'));
document.addEventListener('click',e=>{if(!e.composedPath().includes(menu)&&nav.classList.contains('open'))toggleMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){toggleMenu(false);menu.focus()}});
function highlightNav(){
  const end=window.scrollY+window.innerHeight>=document.documentElement.scrollHeight-2;
  for(const a of nav.children){
    if(!a.hash)continue;
    const {top,bottom}=$(a.hash).getBoundingClientRect();
    if(end?a.hash==='#contact':top<145&&bottom>=145)a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  }
}
window.addEventListener('scroll',highlightNav,{passive:true});
window.addEventListener('resize',highlightNav);
const asset=path=>/^(https?:|\.\/)/.test(path)?path:'assets/evidence/'+path;
const images=(name,alt='',lazy=false)=>'<img src="'+asset(name)+'" alt="'+alt+'" '+(lazy?'loading="lazy"':'')+'>';
const links=items=>items.map(([label,path])=>'<a class="document" href="'+asset(path)+'" '+(/\.(csv|py)$/.test(path)?'download':'target="_blank" rel="noopener"')+'>'+label+' '+icon(/\.(csv|py)$/.test(path)?'download':'out')+'</a>').join('');
const teal='#53e3d3',orange='#ffb36a';
function plot({series,maxX,maxY,neg=false,scale=1,xLabel,legend,ticks=4,marker}){
 const x=n=>76+630*n/maxX,y=n=>302-215*(neg?1+n/maxY:n/maxY);
 let s='<svg class="graph" role="img" aria-label="'+legend.join(' and ')+' versus '+xLabel+'" viewBox="0 0 760 400" xmlns="http://www.w3.org/2000/svg">';
 const label=(x,y,text,align='middle',color='#b6c7d1')=>'<text x="'+x+'" y="'+y+'" fill="'+color+'" text-anchor="'+align+'">'+text+'</text>';
 const rule=(a,b,c,d,color='#21333d')=>'<path stroke="'+color+'" stroke-width="1.6" d="M'+a+' '+b+'L'+c+' '+d+'"/>';
 for(let i=0;i<=4;i++){
    const v=maxY*(neg?-1:1)*i/4;
    s+=rule(76,y(v),706,y(v))+label(61,y(v)+7,v,'end');
 }
 for(let i=0;i<=ticks;i++){
   const v=i*maxX/ticks;
   s+=rule(x(v),87,x(v),302)+label(x(v),334,v);
 }
 s+=label(390,378,xLabel);
 series.forEach((arr,i)=>{
   let color=i?orange:teal;const xx=i?417:78;
   s+=rule(xx,43,xx+32,43,color)+label(xx+44,49,legend[i],'start',color);
   const pts=arr.map((p,j)=>[x(Array.isArray(p)?p[0]:scale*j),y(Array.isArray(p)?p[1]:p)]);
   s+='<polyline fill="none" points="'+pts.map(p=>p.map(x=>x.toFixed(2)).join(',')).join(' ')+'" stroke-linejoin="round" stroke-width="3.7" stroke="'+color+'"/>';
   if(arr.length<20)for(const [a,b] of pts)s+='<circle cx="'+a+'" cy="'+b+'" r="5.2" fill="'+color+'"/>';
 });
 if(marker!==undefined)s+=rule(x(marker),87,x(marker),302,'#a9b9ca');
 return s+'</svg>';
}
function decay(key){
 const r=measurements.rooms[key];
 return plot({series:[r.reference,r.predicted].map(d=>d.curve.slice(0,301).map(n=>Math.max(n,-60))),maxY:60,maxX:600,ticks:6,scale:2,neg:true,xLabel:'Elapsed time (ms)',legend:['Reference (dB)','Prediction (dB)']});
}
function cameraChart(key='outliers',marker){
 const data=measurements.camera[key];
 const [xLabel,ticks,scale]=({outliers:['Replaced matches (%)',4,100],noise:['Image noise σ (pixels)',4,1],sampling:['Hypotheses',4,1],clustered:['Left-side replacements (%)',5,100]})[key];
 const end=data.at(-1)[0]*scale;
 return plot({series:[1,2].map(i=>data.map(row=>[row[0]*scale,row[i]])),maxY:100,maxX:end,ticks,marker:marker==null?undefined:data[marker][0]*scale,xLabel,legend:['RANSAC (%)','Expected DSAC (%)']})
}
function media([file,title],card=false){
 if(file==='@camera')return cameraChart();
 if(file==='@room')return decay(4);
 return images(file,card?'':title,card)
}
const tags=p=>'<span class="tags">'+p.tags.map(t=>'<span>'+t+'</span>').join('')+'</span>';
const more=$('#more'),cards=$('#cards');
let category='All',expanded=false;
cards.innerHTML=projects.map(p=>`
  <button class="card ${p.id}" data-project="${p.id}" aria-haspopup="dialog">
    <span class="art">${media(p.media[0],true)}</span>
    <span class="card-body">
      <span class="kicker">${p.type}</span>
      <span class="card-title">${p.title} ${icon('out')}</span>
      <span class="summary">${p.summary}</span>
      ${tags(p)}
    </span>
  </button>`).join('');
function filter(){
  projects.forEach((p,i)=>cards.children[i].hidden=category==='All'?i>=6&&!expanded:!p.categories.includes(category));
  more.hidden=category!=='All'||projects.length<=6;
  more.setAttribute('aria-expanded',expanded);
  more.innerHTML=(expanded?'Show fewer projects':'View all '+projects.length+' projects')+icon('arrow',expanded?'up':'down');
  highlightNav();
}
$('.filters').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  for(const item of b.parentElement.children)item.setAttribute('aria-pressed',item===b);
  category=b.textContent; expanded=false;filter();
};
more.onclick=()=>{
  expanded=!expanded;filter();
  if(!expanded)$('#projects').scrollIntoView();
  else{cards.children[6].focus({preventScroll:true});cards.children[6].scrollIntoView({block:'nearest'})}
};
filter();
const stats=rows=>'<div class="numbers">'+rows.map(([value,item])=>'<div><b>'+value+'</b><span>'+item+'</span></div>').join('')+'</div>';
const optionBar=(items,label)=>'<div role="group" aria-label="'+label+'" class="option-bar">'+items.map((item,i)=>'<button aria-pressed="'+(i===0)+'">'+item+'</button>').join('')+'</div>';
function bind(group,fn){
 const set=i=>{
   Array.from(group.children).forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
   fn(i);
 };
 Array.from(group.children).forEach((b,i)=>b.onclick=()=>set(i));set(0);return set;
}
let galleryIndex=0;
function gallery(p){
 const el=$('.gallery');let n=p.media.length;
 el.innerHTML='<div class="photo"></div><div class="caption"><span aria-live="polite"></span>'+(n>1?'<div class="steps"><button aria-label="Previous figure">'+icon('arrow','left')+'</button><button aria-label="Next figure">'+icon('arrow')+'</button></div>':'')+'</div>';
 function draw(){
   const [file,label]=p.media[galleryIndex];
   const frame=$('.photo');
   frame.innerHTML=file.startsWith('@')?media(p.media[galleryIndex]):'<a href="'+asset(file)+'" target="_blank" rel="noopener" title="Open full-size image">'+images(file,label)+'<i>'+icon('out')+'</i></a>';
   $('.caption span').textContent=(n>1?(galleryIndex+1)+' / '+n+'   ·   ':'')+label;
 }
 function move(d){galleryIndex=(galleryIndex+d+n)%n;draw()}
 const buttons=el.querySelectorAll('button');
 if(n>1){buttons[0].onclick=()=>move(-1);buttons[1].onclick=()=>move(1)}
 el.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}};
 let start;
 el.ontouchstart=e=>{start=e.touches[0].clientX};
 el.ontouchend=e=>{let dx=e.changedTouches[0].clientX-start;if(Math.abs(dx)>55)move(dx>0?-1:1)};
 draw();
}
function stopClips(){
 for(const clip of detail.querySelectorAll('audio'))clip.pause();
}
function showProject(p,fromHash=false){
 if(!p)return;
 stopClips();
 if(!fromHash&&location.hash!=='#project-'+p.id)history.pushState({overlay:true},'','#project-'+p.id);
 galleryIndex=0;
 detail.innerHTML=`<div class="case"><div class="kicker">${p.type} · ${p.date}</div>
 <h2 id="detail-title">${p.title}</h2><div class="case-meta">${tags(p)}<div class="primary-file">${links(p.links.slice(0,1))}</div></div>
 <div class="case-grid"><div class="gallery"></div><div class="outline"><p>${p.intro}</p>
 <h4>${p.subtitle}</h4><p>${p.detail}</p></div></div>
 ${p.stats?stats(p.stats):''}
 <a class="paper-link" href="notes/${p.id}.html"><span><b>Read the technical note</b><small>${p.id==='mixer'?'Compare the reported SNR with the RMS calculations.':'Explore the method, test assumptions and trace the sources.'}</small></span>${icon('arrow')}</a>
 <div id="interactive"></div>
 ${p.credit?'<p class="note">'+p.credit+'</p>':''}
 <h4>Project files &amp; links</h4><div class="documents">${links(p.links)}</div>
 <div class="case-end"><button id="copyurl" aria-live="polite">Copy project link</button><button id="nextproject">Next project ${icon('arrow')}</button></div>
 </div>`;
 gallery(p);
 if(interactives[p.id])interactives[p.id]($('#interactive'));
 if(p.id==='qpsk')timingDemo($('#interactive'));
 if(p.id==='mixer'){
   $('.case-meta').insertAdjacentHTML('afterend','<div class="open-layouts"><a href="mixer/index.html">Play mixer →</a><a href="cad/index.html">Enclosure CAD →</a>'+[['analog','Analog front end'],['adc','ADC / DAC'],['dsp','DSP controller'],['power','Power supply']].map(([key,label])=>'<a href="#board-'+key+'" data-board-open="'+key+'">'+label+' '+icon('out')+'</a>').join('')+'</div>');
 }
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
 $('#nextproject').onclick=()=>{
    const pool=category==='All'||!p.categories.includes(category)?projects:projects.filter(v=>v.categories.includes(category));
    const next=pool[(pool.indexOf(p)+1)%pool.length];
    history.replaceState(history.state,'','#project-'+next.id);
    showProject(next,true);$('.dismiss').focus()
 };
 $('#copyurl').onclick=async e=>{
    const b=e.currentTarget;
    // Share only the public URL, even from a local file or a preview with query parameters.
    const url=new URL('#project-'+p.id,$('link[rel="canonical"]').href).href;
    try{
      await navigator.clipboard.writeText(url);
      b.textContent='Link copied';
    }catch{
      if(!b.isConnected)return;
      const input=document.createElement('input');
      input.id='projecturl';input.readOnly=true;input.value=url;
      input.setAttribute('aria-label','Project URL');
      b.replaceWith(input);input.select();
    }
 };
}
const interactives={
 mixer(el){
  el.innerHTML='<h4>Bench results</h4>'+optionBar(['Latency','Signal-to-noise ratio'],'Measurement')+'<div class="bench"></div>';
  bind(el.querySelector('.option-bar'),i=>{
    const values=i?measurements.snr:measurements.delay,avg=values.reduce((a,b)=>a+b)/values.length;
    const lo=i?48:10.45,hi=i?52.5:11;
    const label=i?'dB':'ms';
    el.querySelector('.bench').innerHTML='<div class="trial-plot">'+values.map((x,j)=>'<div><b>'+x.toFixed(i?2:4)+'</b><span style="height:'+((x-lo)/(hi-lo)*82+8)+'px"></span><small>'+(j+1)+'</small></div>').join('')+'</div><p class="note">Trial number · '+label+' · Axis starts at '+lo+' '+label+'. Mean '+avg.toFixed(2)+' '+label+'. '+(i?'Table 9.2 reports a 1 kHz sine at 1.5 Vpp against idle noise.':'Table 9.3 compares two scope channels using a 10 Hz, 1.5 Vpp sine.')+'</p>';
  })
 },
 sensor(el){
  el.innerHTML='<h4>Inspect the copper layers</h4><p class="note">Rendered from my Gerber exports. Both sides share a top-down orientation for comparison. Open the drawing to zoom in.</p><div class="board-select">'+optionBar(['Wearable','Analyzer','Six-well interface'],'Board')+optionBar(['Combined','Front','Back'],'Copper layers')+'</div><div id="gerber"></div>';
  let board=0,layer=0;
  const update=()=>{
    const file=['wireless','ad5933','sixwell'][board]+'-'+['both','front','back'][layer]+'.svg';
    $('#gerber').innerHTML='<a href="'+asset(file)+'" target="_blank" rel="noopener">'+images(file,'PCB drawing · '+file.split('.')[0])+'</a><div><b>'+['Wearable prototype','AD5933 breakout','Six-well interface'][board]+'</b><p>'+['40 × 40 mm · Impedance analyzer, ATtiny85, Bluetooth module and battery connection.','40 × 40 mm · The separate development board brought out the analyzer circuitry for debugging.','174.2 × 163 mm · A separate interface layout for a six-well setup.'][board]+'</p><div class="color-key">Front copper <span>Back copper</span> <i>Exposed pads</i></div></div>'
  };
  const groups=el.querySelectorAll('.option-bar');bind(groups[0],i=>{board=i;update()});bind(groups[1],i=>{layer=i;update()});
 },
 room(el){
   el.innerHTML='<h4>Compare the saved responses</h4>'+optionBar(['Room 4','Room 0','Room 1','Room 5'],'Saved example')+'<div class="compare-data"></div><p class="note">Each clip uses the same four synthesized notes. The other two versions use the reference and predicted impulse responses. Playback is peak-matched. The decay estimate is three times the interval from −5 to −25 dB in the remaining energy.</p>';
   bind(el.querySelector('.option-bar'),i=>{
     let key=[4,0,1,5][i],d=measurements.rooms[key];
     let a=d.reference.rt60,b=d.predicted.rt60,err=Math.round(1000*(b-a));
     const box=el.querySelector('.compare-data');
     stopClips();
     box.innerHTML='<div class="interactive-plot">'+decay(key)+'</div>'+stats([[a.toFixed(3)+' s','Reference'],[b.toFixed(3)+' s','Prediction'],[(err>0?'+':'')+err+' ms','Timing error']])+'<div class="audio-list">'+['dry','reference-'+key,'predicted-'+key].map((file,j)=>'<label>'+['Original','Reference','Prediction'][j]+'<audio preload="none" controls src="'+asset(file+'.wav')+'"></audio></label>').join('')+'</div>';
   })
 },
 camera(el){
   el.innerHTML='<h4>Stress-test the pose selector</h4>'+optionBar(['Outliers','Pixel noise','Sample budget','Clustered errors'],'Experiment')+'<div id="sweep"></div>';
   bind(el.querySelector('.option-bar'),i=>{
     const key=['outliers','noise','sampling','clustered'][i],data=measurements.camera[key];
     $('#sweep').innerHTML='<div class="interactive-plot" id="camera-plot"></div><label for="outliers">'+['Replaced matches','Image noise','Number of hypotheses','Left-side replacements'][i]+'<output id="fraction"></output></label><input type="range" id="outliers" min="0" max="'+(data.length-1)+'" value="'+[4,4,1,2][i]+'"><div id="rates" aria-live="polite"></div><p class="note">Each setting uses 30 synthetic frames. A successful estimate is within 5 cm and 5° of the known pose.</p>'+links([['Download this sweep',key+'.csv']]);
     const slider=$('#outliers');slider.oninput=()=>{
       const [x,a,b]=data[slider.value];
       $('#fraction').value=i===2?x:i===1?x+' px':Math.round(x*100)+'%';slider.setAttribute('aria-valuetext',$('#fraction').value);
       $('#camera-plot').innerHTML=cameraChart(key,+slider.value);
       $('#rates').innerHTML=stats([[a.toFixed(1)+'%','RANSAC success'],[b.toFixed(1)+'%','Expected DSAC success']])
     };slider.oninput()
   })
 },
 qpsk(el){
   el.innerHTML='<h4>Matched filter output</h4><div class="constellation"><canvas width="700" height="460" aria-label="In-phase and quadrature components of received symbols"></canvas><div><label for="snr">Eᵦ / N₀ <output id="level"></output></label><input type="range" id="snr" min="0" max="10" step="1" value="6"><div class="bit-data" aria-live="polite"></div></div></div><p class="note">The first 1,200 symbols at each setting are shown. Orange indicates a wrong quadrant. The counts use all 20,000 bits.</p>';
   const g=el.querySelector('canvas').getContext('2d'),slider=$('#snr');
   slider.oninput=()=>{
     const s=measurements.q[slider.value];
     $('#level').value=s.db+' dB';slider.setAttribute('aria-valuetext',$('#level').value);
     g.fillStyle='#081117';g.fillRect(0,0,700,460);g.fillStyle='#51617b';g.fillRect(0,229,700,2);g.fillRect(349,0,2,460);
     for(const [x,y,bad] of s.sample){
       g.fillStyle=bad?'#ffa64b':'#60efdbb5';g.fillRect(348+x*130,228-y*130,4,4)
     }
     el.querySelector('.bit-data').innerHTML=stats([[s.errors,'Bit errors'],[s.ber.toFixed(5),'Bit error rate'],[s.theory.toPrecision(4),'Theory']]);
   };slider.oninput();
 },
 filter(el){
   el.innerHTML='<h4>Inspect a measurement</h4>'+optionBar(['2 kΩ','30 kΩ'],'Load')+optionBar(['200 Hz','500 Hz','1 kHz','4 kHz'],'Input frequency')+'<div id="reading"></div>';
   let load=0,freq=0;const run=()=>{
     const r=measurements.filter[load*4+freq],file='scope-'+(load?30:2)+'k-'+r.frequency_Hz+'Hz.jpg';
     $('#reading').innerHTML=stats([[r.measured_output_Vpp+' Vpp','Measured'],[(10*r.model_ratio).toFixed(2)+' Vpp','Circuit model'],[Number(r.measured_minus_model_Vpp).toFixed(2)+' Vpp','Difference']])+'<a href="'+asset(file)+'" target="_blank" rel="noopener">'+images(file,'Bench setup at '+r.frequency_Hz+' Hz')+'</a>';
   };
   const groups=el.querySelectorAll('.option-bar');bind(groups[0],i=>{load=i;run()});bind(groups[1],i=>{freq=i;run()});
 }
};
function showLibrary(fromHash=false){
 stopClips();
 if(!fromHash)history.pushState({overlay:true},'','#reports');
 detail.innerHTML=`<div class="case"><span class="kicker">UCF · 2022–2026</span><h2 id="detail-title">Report library</h2>
 <p>Read the original work below or explore the <a class="notes-index" href="notes/index.html">interactive technical notes</a>. The <a class="notes-index" href="notes/engineering-notes.pdf" target="_blank" rel="noopener">35-page companion PDF ↗</a> collects the calculations and follow-up experiments.</p>
 <div class="library-tools"><input type="search" id="query" placeholder="Subject or year" aria-label="Search reports by subject or year"><output id="report-count" for="query"></output></div><div id="docs"></div></div>`;
 const input=$('#query');
 input.oninput=()=>{
   const docs=library.filter(([id,...rest])=>input.value.toLowerCase().trim().split(/\s+/).every(term=>(id+' '+rest.join(' ')).toLowerCase().includes(term)));
   $('#report-count').value=docs.length+' of '+library.length;
   $('#docs').innerHTML=docs.map(([id,title,year,type])=>{
     let [n,size]=measurements.pdfs[id];
     return '<div class="paper-row"><a class="library-row" target="_blank" rel="noopener" href="'+asset(id+'.pdf')+'"><span>'+title+'<small>'+year+' · '+type+'</small></span><small>'+n+(n===1?' page':' pages')+'<span class="file-size">'+size+' MB</span></small>'+icon('out')+'</a><a class="notes-index" href="notes/'+noteIndex[id]+'.html" aria-label="Read technical note for '+title+'">Read note →</a></div>'
   }).join('')||'<p>No documents match that search.</p>'
 };input.oninput();
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
}
measurements.pdfs.msp430=[1,.2];
$('#library').onclick=()=>showLibrary();
cards.onclick=e=>{
 const b=e.target.closest('.card');if(!b)return;
 showProject(projects.find(p=>p.id===b.dataset.project));
};
function closeDetail(){
 if(!dialog.open)return;
 if($('#find-work')){dialog.close();return}
 dialog.close();
 if(history.state?.overlay)history.back();
 else history.replaceState(null,'',location.pathname+location.search+'#projects')
}
$('.dismiss').onclick=closeDetail;
dialog.oncancel=e=>{e.preventDefault();closeDetail()};
dialog.onclick=e=>{
 if(e.target!==dialog)return;
 const {left,top,right,bottom}=dialog.getBoundingClientRect();
 if(e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom)closeDetail()
};
dialog.onclose=()=>{if(dialog.open)return;stopClips();detail.replaceChildren()};
document.addEventListener('play',e=>{
 for(const a of document.querySelectorAll('audio'))if(a!==e.target)a.pause()
},true);
function syncRoute(){
 if(location.hash==='#reports')showLibrary(true);
 else if(location.hash.startsWith('#project-'))showProject(projects.find(p=>p.id===location.hash.slice(9)),true);
 else if(dialog.open)dialog.close()
}
window.addEventListener('popstate',syncRoute);syncRoute();


