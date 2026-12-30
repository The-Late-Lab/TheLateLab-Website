(function(){'use strict';
// IMA ADPCM, independent blocks. The transport may lose or delay a block.
const RATE=16000, FRAME=640;
const steps=[7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,
  143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,
  1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,
  12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767];
const adjust=[-1,-1,-1,-1,2,4,6,8];
function decode(bytes,out){
  let y=(bytes[0]|bytes[1]<<8)<<16>>16, index=bytes[2],sum=0;
  const n=(bytes.length-3)*2;
  for(let i=0;i<n;i++){
    const b=(bytes[3+(i>>1)]>>((i&1)*4))&15,s=steps[index];
    const q=(s>>3)+((b&4)?s:0)+((b&2)?s>>1:0)+((b&1)?s>>2:0);
    index=Math.min(88,Math.max(0,index+adjust[b&7]));
    y=Math.min(32767,Math.max(-32768,y+(b&8?-q:q)));
    const v=out[i]=y/32768;
    sum+=v*v;
  }
  return sum;
}
function addBlock(song,i,at,hz,encoded){
  if(!(i>=0&&i<10&&at>=-.15&&at<song.length&&(hz===0||hz>=60&&hz<=950))||encoded.length>4400)return;
  const track=song.tracks[i],pos=Math.round(at*RATE);
  if(pos<track.end-480||song.sealed)return;
  const raw=atob(encoded);
  if(raw.length<120||raw.length>3203||raw.charCodeAt(2)>88)return;
  const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0)),n=(bytes.length-3)*2;
  const power=decode(bytes,song.scratch);
  if(power<n*.000001)return;
  const start=Math.max(pos,track.end);
  track.end=start+n;
  track.blocks.push({start,n,bytes,hz});
  track.power+=power;track.count+=n;song.mask=null;
}
function eligible(song){
  if(song.mask!==null)return song.mask;
  const singers=song.tracks.filter(t=>t.count>=RATE*.2);
  if(!singers.length)return song.mask=0;
  if(singers.length<2||![1,3,4,5,6].includes(song.mode)||!['classic','choir'].includes(song.style))return song.mask=4;
  const occupied=new Uint8Array(Math.ceil(song.length*RATE/FRAME));
  let shared=0;
  for(const t of singers)for(const b of t.blocks)
    for(let k=Math.max(0,Math.round(b.start/FRAME));k<Math.round((b.start+b.n)/FRAME)&&k<occupied.length;k++)
      if(++occupied[k]===2&&++shared>=5)return song.mask=7;
  return song.mask=4;
}
function chooseVoices(tracks,mode,bins){
  const weights=new Float32Array(bins),lit=new Uint16Array(bins),pitch=new Float32Array(bins);
  let lead=-1,until=0;
  for(let k=0;k<bins;k++){
    for(const t of tracks)if(t.notes[k])lit[k]|=1<<t.id;
    if(!lit[k])continue;
    if(mode===2){
      if(k>=until||!(lit[k]&(1<<lead))){
        const choices=tracks.filter(t=>t.notes[k]&&t.id!==lead);
        if(choices.length)lead=choices[Math.floor(Math.random()*choices.length)].id;
        until=k+50;
      }
      lit[k]=1<<lead;
    }
    for(const t of tracks)if(lit[k]&(1<<t.id)){
      weights[k]+=t.weight*t.weight;
      if(!pitch[k]&&t.notes[k]>1)pitch[k]=t.notes[k];
    }
  }
  return {lit,weights,pitch};
}
// One quarter of a beat, including at ambiguous half/double chart tempos.
function answerDelay(bpm){return Math.min(.18,Math.max(.09,15/bpm));}

