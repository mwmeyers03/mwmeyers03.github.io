// Run from the private PCM directory. Use the actual browser extractor.
const fs=require('node:fs'),path=require('node:path');
const source=f=>fs.readFileSync(path.join(__dirname,'../../mixer',f+'.js'),'utf8');
const {AutoMix,MixerAudio}=Function(['audio','spectrum','automix'].map(source).join('\n')+';return {AutoMix,MixerAudio}')();
function channels(tag,key){
  const data=fs.readFileSync('pcm/'+tag+'/'+key+'.pcm'),count=data[0];
  const samples=new Int16Array(data.buffer.slice(data.byteOffset+1,data.byteOffset+data.length));
  const length=samples.length/count;
  const planes=Array.from({length:count},()=>new Float32Array(length));
  for(let j=0;j<count;j++)for(let i=0;i<length;i++)planes[j][i]=samples[i*count+j]/32768;
  return {length,numberOfChannels:count,sampleRate:44100,getChannelData:i=>planes[i]}
}
function simplify(f){
  if(!f)return null;
  const {rms,crest,peak,tone,vector,features,occupancy}=f;
  return {rms,crest,peak,tone,vector,features,occupancy}
}
function analyze(key){
  const raw=channels('raw',key),dry=channels('mixed_dry',key);
  if(Math.abs(raw.length-dry.length)>4410)throw Error(key+' alignment '+raw.length+' vs '+dry.length);
  const len=Math.min(raw.length,dry.length);
  const result=[];
  const step=12*44100;
  for(let k=-1;k*step<len;k++){
    const from=k<0?0:k*step,to=k<0?len:Math.min(len,from+step);
    if(to-from<44100*3)continue;
    const x=simplify(AutoMix.measure(raw,from,to));
    if(!x||x.occupancy<.025||x.rms< -62)continue;
    const sides=Array.from({length:dry.numberOfChannels},(_,j)=>simplify(AutoMix.measure({...dry,numberOfChannels:1,getChannelData:()=>dry.getChannelData(j)},from,to)));
    const y=sides.filter(Boolean).sort((a,b)=>b.rms-a.rms)[0];
    if(!y||y.rms< -62||y.occupancy<.025)continue;
    // Preserve the energy of a panned source. Avoid phase cancellation.
    const level=10*Math.log10(sides.reduce((s,a)=>s+(a?10**(a.rms/10):0),0)/sides.length);
    result.push({key,k,x,y:{level,tone:y.tone,crest:y.crest}})
  }
  return result
}
if(require.main===module){
  fs.mkdirSync('features',{recursive:true});
  const todo=fs.readdirSync('pcm/raw').filter(p=>p.endsWith('.pcm')&&fs.existsSync('pcm/mixed_dry/'+p));
  let count=0;
  for(const p of todo){
    const key=p.slice(0,-4),out='features/'+key+'.json';
    if(fs.existsSync(out))continue;
    const rows=analyze(key);
    fs.writeFileSync(out,JSON.stringify(rows));
    count++;
  }
  console.log('Processed',count,'of',todo.length,'available pairs');
}
module.exports={channels,simplify};
