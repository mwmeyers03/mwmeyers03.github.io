'use strict'
const $ = id => document.getElementById(id)
const readings = values => values.map(([label, data]) => '<div>'+label+'<strong>'+data+'</strong></div>').join('')
function onInput(ids, fn) {
  for (const id of ids) $(id).addEventListener('input', fn)
  fn()
}
function choices(id, fn) {
  const buttons = [...$(id).querySelectorAll('button')]
  const choose = i => {
    buttons.forEach((button, j) => button.setAttribute('aria-pressed', i === j))
    fn(i)
  }
  buttons.forEach((button, i) => button.onclick = () => choose(i))
  choose(0)
}
const sum = a => a.reduce((s,v) => s+v,0)
const cyan = '#54e6d4', amber = '#ffb36a'
const line = (x1,y1,x2,y2,stroke='#30414a',width=1) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${width}"/>`
const label = (x,y,text,fill='currentColor') =>
  `<text x="${x}" y="${y}" text-anchor="middle" fill="${fill}">${text}</text>`

const volts = [0,1,2.01,3.02,3.97,5,6]
const freq = [85.25,82.25,79.28,76.42,73.3,70.4,67.3]
const avgX = sum(volts)/7, avgY = sum(freq)/7
const slope = sum(volts.map((v,i) => (v-avgX)*(freq[i]-avgY))) / sum(volts.map(v => (v-avgX)**2))
const fit = v => avgY + (v-avgX)*slope
$('fmTable').innerHTML = [['V',volts],['kHz',freq]].map(([name,values]) =>
  '<tr><th scope="row">'+name+'</th>'+values.map(v => '<td>'+v.toFixed(2)+'</td>').join('')+'</tr>').join('')
onInput(['bias'], () => {
  const v = +$('bias').value, x = n => 64+64*n, y = f => 220-(f-65)*8
  $('biasValue').textContent = v.toFixed(2)+' V'
  $('fmPlot').innerHTML = label(30,19,'kHz') + label(470,245,'V') +
    [65,70,75,80,85].map(f => line(64,y(f),448,y(f))+label(30,y(f)+6,f)).join('') +
    freq.map((f,i) => line(x(i),37,x(i),220)+label(x(i),245,i)).join('') +
    line(64,y(fit(0)),448,y(fit(6)),amber,2) +
    freq.map((f,i) => `<circle cx="${x(volts[i])}" cy="${y(f)}" r="5" fill="${cyan}"/>`).join('') +
    line(x(v),y(fit(v)),x(v),220,amber) +
    `<circle cx="${x(v)}" cy="${y(fit(v))}" r="10" stroke="${amber}" stroke-width="2" fill="none"/>`
  $('fmNumbers').innerHTML = readings([['Fit slope',slope.toFixed(3)+' kHz/V'],['Estimated',fit(v).toFixed(2)+' kHz']])
})

const before = [[541,42,397,29,45],[1430,106,1216,79,59],[917,61,778,49,44],[798,57,644,42,47],[674,56,495,36,52]]
const after = [[517,42,373,29,45],[1300,106,1086,79,59],[819,61,687,49,42],[702,57,548,42,47],[593,56,414,36,52]]
onInput(['weights'], () => {
  const mode = $('weights').value
  const weights = {report:[3,2,5,100,6],prompt:[4,3,6,100,8],count:[1,1,1,1,1]}[mode]
  const unit = mode==='count'?' ops':' nJ'
  const cost = row => sum(row.map((n,i) => n*weights[i]))
  const a = before.map(cost), b = after.map(cost), max = Math.max(...a,...b)
  $('compare').innerHTML = a.map((v,i) =>
    `<div class="row"><span>Test ${i+1}</span><div><i style="width:${100*v/max}%"></i><i style="width:${100*b[i]/max}%"></i></div><span>${v} → ${b[i]}</span></div>`).join('')
  $('costNumbers').innerHTML = readings([['Before',sum(a)+unit],['After',sum(b)+unit],['Reduction',(100*(1-sum(b)/sum(a))).toFixed(2)+'%']])
  $('weightInfo').textContent = ['ALU','Jump','Branch','Memory','Other'].map((name,i) => name+' × '+weights[i]).join(' · ')
})

choices('uart', i => {
  const code = 49+i
  const bits = [0,...Array.from({length:8}, (_,j) => (code>>j)&1),1]
  const y = bit => bit ? 28:78
  $('frame').innerHTML = line(0,28,20,28,cyan,3)+bits.map((bit,j) => {
    const x = j*38+20
    return line(x,8,x,88)+line(x,y(bits[j-1]??1),x,y(bit),cyan,3)+line(x,y(bit),x+38,y(bit),cyan,3)+label(x+19,58,bit,'white')+label(x+19,109,j===0?'Start':j===9?'Stop':'D'+(j-1))
  }).join('') + line(400,28,420,28,cyan,3)
  $('uartNumbers').innerHTML = 'ASCII 0x'+code.toString(16)+' · 1.042 ms · <b>Green LED '+(i?'off':'on')+'</b>'
})
onInput(['addA','addB'], () => {
  const a = +$('addA').value, b = +$('addB').value
  $('aval').textContent = a
  $('bval').textContent = b
  let stage = '', carry = 0
  for(let i=0;i<3;i++) {
    const x = (a>>i)&1, y = (b>>i)&1, n = x+y+carry
    stage += `<div class="stage"><span>b${i} · ${x}+${y}+${carry}</span><b>sum ${n&1} · carry ${n>>1}</b></div>`
    carry = n>>1
  }
  $('ripple').innerHTML = stage
  $('sum').textContent = a+' + '+b+' = '+(a+b)+' · '+(a+b).toString(2).padStart(4,'0')+'₂'
})

