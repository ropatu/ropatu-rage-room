export function Audio(){
 let ac,out,noise,enabled=true,last=0
 function start(){
  if(!enabled||!window.AudioContext)return
  if(ac){if(ac.state==='suspended')ac.resume();return}
  ac=new AudioContext()
  const compressor=ac.createDynamicsCompressor()
  out=ac.createGain();out.gain.value=.6;out.connect(compressor);compressor.connect(ac.destination)
  const rate=ac.sampleRate
  noise=ac.createBuffer(1,rate,rate)
  for(let a=noise.getChannelData(0),i=0;i<rate;i++)a[i]=Math.random()*2-1
  const room=ac.createConvolver(),ir=ac.createBuffer(2,rate*.62,rate)
  for(let ch=0;ch<2;ch++){
    let a=ir.getChannelData(ch)
    for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*(1-i/a.length)**4
  }
  room.buffer=ir;const wet=ac.createGain();wet.gain.value=.235
  out.connect(room);room.connect(wet);wet.connect(compressor)
 }
 function play(freq,end,duration,volume,delay=0,hiss=false){
  if(!ac||!enabled)return
  const s=hiss?ac.createBufferSource():ac.createOscillator(),g=ac.createGain()
  const f=hiss?ac.createBiquadFilter():s
  let t=ac.currentTime+delay
  if(hiss){s.buffer=noise;f.type='bandpass';s.connect(f)}
  f.frequency.setValueAtTime(freq,t);f.frequency.exponentialRampToValueAtTime(end,t+duration)
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+duration)
  f.connect(g);g.connect(out);s.start(t);s.stop(t+duration)
 }
 return {
  start,
  toggle(){enabled=!enabled;if(enabled)start();if(ac)out.gain.value=enabled?.6:0;return enabled},
  swing(){play(220,1400,.23,.41,0,true)},
  hit(kind,tool,final){
    play(tool==='bat'?173:104,34,.36,.93)
    play(2300,126,.29,1.6,0,true)
    play(178,64,.19,.53,.035,true)
    if(kind==='paper'||kind==='cardboard'){
      for(let j=0;j<6;j++)play(470+Math.random()*940,4100,.19,.26,.018*j,true)
      return
    }
    if(kind==='wood'){
      for(let j=0;j<9;j++)play(600+Math.random()*740,119,.15,.34,.019*j,true)
      play(146,58,.24,.5)
      return
    }
    if(kind==='concrete'||kind==='rubber'||kind==='plastic'){
      play(380,110,.33,.45,.027,true)
      return
    }
    const glass=kind==='glass'||kind==='ceramic'
    if(glass)play(7100,1700,final?.8:.32,.98,0,true)
    for(let i=0;i<(final?22:7);i++){
     const hz=(glass?1100:380)*(1+Math.random()*3.6)
     play(hz,hz*.97,.11+Math.random()*.28,.135/(1+i*.22),Math.random()*(final?.48:.125))
    }
  },
  contact(mass,v){
    if(!ac||ac.currentTime-last<.045)return
    last=ac.currentTime
    const f=mass<.1?2900:195
    play(f*1.1,f*.77,.13,Math.min(.28,.028*v),0,mass>.1)
  }
 }
}