// Overlap two grains one measured period apart. The read heads run at
// double speed but reset under a raised cosine window, keeping the duration.
// Blend back to the untreated signal at packet edges and on short grains.
function shimmer(pcm,n,count,period){
  const phase=n%period,at=n+phase;
  if(at-period<1||n<period||at+2>=count)return pcm[n];
  const wet=.32*Math.min(1,(n-period)/period,(count-2-at)/period);
  const blend=.5-.5*Math.cos(2*Math.PI*phase/period);
  return pcm[n]*(1-wet)+wet*(smooth(pcm,at)*(1-blend)+smooth(pcm,at-period)*blend);
}
function smooth(pcm,at){
  const k=Math.floor(at),u=at-k;
  // Low pass the doubled signal before downsampling.
  const a=pcm[k-1]+2*pcm[k]+pcm[k+1],b=pcm[k]+2*pcm[k+1]+pcm[k+2];
  return .25*(a+(b-a)*u);
}
async function render(song,mode,ctx,cancelled){
  let slice=performance.now();
  const tracks=song.tracks.filter(t=>t.count>=RATE*.2).sort((a,b)=>b.score-a.score);
  const lag=mode===1?Math.round(RATE*answerDelay(song.bpm)):0;
  const length=Math.ceil(song.length*RATE)+lag,bins=Math.ceil(length/FRAME);
  const parts=tracks.map((t,i)=>{
    const shift=i%2?lag:0,notes=new Uint16Array(bins);
    for(const b of t.blocks){
      const start=b.start+shift;
      notes.fill(b.hz||1,Math.max(0,Math.round(start/FRAME)),Math.max(0,Math.round((start+b.n)/FRAME)));
    }
    return {id:t.id,shift,notes,weight:1+.25*tracks.filter(o=>o.score<t.score).length/Math.max(1,tracks.length-1),
      gain:(shift ? .5 : 1)*Math.min(16,.14/Math.sqrt(t.power/t.count)),blocks:t.blocks};
  });
  const {lit,weights,pitch}=chooseVoices(parts,mode,bins);
  const buffer=ctx.createBuffer(1,length,RATE),out=buffer.getChannelData(0);
  for(const t of parts){
    let gain=0,previous=-999;
    for(let j=0;j<t.blocks.length;j++){
      // Keep the host responsive during long, densely sung mixes.
      if(j%32===0&&performance.now()-slice>10){
        await new Promise(res=>setTimeout(res,0));
        if(cancelled?.())return null;
        slice=performance.now();
      }
      const b=t.blocks[j],start=b.start+t.shift,pcm=song.scratch;
      const fade=t.blocks[j+1]?.start!==b.start+b.n;
      if(start!==previous)gain=0;
      previous=start+b.n;
      decode(b.bytes,pcm);
      for(let n=Math.max(0,-start);n<b.n&&start+n<length;n++){
        const k=Math.floor((start+n)/FRAME);
        const target=(lit[k]&(1<<t.id)) ? .75*t.gain*t.weight/Math.sqrt(weights[k]):0;
        gain+=(target-gain)*.015;
        const sample=t.shift&&b.hz?shimmer(pcm,n,b.n,RATE/b.hz):pcm[n];
        out[start+n]+=sample*gain*(fade?Math.min(1,(b.n-n)/90):1);
      }
    }
  }
  song.scratch.fill(0);
  return {buffer,pitch,lit};
}

let current=null,position=-1,lit=0;
function stop(code=-1){
  const c=current;
  current=null;position=code;lit=0;
  if(!c)return;
  clearInterval(c.timer);
  clearTimeout(c.timeout);
  if(code===-3)c.song.audio=null;
  c.ctx.close().catch(()=>{});
}
// Device latency is estimated from the host output route, never from packet
// arrival. Signed user adjustment compensates for external TV / input delays.
function align(c,live){
  const shift=trim/1000-c.route;
  c.vocal=Math.max(0,shift);
  c.music=Math.max(0,-shift);
  for(const [node,delay] of [[c.voiceDelay,c.vocal],[c.trackDelay,c.music]]){
    if(live)node.delayTime.setTargetAtTime(delay,c.ctx.currentTime,.018);
    else node.delayTime.value=delay;
  }
}
function connect(c,mix,decoded){
  const {ctx}=c;
  c.route=Math.min(.18,(ctx.baseLatency||0)+(ctx.outputLatency||0));
  c.voiceDelay=ctx.createDelay(1);
  c.trackDelay=ctx.createDelay(1);
  align(c,false);
  const track=ctx.createBufferSource();
  track.buffer=decoded;
  const limiter=ctx.createDynamicsCompressor();
  limiter.threshold.value=-8;
  limiter.knee.value=7;
  limiter.ratio.value=8;
  limiter.attack.value=.003;
  limiter.release.value=.18;
  limiter.connect(ctx.destination);
  const backing=ctx.createGain();
  backing.gain.value=.52;
  track.connect(backing).connect(c.trackDelay);
  let last=c.trackDelay;
  const eq=[1,2,3,4,5].map(h=>{
    const f=ctx.createBiquadFilter();
    f.type='peaking';f.Q.value=3.2;f.gain.value=0;
    last.connect(f);last=f;
    return f;
  });
  last.connect(limiter);
  const hp=ctx.createBiquadFilter();
  hp.type='highpass';hp.frequency.value=75;
  hp.connect(limiter);
  const voice=ctx.createBufferSource();
  voice.buffer=mix.buffer;
  voice.connect(c.voiceDelay).connect(hp);
  return {eq,voice,backing,track};
}
function play(song,mode,ui){
  // During loading the active button is already labelled Stop.
  if(current?.mode===mode&&position===-2)return stop();
  stop(-2);
  const ctx=new (window.AudioContext||window.webkitAudioContext)();
  const c=current={ctx,song,mode,paused:false};
  const fail=()=>{if(c===current)stop(-3);};
  c.timeout=setTimeout(fail,30000);
  const local=song.mode===3;
  const src=local?ui?.song?.src:'./StreamingAssets/Encore/'+song.mode+'.mp3';
  if(!src||(local&&!src.startsWith('blob:')))return fail();
  // Decode only for replay. Limit local PCM to 24 kHz even on a 96 kHz output.
  // In-flight decodes cannot be cancelled. Reuse the same backing across
  // mix changes until the recording is cleared or replaced.
  if(!song.audio){
    const offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
    const decoder=local&&offline?new offline(2,1,24000):ctx;
    song.audio=fetch(src).then(r=>{
      if(!r.ok)throw Error('No backing');
      return r.arrayBuffer();
    }).then(data=>decoder.decodeAudioData(data)).catch(error=>{
      song.audio=null;
      throw error;
    });
  }
  Promise.all([ctx.resume(),song.audio]).then(async ([,decoded])=>{
    if(c!==current)return;
    clearTimeout(c.timeout);
    const length=Math.min(song.length,decoded.duration-song.offset);
    if(!(length>0))return fail();
    const mix=await render(song,mode,ctx,()=>current!==c);
    if(current!==c)return;
    const {eq,voice,backing,track}=connect(c,mix,decoded);
    const origin=ctx.currentTime+.08;
    track.start(origin,song.offset,length);
    voice.start(origin);
    if(song.offset>0||length<decoded.duration-.25){
      backing.gain.setValueAtTime(0,origin);
      backing.gain.linearRampToValueAtTime(.52,origin+Math.min(length*.2,1));
    }
    const tail=Math.min(.7,length*.18);
    backing.gain.setValueAtTime(.52,origin+length-tail);
    backing.gain.linearRampToValueAtTime(0,origin+length);
    let last=-1;
    c.timer=setInterval(()=>{
      if(current!==c||c.paused)return;
      const elapsed=ctx.currentTime-origin;
      position=Math.max(0,elapsed-c.vocal);
      if(elapsed>Math.max(mix.buffer.duration+c.vocal,length+c.music)+.08)return stop();
      const k=Math.floor(position*RATE/FRAME);
      lit=mix.lit[k]||0;
      const hz=mix.pitch[k]||0;
      if(hz===last)return;
      last=hz;
      eq.forEach((f,i)=>{
        if(hz)f.frequency.setTargetAtTime(hz*(i+1),ctx.currentTime,.018);
        f.gain.setTargetAtTime(hz?[-8,-7,-5,-4,-3][i]:0,ctx.currentTime,hz ? .025 : .11);
      });
    },25);
    if(c.paused)pauseReplay(true);
  }).catch(fail);
}
function pauseReplay(paused){
  const c=current;
  if(!c)return;
  c.paused=paused;
  if(!c.voiceDelay)return; // decode pending, the startup callback will apply it
  (paused?c.ctx.suspend():c.ctx.resume()).catch(()=>{if(c===current)stop(-3);});
}