const results = [
  [[['Fully connected','468,368'],['Convolutional','9,579'],['Parameter ratio','48.9×']], 'MNIST · The two autoencoders trained for ten epochs with mean squared error. The parameter counts show the cost of learning independent weights across the image. Reconstruction quality requires a separate comparison.'],
  [[['k = 1','98.2%'],['k = 3','98.6%'],['k = 5','98.4%'],['k = 7','98.2%']], 'Scikit-learn digits · In a separate nearest-neighbor run, three neighbors gave the highest recorded accuracy. The spread across the four runs was just 0.4 percentage points.'],
  [[['3 convolutions','72.66%'],['4 convolutions','73.75%'],['Difference','+1.09 pp']], 'CIFAR-10 · After 30 epochs the deeper network had a small accuracy advantage. The report compares individual runs, so the difference could be sensitive to initialization.'],
  [[['Inputs','3,072'],['Training error','15.92%'],['Test error','19.30%']], 'Two classes from CIFAR · This separate network had 15 hidden units and ran for 50 epochs. The test error exceeded training error by 3.38 percentage points.']
]
choices('results', i => {
  const [numbers, description] = results[i]
  $('trainText').innerHTML = '<div class="readings">'+readings(numbers)+'</div><p>'+description+'</p>'
})
onInput(['poisson'], () => {
  const nu = +$('poisson').value, factor = 100/((1+nu)*(1-2*nu))
  $('nu').textContent = nu.toFixed(2)
  $('stiffness').innerHTML = '<div class="readings">'+readings([['C₁₁',factor*(1-nu)],['C₁₂',factor*nu],['C₄₄',50/(1+nu)]].map(([label,x]) => [label,x.toFixed(1)+' GPa']))+'</div>'
})
const samples = [[780,778,780,790,778,865,764,723,802,778],[124,103,109,108,114,125,106,116,116,111],[36,37,38,36,35,37,37,34,35,35],[19,18,19,22,19,20,18,17,18,19],[13,13,13,13,14,14,14,14,14,13]]
$('distances').innerHTML = samples.map((_,i) => '<button>'+i*5+' cm</button>').join('')
choices('distances', i => {
  const row = samples[i]
  const x = j => 60+80*j, y = m => 156-m*.15
  const means = samples.map(r => sum(r)/r.length)
  $('fieldPlot').innerHTML = label(24,16,'µT') + label(408,181,'cm') +
    [0,400,800].map(m => line(55,y(m),395,y(m))+label(24,y(m)+5,m)).join('') +
    means.map((m,j) => {
      const color = j===i?amber:cyan
      return label(x(j),181,5*j,color)+
        line(x(j),y(Math.min(...samples[j])),x(j),y(Math.max(...samples[j])),color,2)+
        `<circle cx="${x(j)}" cy="${y(m)}" r="${i===j?7:5}" fill="${color}"/>
        <rect x="${x(j)-30}" y="21" width="60" height="168" fill="transparent" data-index="${j}" style="cursor:pointer"/>`
    }).join('')
  $('fieldNumbers').innerHTML = readings([['Minimum',Math.min(...row)+' µT'],['Maximum',Math.max(...row)+' µT'],['Mean',(sum(row)/10).toFixed(1)+' µT']])
})

$('fieldPlot').onclick = event => {
  const index = event.target.dataset.index
  if(index!==undefined) $('distances').children[index].click()
}

