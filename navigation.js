// Shared route directory. The original HTML headers remain available without JS.
(()=>{
 const home=!!document.getElementById('nav');
 const root=home?'':'../';
 const groups=[
   ['Portfolio',[['Projects','index.html#projects'],['Experience','index.html#experience'],['Education & skills','index.html#education'],['Contact','index.html#contact'],['Résumé','assets/Michael-Meyers-Resume.pdf'],['Apps','index.html#apps'],['Picknight','https://mwmeyers03.github.io/picknight/'],['FrameDeck','https://mwmeyers03.github.io/framedeck/'],['Nullscope','https://mwmeyers03.github.io/nullscope/'],['Daypace','https://mwmeyers03.github.io/daypace/']]],
   ['Hardware',[['Mister Mixer','mixer/index.html'],['Exploded assembly','mixer/index.html#layout=exploded'],['Mixer touchscreen','mixer/index.html#layout=touch'],['Signal path','mixer/index.html#layout=spread&view=trace'],['Mechanical CAD','cad/index.html'],['SolidWorks fins','cad/index.html#fin'],['Mix comparison','mixer/compare.html']]],
   ['Labs & studies',[['Coursework','coursework/index.html'],['RF lab','rf/index.html'],['AcousticLens','acoustic-lens/index.html'],['Signal lab','index.html#lab'],['Technical notes','notes/index.html'],['Reports','index.html#reports']]]
 ];
 const shell=document.createElement('div');
 shell.className='site-directory';
 const ui=shell.attachShadow({mode:'open'});
 const links=items=>items.map(([title,url])=>'<a href="'+(url.startsWith('https://')?'':root)+url+'"'+(url.endsWith('/index.html')&&location.pathname.split('/').at(-2)===url.split('/')[0]?' aria-current="page"':'')+'>'+title+'</a>').join('');
 const primary=[groups[0][1][0],groups[1][1][0],groups[1][1][4],groups[2][1][0],groups[0][1][1]];
 ui.innerHTML=`<style>
 :host{display:block;color:#eef5fa;font:500 14px/1.4 Inter,system-ui,sans-serif}
 *{box-sizing:border-box}a,button{font:inherit;color:#c8d4df;text-decoration:none;background:transparent;cursor:pointer}
 button{display:flex;align-items:center;gap:8px;border:1px solid #32414d;border-radius:7px;padding:9px 12px;white-space:nowrap}
 button[aria-expanded=true],a:hover,a[aria-current],button:hover{color:#65ecdb}
 button:focus-visible,a:focus-visible{outline:2px solid #5ce2d3;outline-offset:3px}
 .bar,.brand,.primary{display:flex;align-items:center}
 .bar{max-width:1410px;margin:auto;justify-content:space-between;padding:12px clamp(16px,5vw,76px);gap:20px}
 .brand{gap:12px;color:#f4f8ff;white-space:nowrap}
 .primary{gap:clamp(15px,2.3vw,44px)}
 .grouped{position:absolute;left:50%;top:100%;transform:translateX(-50%);display:grid;grid-template-columns:repeat(3,1fr);width:min(880px,96vw);padding:20px 26px;background:#101921;box-shadow:0 22px 46px #0008;border:1px solid #31414e;border-radius:0 0 12px 12px;max-height:75dvh;overflow:auto}
 .grouped[hidden]{display:none}
 section{display:flex;flex-direction:column}
 h2{font:500 12px/1.5 monospace;color:#5ce6d3;letter-spacing:.07em;margin:0 0 8px;text-transform:uppercase}
 .grouped a{padding:9px 0}
 @media(max-width:980px){.brand span{display:none}.bar{padding-inline:4vw;gap:12px}}
 @media(max-width:800px){.primary{display:none}.brand span{display:inline}.bar{padding-block:10px}.grouped{grid-template-columns:1fr 1fr;gap:20px}.grouped section:last-child{grid-column:span 2;display:grid;grid-template-columns:1fr 1fr;column-gap:20px}h2{grid-column:span 2}.grouped{padding:18px}.grouped a{font-size:13px}.grouped section:nth-child(2){grid-row:1;grid-column:1}}
 @media(max-width:370px){.brand span{display:none}.grouped{padding:13px;gap:10px}.grouped section:last-child{column-gap:10px}}
 @media print{:host{display:none}}
 </style>`+
 (home?'':'<div class="bar"><a class="brand" href="../index.html"><img src="../assets/mm.svg" width="50" alt="Portfolio"><span>Michael Meyers</span></a><nav class="primary" aria-label="Main">'+links(primary)+'</nav>')+
 '<button type="button" aria-expanded="false" aria-controls="all-sections">All sections <span>☰</span></button>'+(home?'':'</div>')+
 '<nav class="grouped" hidden id="all-sections" aria-label="All sections">'+groups.map(([name,list])=>'<section><h2>'+name+'</h2>'+links(list)+'</section>').join('')+'</nav>';
 const btn=ui.querySelector('button'),panel=ui.querySelector('.grouped');
 const toggle=open=>{btn.setAttribute('aria-expanded',String(open));panel.hidden=!open};
 btn.onclick=()=>toggle(panel.hidden);
 panel.onclick=e=>{
   const a=e.target.closest('a');if(!a)return;
   toggle(false);
   const dest=new URL(a.href);
   if(home&&dest.pathname.endsWith('/index.html')&&a.getAttribute('href').startsWith('index.html#')){
     e.preventDefault();location.hash=dest.hash;
   }else if(dest.hash&&(dest.pathname===location.pathname||dest.pathname===location.pathname+'index.html')&&/\/(mixer|cad)\//.test(dest.pathname)){
     e.preventDefault();location.hash=dest.hash;
   }
 };
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.preventDefault();toggle(false);btn.focus()}});
 document.addEventListener('click',e=>{if(!e.composedPath().includes(shell))toggle(false)});
 shell.addEventListener('focusout',()=>queueMicrotask(()=>{if(!ui.activeElement)toggle(false)}));
 const header=document.querySelector('header');
 if(home){
   header.classList.add('directory-ready');
   document.querySelector('.links').append(shell);
 }else{
   shell.style.cssText='position:sticky;top:0;z-index:50;background:#080d12f7;border-bottom:1px solid #24303b';
   header.before(shell);
   if(header.querySelector('h1'))return;
   const part=location.pathname.split('/').at(-2);
   if(['rf','lab'].includes(part))return;
   header.style.display='none';
   if(part==='notes'&&document.body.dataset.note!=='index'){
     const crumb=document.createElement('a');
     crumb.href='index.html';crumb.textContent='← All technical notes';
     crumb.style.cssText='display:block;margin-top:16px;font-size:14px;color:#65ecdb';
     document.querySelector('main').prepend(crumb)
   }
 }
})();