let song=null,trim=-40;
function fresh(id){return {id,blocks:[],end:-RATE,power:0,count:0,score:0};}
window.ArcadeEncore=function(op,seat,x,y,data,ui){
  try{
    if(op===0)return (window.AudioContext||window.webkitAudioContext)?1:0;
    if(op===1||op===2){
      stop();song=null;
      if(op===2&&x>0&&x<=900)song={
        mode:seat,length:x,offset:0,bpm:y>=30&&y<=300?y:120,style:data,
        tracks:Array.from({length:10},(_,i)=>fresh(i)),scratch:new Float32Array(6400),mask:null
      };
      return 0;
    }
    if(!song)return op===9?-1:0;
    switch(op){
      case 3:addBlock(song,seat,x,y,data);break;
      case 4:stop();song.tracks[seat]=fresh(seat);song.scratch.fill(0);song.mask=null;break;
      case 14:return song.tracks.reduce((bits,t)=>t.count>=RATE*.2?bits|(1<<t.id):bits,0);
      case 15:{
        // One atomic permutation. Vacated seats cannot leak audio to a new player.
        const map=JSON.parse(data);
        if(!Array.isArray(map)||map.length!==10)return 0;
        const old=song.tracks;
        song.tracks=map.map((from,i)=>Number.isInteger(from)&&old[from]?{...old[from],id:i}:fresh(i));
        song.mask=null;song.scratch.fill(0);
        if(current)stop();
        break;
      }
      case 5:song.sealed=true;song.tracks[seat].score=x;break;
      case 6:return eligible(song);
      case 7:if(eligible(song)&(1<<seat))play(song,seat,ui);break;
      case 8:stop();break;
      case 9:return position;
      case 10:return lit;
      case 12:if(Number.isFinite(x)&&x>=0)song.offset=x;break;
      case 13:
        if(seat===40||seat===-40){
          trim=Math.min(320,Math.max(-320,trim+seat));
          if(current?.voiceDelay)align(current,true);
        }
        return trim;
      case 11:pauseReplay(seat!==0);break;
    }
  }catch{if(op===7)stop(-3);}
  return 0;
};
window.addEventListener('pagehide',()=>window.ArcadeEncore(1));

})();
