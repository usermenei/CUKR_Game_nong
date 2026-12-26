/* Star Rebels — synthesized sound effects + procedural score (WebAudio, no audio files) */
(function(){
'use strict';
const A=window.SWA={};
let ac=null, master=null, sfx=null, mus=null, noiseBuf=null;
let muted=localStorage.getItem('sw.muted')==='1';
let mode='off', step=0, nextT=0, timer=null, mPaused=false;
const mtof=m=>440*Math.pow(2,(m-69)/12);

A.init=function(){
  try{
    if(!ac){
      const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return;
      ac=new AC();
      const comp=ac.createDynamicsCompressor();
      comp.threshold.value=-16; comp.ratio.value=5; comp.attack.value=.003; comp.release.value=.2;
      master=ac.createGain(); master.gain.value=muted?0:.9; comp.connect(master); master.connect(ac.destination);
      sfx=ac.createGain(); sfx.gain.value=.5; sfx.connect(comp);
      mus=ac.createGain(); mus.gain.value=.3; mus.connect(comp);
      noiseBuf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);
      const d=noiseBuf.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
    }
    if(ac.state==='suspended') ac.resume();
  }catch(e){ ac=null; }
};
A.muted=()=>muted;
A.setMuted=function(m){ muted=m; localStorage.setItem('sw.muted',m?'1':'0'); if(master) master.gain.setTargetAtTime(m?0:.9,ac.currentTime,.05); };
A.pause=function(p){ mPaused=p; if(mus) mus.gain.setTargetAtTime(p?0:.3,ac.currentTime,.1); };

function tone(type,f0,f1,dur,vol,delay=0){
  if(!ac||muted) return; const t=ac.currentTime+delay;
  const o=ac.createOscillator(), g=ac.createGain(); o.type=type;
  o.frequency.setValueAtTime(f0,t); if(f1&&f1!==f0) o.frequency.exponentialRampToValueAtTime(Math.max(1,f1),t+dur);
  g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(vol,t+.008); g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(g); g.connect(sfx); o.start(t); o.stop(t+dur+.05);
}
function noise(dur,vol,f0,f1,q=1,delay=0,type='lowpass'){
  if(!ac||muted) return; const t=ac.currentTime+delay;
  const s=ac.createBufferSource(); s.buffer=noiseBuf; s.loop=true;
  const f=ac.createBiquadFilter(); f.type=type; f.Q.value=q;
  f.frequency.setValueAtTime(f0,t); f.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
  const g=ac.createGain(); g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(vol,t+.012); g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  s.connect(f); f.connect(g); g.connect(sfx); s.start(t); s.stop(t+dur+.05);
}

let lastL=0,lastE=0,lastB=0,lastH=0;
const now=()=>ac?ac.currentTime:0;
A.laser=()=>{ if(!ac||now()-lastL<.06) return; lastL=now(); tone('sawtooth',1500,200,.14,.11); tone('square',2400,500,.06,.035); };
A.elaser=()=>{ if(!ac||now()-lastE<.08) return; lastE=now(); tone('square',620,110,.2,.045); };
A.boom=(s=1)=>{ if(!ac||(now()-lastB<.05&&s<2)) return; lastB=now(); const v=Math.min(1,.35+s*.18);
  noise(.35+s*.25,v,2400,50,.8); tone('sine',140,28,.3+s*.2,v*.8); if(s>=3) noise(1.8,.6,900,40,.7,.05); };
A.hit=()=>{ if(!ac||now()-lastH<.04) return; lastH=now(); noise(.07,.16,5000,1200,1.5,0,'bandpass'); };
A.armor=()=>tone('triangle',2600,1800,.04,.035);
A.hurt=()=>{ tone('square',300,50,.45,.22); noise(.4,.35,3000,100,1); };
A.shield=()=>tone('sine',900,300,.25,.15);
A.power=()=>[0,.07,.14,.21].forEach((d,i)=>tone('triangle',660*Math.pow(1.19,i),0,.16,.13,d));
A.torpedo=()=>{ tone('sawtooth',180,1100,.4,.1); noise(.5,.18,600,4000,2,0,'bandpass'); };
A.force=()=>{ tone('sine',90,30,1.4,.5); noise(1.2,.4,200,5000,1.4,0,'bandpass'); tone('triangle',330,990,.9,.08); };
A.alarm=()=>{ for(let i=0;i<3;i++){ tone('square',880,620,.28,.08,i*.6); tone('square',620,880,.28,.07,i*.6+.3); } };
A.hyper=()=>{ noise(2.2,.45,150,7000,1.1); tone('sawtooth',50,700,1.8,.1); tone('sine',40,25,2.5,.3,1); };
A.launch=()=>{ noise(2.4,.3,120,1800,1); tone('sawtooth',70,220,2.2,.08); };
A.charge=d=>{ tone('sawtooth',70,1100,d,.07); tone('sine',140,2200,d,.05); };
A.beam=()=>{ noise(1.5,.6,7000,250,.7); tone('sawtooth',95,40,1.5,.3); };
A.droid=(n=6)=>{ if(!ac) return; for(let i=0;i<n;i++){ const f=900+Math.random()*2000;
  tone(Math.random()<.5?'sine':'square',f,f*(.6+Math.random()*.9),.05+Math.random()*.07,.055,i*.085); } };
A.tick=()=>tone('square',1900,1900,.012,.014);
A.gold=()=>[0,.06,.12,.2].forEach((d,i)=>tone('sine',1320*Math.pow(1.26,i),0,.24,.11,d));   // golden comet

/* ---------- music: original procedural score ---------- */
function note(type,midi,t,dur,vol,cut){
  const o=ac.createOscillator(), g=ac.createGain(); o.type=type; o.frequency.value=mtof(midi);
  let src=o;
  if(cut){ const f=ac.createBiquadFilter(); f.type='lowpass'; f.Q.value=1.4;
    f.frequency.setValueAtTime(cut*.45,t); f.frequency.exponentialRampToValueAtTime(cut,t+Math.min(.2,dur*.5)); o.connect(f); src=f; }
  g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(vol,t+.03); g.gain.setTargetAtTime(.0001,t+dur*.75,dur*.2);
  src.connect(g); g.connect(mus); o.start(t); o.stop(t+dur*1.6+.1);
}
function nz(t,dur,vol,f,type='lowpass'){
  const s=ac.createBufferSource(); s.buffer=noiseBuf; const fl=ac.createBiquadFilter(); fl.type=type; fl.frequency.value=f;
  const g=ac.createGain(); g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  s.connect(fl); fl.connect(g); g.connect(mus); s.start(t); s.stop(t+dur+.02);
}
function drum(kind,t){
  if(kind==='kick'||kind==='timp'){
    const o=ac.createOscillator(), g=ac.createGain(), tm=kind==='timp';
    o.frequency.setValueAtTime(tm?84:120,t); o.frequency.exponentialRampToValueAtTime(tm?70:38,t+(tm?.6:.16));
    g.gain.setValueAtTime(tm?.42:.5,t); g.gain.exponentialRampToValueAtTime(.0001,t+(tm?.9:.22));
    o.connect(g); g.connect(mus); o.start(t); o.stop(t+1); if(tm) nz(t,.15,.22,600);
  } else if(kind==='snare') nz(t,.14,.2,2200,'bandpass');
  else nz(t,.04,.07,8000,'highpass');
}
const SONGS={
  calm:{bpm:70,chords:[[50,57,62,65],[46,53,58,62],[43,50,55,58],[45,52,57,61]]},
  battle:{bpm:122,chords:[[50,57,62,65],[50,57,62,65],[46,53,58,62],[48,55,60,64]],bass:[0,0,12,0,0,12,7,10]},
  boss:{bpm:136,chords:[[50,56,62,65],[50,56,62,65],[49,56,61,64],[47,53,59,62]],bass:[0,0,1,0,0,1,6,1]},
};
const MEL={battle:[[0,74],[2,69],[3,74],[4,77],[6,76],[7,72]],boss:[[0,74],[1,75],[4,74],[6,80],[7,79]]};
function sched(){
  if(!ac||mode==='off') return;
  const S=SONGS[mode], spb=60/S.bpm/2;
  while(nextT<ac.currentTime+.2){
    const bar=Math.floor(step/8), s=step%8, ch=S.chords[bar%4], t=nextT;
    if(!muted&&!mPaused){
      if(mode==='calm'){
        if(s===0){ ch.forEach(m=>note('triangle',m+12,t,spb*8,.032)); note('sine',ch[0]-12,t,spb*8,.09); }
        if(s===4&&bar%2) note('sine',ch[3]+12,t,spb*4,.028);
      } else {
        note('sawtooth',ch[0]-12+S.bass[s],t,spb*.85,.085,600);
        if(s===0||s===4) drum('kick',t);
        if(s===2||s===6) drum('snare',t);
        if(mode==='boss'||s%2) drum('hat',t);
        if(s===0&&bar%2===0) drum('timp',t);
        if(s===0) ch.slice(1).forEach(m=>note('sawtooth',m,t,spb*2.2,.02,1600));
        if(bar%4>=2){ const m=MEL[mode].find(x=>x[0]===s); if(m) note('square',m[1],t,spb*1.6,.028,2400); }
      }
    }
    nextT+=spb; step++;
  }
}
A.music=function(m){ if(!ac||m===mode) return; mode=m; step=0; nextT=ac.currentTime+.06; if(!timer) timer=setInterval(sched,40); };
A.fanfare=function(){
  if(!ac||muted) return; const t=ac.currentTime+.02;
  [[62,66,69,74],[67,71,74,79]].forEach((c,i)=>c.forEach(m=>note('sawtooth',m,t+i*.85,i?1.8:.8,.04,2200)));
  drum('timp',t); drum('timp',t+.85);
};
})();