// Downsampled test image from the same front copper as the board viewer.
const W = $('clean').width, H = $('clean').height, N = W*H
function drawing(board) {
  const ctx = $('clean').getContext('2d')
  ctx.save()
  ctx.fillStyle = '#121212'
  ctx.fillRect(0,0,W,H)
  ctx.translate(W/2,H/2)
  const scale = Math.min((W-8)/board.w,(H-8)/board.h)
  ctx.scale(scale,-scale)
  ctx.fillStyle = '#414141'
  ctx.fillRect(-board.w/2,-board.h/2,board.w,board.h)
  ctx.lineCap = 'round'
  ctx.strokeStyle = '#adadad'
  for (const [,x,y,u,v,w,side] of board.tracks) {
    if(side !== 'F.Cu') continue
    ctx.lineWidth = Math.max(.48,w)
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(u,v)
    ctx.stroke()
  }
  ctx.fillStyle = '#ededed'
  for (const part of Object.values(board.parts)) {
    for(const [x,y,w,h,,,drill] of part.pads) {
      if(!part.back || drill) ctx.fillRect(x-w/2,y-h/2,w,h)
    }
  }
  for(const [,x,y,d] of board.vias) {
    ctx.beginPath()
    ctx.arc(x,y,d/2,0,Math.PI*2)
    ctx.fill()
  }
  ctx.restore()
  const pixels = ctx.getImageData(0,0,W,H).data
  return Uint8Array.from({length:N}, (_,i) => pixels[4*i])
}
function paint(id, values, tint=false) {
  const ctx = $(id).getContext('2d')
  const img = ctx.createImageData(W,H)
  for (let i=0;i<N;i++) {
    const v = values[i]
    img.data[4*i] = tint ? 8+76*v : v
    img.data[4*i+1] = tint ? 12+218*v : v
    img.data[4*i+2] = tint ? 16+196*v : v
    img.data[4*i+3] = 255
  }
  ctx.putImageData(img,0,0)
}
const at = (x,y) => Math.max(0,Math.min(H-1,y))*W+Math.max(0,Math.min(W-1,x))
function denoise(input, rule) {
  if(rule === 'none') return input
  const out = input.slice(), window = new Uint8Array(9)
  for(let i=0;i<N;i++) {
    const x=i%W, y=(i/W)|0
    let s=0, ss=0, removed=0, k=0
    for(let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++) {
      const v=input[at(x+dx,y+dy)]
      s+=v
      ss+=v*v
      window[k++]=v
      if(v===input[i]) removed++
    }
    if(rule==='position') removed=1
    const m=9-removed
    const remaining = s-removed*input[i]
    const variance = m>1 ? (ss-removed*input[i]**2-remaining**2/m)/(m-1) : 0
    if(rule==='median' || (m && (ss-s*s/9)/8>variance)) out[i]=window.sort()[4]
  }
  return out
}
function canny(input) {
  const smooth=[1,4,6,4,1], derivative=[-1,-2,0,2,1]
  const sx=new Float32Array(N), dx=new Float32Array(N)
  const mag=new Float32Array(N), direction=new Int16Array(N)
  for(let i=0;i<N;i++) {
    for(let k=0;k<5;k++) {
      const v=input[at(i%W+k-2,Math.floor(i/W))]
      sx[i]+=smooth[k]*v/16
      dx[i]+=derivative[k]*v/8
    }
  }
  for(let i=0;i<N;i++) {
    let gx=0, gy=0
    for(let k=0;k<5;k++) {
      const j=at(i%W,Math.floor(i/W)+k-2)
      gx+=smooth[k]*dx[j]/16
      gy+=derivative[k]*sx[j]/8
    }
    mag[i]=Math.hypot(gx,gy)
    direction[i]=[1,W+1,W,W-1][(Math.round(4*Math.atan2(gy,gx)/Math.PI)+4)%4]
  }
  const stack=[], edges=new Uint8Array(N), low=10, high=24
  for(let i=W+1;i<N-W-1;i++) {
    if(!(i%W) || i%W===W-1) continue
    const d=direction[i], v=mag[i]
    if(v<low || v<=mag[i-d] || v<mag[i+d]) continue
    edges[i]=v>=high?1:2
    if(edges[i]===1) stack.push(i)
  }
  const offsets=[1,-1,W,-W,W+1,W-1,1-W,-W-1]
  while(stack.length) {
    const i=stack.pop()
    for(const d of offsets) if(edges[i+d]===2) {
      edges[i+d]=1
      stack.push(i+d)
    }
  }
  return edges.map(e => e===1?1:0)
}
const reference=drawing(mixerBoards.dsp), target=canny(reference)
function snr(input) {
  let signal=0, residual=0
  for(let i=0;i<N;i++) {
    signal+=reference[i]**2
    residual+=(reference[i]-input[i])**2
  }
  return (10*Math.log10(signal/residual)).toFixed(2)+' dB'
}
let seed=12345
function runFilter() {
  let z=seed
  const random=() => ((z=Math.imul(1664525,z)+1013904223>>>0)/4294967296)
  const density=+$('density').value
  $('densityValue').textContent=density+'%'
  const noisy=reference.map(v => {
    const r=random()*100
    return r<density ? (r<density/2 ? 0:255) : v
  })
  const clean=denoise(noisy,$('rule').value), edges=canny(clean)
  let agree=0
  for(let i=0;i<N;i++) agree+=edges[i]*target[i]
  paint('noisy',noisy)
  paint('clean',clean)
  paint('edges',edges,true)
  $('imageNumbers').innerHTML=readings([['Input SNR',snr(noisy)],['Output SNR',snr(clean)],['Edge F1',(200*agree/(sum(target)+sum(edges))).toFixed(1)+'%']])
}
$('repeat').onclick=() => {seed++; runFilter()}
onInput(['density','rule'],runFilter)
