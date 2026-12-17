const noteTitles=[
  [
    "mixer",
    "What ten scope readings tell us about the mixer",
    "Mister Mixer Hardware"
  ],
  [
    "room",
    "When a realistic decay still sounds wrong",
    "Neural Room Acoustics Signal processing"
  ],
  [
    "sensor",
    "What the ninth clock reveals",
    "Bioimpedance Readout Hardware"
  ],
  [
    "camera",
    "Can the selector find a pose that was never sampled?",
    "3D Camera Localization Computer vision"
  ],
  [
    "lens",
    "Why the analyzer puts A4 at 445.3125 Hz",
    "AcousticLens Signal processing"
  ],
  [
    "rf",
    "A useful resonance in the wrong filter",
    "38 GHz Notch Filter Hardware"
  ],
  [
    "qpsk",
    "Zero bit errors can be a small sample",
    "QPSK Transceiver Signal processing"
  ],
  [
    "filter",
    "The passband passed. Why was the model off by 1.48 V?",
    "RLC Filter Bench Test Hardware"
  ],
  [
    "color",
    "Why two image scores pick different winners",
    "Image Colorization Computer vision"
  ],
  [
    "perspective",
    "Why a round floor medallion got flatter first",
    "Perspective Correction Computer vision"
  ],
  [
    "msp430",
    "What has to finish before a display update?",
    "MSP430 Peripherals Hardware"
  ],
  [
    "forecast",
    "A percentile curve is not a single history",
    "Net Worth Tracker Software"
  ],
  [
    "cnn",
    "When tuning the whole network beat tuning the head",
    "CIFAR-10 &amp; YOLO Machine learning"
  ],
  [
    "reber",
    "The training run with the suspiciously low loss",
    "Sequence Models &amp; VAEs Machine learning"
  ],
  [
    "compression",
    "What does a 25 to 1 ratio actually buy?",
    "Fourier &amp; Haar Compression Signal processing"
  ],
  [
    "restoration",
    "The cost of bringing back a weak frequency",
    "Wiener Restoration Signal processing"
  ],
  [
    "color-transfer",
    "Matching a palette without matching the scene",
    "Color Transfer Computer vision"
  ]
];
const timingRows=[
[25,0,0,15943,0.07983014205922186,0.8567915154752357],
[25,0,1,18267,0.09181147299733029,0.6423537592161488],
[25,0,2,25597,0.12887511400319496,0.3338475968097113],
[25,0,3,38168,0.1919293325199345,-0.02125627517841122],
[25,0,4,54677,0.27321867161069824,-0.36009442354165966],
[25,4,0,2769,0.013542773772294025,0.8567915154752357],
[25,4,1,4391,0.021943175353907118,0.6423537592161488],
[25,4,2,11401,0.056808677076310994,0.3338475968097113],
[25,4,3,27224,0.13567608365313355,-0.02125627517841122],
[25,4,4,50724,0.25278716177734023,-0.36009442354165966],
[25,8,0,67,0.0002947076199378598,0.8567915154752357],
[25,8,1,303,0.0016246925357713204,0.6423537592161488],
[25,8,2,3675,0.018244814194827014,0.3338475968097113],
[25,8,3,19575,0.09710694425720084,-0.02125627517841122],
[25,8,4,50026,0.2496599462625554,-0.36009442354165966],
[25,10,0,0,0.000010289522547200947,0.8567915154752357],
[25,10,1,39,0.00021290710614279288,0.6423537592161488],
[25,10,2,1639,0.008660135210273071,0.3338475968097113],
[25,10,3,16379,0.0826903707257425,-0.02125627517841122],
[25,10,4,49858,0.24959988771006664,-0.36009442354165966],
[51,0,0,15671,0.07866261552201459,0.9856742331463905],
[51,0,1,18137,0.09046294016336902,0.6360044211793678],
[51,0,2,25587,0.12770961120726285,0.24509761538959407],
[51,0,3,38441,0.19157019505719167,-0.1446052029033148],
[51,0,4,54912,0.27429235901984944,-0.49987359538586473],
[51,4,0,2586,0.012509628483355965,0.9856742331463905],
[51,4,1,4100,0.020647408738551663,0.6360044211793678],
[51,4,2,11159,0.055371929768073605,0.24509761538959407],
[51,4,3,26965,0.13482126945472564,-0.1446052029033148],
[51,4,4,50620,0.2532871850310155,-0.49987359538586473],
[51,8,0,43,0.00019160194952379164,0.9856742331463905],
[51,8,1,261,0.0013188532524616243,0.6360044211793678],
[51,8,2,3497,0.01756459725572885,0.24509761538959407],
[51,8,3,19445,0.0967383999082293,-0.1446052029033148],
[51,8,4,49867,0.24975122182817475,-0.49987359538586473],
[51,10,0,0,0.000003905603739032399,0.9856742331463905],
[51,10,1,33,0.00015010204628101905,0.6360044211793678],
[51,10,2,1648,0.008392135525883526,0.24509761538959407],
[51,10,3,16392,0.08282281185791808,-0.1446052029033148],
[51,10,4,49800,0.24966534123629222,-0.49987359538586473],
[101,0,0,15685,0.07864989909549171,0.9908773881500196],
[101,0,1,17977,0.09037295828044825,0.6381930295143252],
[101,0,2,25246,0.1274692004424489,0.25070429796048754],
[101,0,3,38023,0.19129788307310377,-0.13891214824579645],
[101,0,4,54421,0.2742113673242156,-0.49435906300188515],
[101,4,0,2544,0.012502552052111832,0.9908773881500196],
[101,4,1,4130,0.020553652891362822,0.6381930295143252],
[101,4,2,10979,0.05499317378111466,0.25070429796048754],
[101,4,3,26811,0.13429346555067037,-0.13891214824579645],
[101,4,4,50665,0.2532151873011947,-0.49435906300188515],
[101,8,0,44,0.00019111502035861071,0.9908773881500196],
[101,8,1,273,0.0012943951055009644,0.6381930295143252],
[101,8,2,3403,0.017191225211240384,0.25070429796048754],
[101,8,3,19318,0.09583843214528831,-0.13891214824579645],
[101,8,4,50040,0.24974540813073978,-0.49435906300188515],
[101,10,0,0,0.000003883073426967152,0.9908773881500196],
[101,10,1,33,0.00014465283476639804,0.6381930295143252],
[101,10,2,1606,0.008080579203594175,0.25070429796048754],
[101,10,3,16396,0.08170109906767078,-0.13891214824579645],
[101,10,4,50076,0.2496722433355533,-0.49435906300188515]
];
// A single index for project details, engineering notes, boards and original papers.
function showFinder(){
 stopClips();
 detail.innerHTML=`<div class="case"><span class="kicker">Michael Meyers</span><h2 id="detail-title">Find work</h2>
 <div class="library-tools"><input type="search" aria-label="Search portfolio" id="find-work" placeholder="Try KiCad, reverb or MATLAB"><output id="match-count" for="find-work"></output></div>
 <div class="matches"></div></div>`;
 const data=[
   ...Array.from(document.querySelectorAll('[data-app] .app-open'),a=>['App',a.querySelector('h3').textContent.trim(),a.href,a.textContent+' app tool']),
   ...Array.from(document.querySelectorAll('#more-apps a'),a=>['App',a.textContent,a.href,'app tool']),
   ['Live studio','AcousticLens · play the test tones','acoustic-lens/index.html','audio DSP FFT FIR filters'],
   ['Signal lab','Compare two echoes','#lab','proof reverb'],
   ...['DSP controller','Analog front end','ADC / DAC','Power supply','Combined audio · archive','DSP variant · archive'].map((title,i)=>{
      const id=['dsp','analog','adc','power','main','usb'][i];
      return ['Mixer PCB',title,'#board-'+id,'KiCad hardware '+Object.entries(mixerBoards[id].parts).map(([ref,x])=>ref+' '+x.v).join(' ')]
   }),
   ...projects.map(p=>['Project',p.title,'#project-'+p.id,[p.type,p.date,p.intro,p.summary,p.tags,p.categories,p.detail].join(' ')]),
   ['Mixer','Exploded mixer assembly','mixer/index.html#layout=exploded','Pi 5 Raspberry power switch supply RT-65B acrylic enclosure'],
   ['Mixer','Touchscreen controls','mixer/index.html#layout=touch','mix fader hardware desk'],
   ['Mixer','Play eight channels through four boards','mixer/index.html','Mister Mixer KiCad XLR ribbon PCM1865 phantom power audio DSP WAV EQ fader'],
   ['CAD','Mixer panel revisions','cad/index.html','Mechanical CAD Fusion 360 Autodesk acrylic case enclosure PCB mounting holes'],
   ['CAD','Fin profiles · SolidWorks','cad/index.html#fin','Mechanical DXF dimensions OpenRocket tab'],
   ['RF lab','QPSK through a tunable 38 GHz notch','rf/index.html#link','EEE 5555 filter BER constellation'],
   ['RF lab','Waveguide phase vs HFSS','rf/index.html#waveguide','Ansys cutoff TE10 dispersion'],
   ...[
     ['vision','Denoise a PCB and detect its edges','Canny MATLAB image processing switched median filter'],
     ['radio','Spectra, AM and FM','EEE 3552C Fourier VCO low pass active filter'],
     ['analog','Transistor bias and clipping','EEE 3307C 2N2222 amplifier diode'],
     ['mips','MIPS instruction counts','EEL 3801 strings cube roots energy arithmetic Newton'],
     ['embedded','MSP430 timer and serial interface','UART LCD LED interrupt embedded'],
     ['logic','FPGA carry chain','EEE 3342C latch flip flop Basys 3 adder'],
     ['learning','Classification and reconstruction','CAP 5415 EEL 6812 digit autoencoder k-NN neural network RGB CNN binary machine learning'],
     ['saw','Elastic stiffness','EEE 5555 surface acoustic waves SAW isotropic'],
     ['field','Magnetic field vs distance','magnetometry magnetometer']
   ].map(([key,title,tags])=>['Coursework',title,'coursework/index.html#'+key,tags]),
   ...noteTitles.map(([key,title,subject])=>['Note',title,'notes/'+key+'.html',subject+' '+key]),
   ...library.map(([key,title,year,kind])=>['PDF',title,'assets/evidence/'+key+'.pdf',year+' '+kind]),
   ...Array.from(document.querySelectorAll('#timeline article'),(el,i)=>['Experience',el.querySelector('h3').textContent+' · '+el.querySelector('b').textContent,'#role-'+i,el.textContent])
 ];
 const input=$('#find-work'),box=$('.matches');
 const norm=s=>s.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'');
 function list(){
   const keys=input.value.trim().split(/\s+/).map(norm);
   const results=data.filter(row=>keys.every(k=>norm(row.join(' ')).includes(k)));
   $('#match-count').textContent=results.length+' results';
   box.replaceChildren();
   for(const [kind,title,path] of results){
     const a=document.createElement('a'),label=document.createElement('small');
     a.href=path;label.textContent=kind;a.append(label,document.createTextNode(title));
     if(path.startsWith('#board-'))a.dataset.boardOpen=path.slice(7);
     else if(path.startsWith('#project-'))a.onclick=e=>{
        e.preventDefault();showProject(projects.find(p=>p.id===path.slice(9)));$('.dismiss').focus()
     };
     else if(path.startsWith('#'))a.onclick=()=>dialog.close();
     else if(kind==='PDF'){a.target='_blank';a.rel='noopener'}
     box.append(a);
   }
   if(!results.length)box.textContent='No matches. Try a tool, project, course or component number.';
 }
 input.oninput=list;
 input.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();dialog.close();return}if(e.key==='Enter'){e.preventDefault();box.firstElementChild?.click()}};
 list();dialog.showModal();dialog.scrollTop=0;input.focus();
}
document.querySelectorAll('#timeline article').forEach((el,i)=>el.id='role-'+i);
document.getElementById('finder').onclick=showFinder;
document.addEventListener('keydown',e=>{
 if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!dialog.open&&!$('.pcb.wide')&&!e.target.matches('input,textarea,select')){
   e.preventDefault();showFinder()
 }
});
function timingDemo(el){
 el.insertAdjacentHTML('beforeend',`<h4>Move the receiver clock</h4>
 <p class="note">In a separate 200,000-bit test, the receiver takes eight samples per symbol. Select a filter length and noise level, then move the decision time. Each bar shows the measured error count on the same packet, scaled to the largest count in that row.</p>
 <div class="timing-controls">
 <label>Filter length<select id="tap-count"><option>25</option><option>51</option><option selected>101</option></select></label>
 <label>Eᵦ / N₀ (dB)<select id="timing-snr"><option>0</option><option>4</option><option selected>8</option><option>10</option></select></label>
 </div>
 <div class="shifts" role="group" aria-label="Sampling offset"></div>
 <div id="phase-result" aria-live="polite"></div>
 <p class="note">The packet prediction averages the noise probability at each decision. A negative worst margin means that some patterns of adjacent symbols can reverse a decision even with no noise. Reusing the noise makes the five offsets a paired comparison.</p>`);
 let shift=2;
 const group=$('.shifts');
 function draw(){
   const rows=timingRows.filter(r=>r[0]===+$('#tap-count').value&&r[1]===+$('#timing-snr').value);
   const max=Math.max(...rows.map(r=>r[3]));
   group.innerHTML=rows.map(([,,i,count])=>'<button aria-pressed="'+(i===shift)+'"><b>'+count.toLocaleString('en-US')+'</b><i style="height:'+count*87/max+'px"></i><span>'+(i?('+'+i+'/8'):'Center')+'</span></button>').join('');
   [...group.children].forEach((b,i)=>b.onclick=()=>{shift=i;draw();group.children[i].focus({preventScroll:true})});
   const [,,,count,prob,margin]=rows[shift];
   $('#phase-result').innerHTML=stats([[count.toLocaleString('en-US'),'Bit errors'],[(prob*200000).toFixed(1),'Predicted count'],[margin.toFixed(3),'Worst margin']]);
 }
 $('#tap-count').onchange=$('#timing-snr').onchange=draw;draw();
}
