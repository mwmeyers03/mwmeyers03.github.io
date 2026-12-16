// Layer phase-shifted traces into a moving signal surface.
(() => {
  const canvas = document.querySelector('#signal'), pen = canvas.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const run = document.querySelector('#run');
  const names = ['Harmonic waves','Frequency sweep','Pulse modulation'];
  let mode = 0, playing = !reduce.matches, visible = true, tick = 1.5, last = 0, frame;
  let width, height, gradient, halo, cursor = 0, target = 0;
  const {sin, cos, exp, PI} = Math;
  const size = () => {
    width = canvas.clientWidth; height = canvas.clientHeight;
    const dpr = Math.min(devicePixelRatio * 1.4, 2);
    canvas.width = width * dpr; canvas.height = height * dpr;
    pen.setTransform(dpr,0,0,dpr,0,0);
    gradient = pen.createLinearGradient(0,0,width,0);
    ['#078eb7','#12aafa','#15f4dc','#61ffe1','#12cbef','#367aff','#256df2'].forEach((c,i)=>gradient.addColorStop(i/6,c));
    halo = pen.createRadialGradient(width*.51,height*.49,0,width*.51,height*.49,width*.39);
    halo.addColorStop(0,'rgba(0,174,186,.085)'); halo.addColorStop(1,'rgba(0,84,128,0)');
    draw();
  };
  function draw(){
    pen.clearRect(0,0,width,height);
    pen.globalCompositeOperation='source-over';
    pen.globalAlpha=1;pen.fillStyle=halo;pen.fillRect(0,0,width,height);
    pen.globalCompositeOperation='lighter';
    pen.strokeStyle=gradient;
    const t = tick*.49 + cursor*.78;
    const count = width > 600 ? 90 : 66;
    const steps = Math.ceil(width/2);
    const amp = Math.min(height*.31,width*.207);
    for(let i=0;i<=count;i++){
      const z=i/count, s=z-.5, p=sin(z*PI);
      pen.beginPath();
      const phase = s*4.75 + .46*sin(t*.75+s*1.9);
      for(let j=0;j<=steps;j++){
        const x=j/steps, u=x-.5;
        let y;
        if(mode===0){
          const gain = exp(-12*u*u);
          const a = 14*u + phase + .48*sin(t+2.8*s);
          y = (.78*sin(a)+.24*sin(2*a+.9+t*.43)+.12*cos(3*a-t*.55))*gain;
          y += .32*cos(11*u-phase*.74+t*.55)*sin(u*7.5);
        }else if(mode===1){
          y=sin(42*x*x+3*x+phase-t*1.6)*exp(-9*u*u)*.82;
        }else{
          y=sin(48*u+phase-t*2.1)*(.52+.45*cos(15*u-t))*exp(-6*u*u);
        }
        pen.lineTo(x*width, height*(.52+s*.20)+amp*(y/(1+.11*y*y))*(.84+.16*p));
      }
      pen.lineWidth = width>600 ? 1.05 : .8;
      pen.globalAlpha = (.29+.34*p)*(i%7===0?1:.73);
      pen.stroke();
    }
  }
  function animate(now){
    if(!playing||!visible) return;
    if(now-last>=32){
      tick+=Math.min(now-last,65)/1000; last=now;
      cursor+=(target-cursor)*.08;
      draw();
    }
    frame=requestAnimationFrame(animate);
  }
  function update(){
    cancelAnimationFrame(frame);
    run.setAttribute('aria-label',playing?'Pause animation':'Play animation');
    run.firstElementChild.innerHTML='<use href="#'+(playing?'pause':'play')+'"/>';
    if(playing&&visible)frame=requestAnimationFrame(animate);
  }
  function select(n){
    mode=(n+names.length)%names.length;
    document.querySelector('#figure-number').textContent='Fig. 0'+(mode+1);
    document.querySelector('#figure-name').textContent=names[mode];
    draw();
  }
  document.querySelector('#prev').onclick=()=>select(mode-1);
  document.querySelector('#next').onclick=()=>select(mode+1);
  run.onclick=()=>{playing=!playing;update()};
  canvas.onpointermove=e=>{target=e.offsetX/width*2-1};
  canvas.onpointerleave=()=>{target=0};
  reduce.onchange=e=>{playing=!e.matches;update()};
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(([e])=>{visible=e.isIntersecting; update()}).observe(canvas);
  size();update();
})();

