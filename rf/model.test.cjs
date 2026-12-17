// Run with node --test rf/model.test.cjs from the portfolio root.
'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const model=require('./model.js');
const near=(x,y,tol=1e-10)=>assert.ok(Math.abs(x-y)<tol,x+' versus '+y);

test('the original guide opens one, then three, then five modes',()=>{
  const thresholds=model.modes.map((_,i)=>model.guide(23,i).fc);
  near(thresholds[0],14.98512504,1e-7);
  near(thresholds[1],2*thresholds[0]);
  near(thresholds[2],thresholds[1]);
  near(thresholds[3],Math.sqrt(5)*thresholds[0]);
  near(thresholds[3],thresholds[4]);
  assert.equal(model.guide(12).vg,0);
  assert(model.guide(12).alpha>0);
  assert.equal(model.guide(12).delay,null);
  assert.equal(model.guide(25).alpha,0);
  assert(model.guide(34,0,6).beta>0&&model.guide(42,1,6).alpha>0);
});
test('group delay agrees with the derivative of propagation phase',()=>{
  for(const f of [16,24,35]){
    const dt=(model.guide(f+.00001).phase-model.guide(f-.00001).phase)/(2e4*model.tau);
    near(dt/model.guide(f).delay,1,1e-8)
  }
});
test('shunt network conserves power and matches the resonant divider',()=>{
  for(const resistance of [.2,.8,10])for(const inductance of [1,4,8]){
    const c={...model.initial,resistance,inductance};
    near(model.notch(c.center,c).re,resistance/(25+resistance));
    for(let i=0;i<=800;i++){
      const {re,im,transmission,reflection,loss}=model.notch(34+i/100,c);
      near(transmission+reflection+loss,1);
      near(re*re+im*im,transmission);
      near((re-1)**2+im*im,reflection);
    }
  }
});
test('radix-2 DFT agrees with the direct sum and round trips',()=>{
  const n=32,a=Array.from({length:n},(_,j)=>Math.sin(j)),b=a.map((_,j)=>Math.sin(j/7));
  const r=[...a],i=[...b];
  model.fft(r,i);
  for(let k=0;k<n;k++){
    let x=0,y=0;
    for(let l=0;l<n;l++){
      const ph=k*l*model.tau/n;
      x+=a[l]*Math.cos(ph)+b[l]*Math.sin(ph);
      y+=b[l]*Math.cos(ph)-a[l]*Math.sin(ph);
    }
    near(x,r[k]);near(y,i[k]);
  }
  model.fft(r,i,true);
  for(let k=0;k<n;k++){near(r[k],a[k]);near(i[k],b[k])}
});
test('pulse replicas obey the Nyquist condition and the bypass recovers the signs',()=>{
  for(let i=0;i<model.N;i++)near(model.raised(i/model.N)+model.raised(i/model.N-1),1);
  const p=model.packet({...model.initial,enabled:false,quiet:true});
  assert.equal(p.errors,0);
  // Equalization removes only linear phase. Residual guide dispersion starts at
  // second order, so doubling the rate approximately quadruples noiseless EVM.
  const half=model.packet({...model.initial,rate:200,enabled:false,quiet:true});
  assert(p.evm>0 && p.evm<.02);assert(Math.abs(p.evm/half.evm-4)<.01);
});
test('paired comparison uses a fixed packet and the same noise',()=>{
  const packet=model.packet(model.initial);
  assert.equal(packet.errors,72);
  assert.equal(model.packet({...model.initial,enabled:false}).errors,0);
  assert.equal(model.packet({...model.initial,carrier:38}).errors,1532);
  assert.deepEqual(model.packet(model.initial).iq,packet.iq);
});
