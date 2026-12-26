/* Star Rebels — engine: loop, input, combat, bosses, cutscenes and mission flow */
(function(){
'use strict';
const SW=window.SW=window.SW||{};
const AU=new Proxy({},{get:(o,k)=>(window.SWA&&window.SWA[k])||(()=>{})});
const St=SW.story;
const TAU=Math.PI*2;
const rand=(a,b)=>a+Math.random()*(b-a), clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
const easeOut=t=>1-Math.pow(1-t,3), easeIO=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const COARSE=matchMedia('(pointer:coarse)').matches;
const MOVE=new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS']);
const SQUAD={yellow:['ฝูงบินทองคำ','โกลด์ลีดเดอร์'],green:['ฝูงบินมรกต','กรีนลีดเดอร์'],red:['ฝูงบินแดง','เรดลีดเดอร์'],blue:['ฝูงบินฟ้าคราม','บลูลีดเดอร์']};
const STAGES=[
  {th:0,name:'เคลรอน-4',title:'ปกป้องฐานลับ',rows:['ffffffff','ffffffff','ffffffff'],speed:24,fire:.5,dive:0},
  {th:1,name:'เนบิวลาม่วง',title:'ไล่ล่ายานสกัดกั้น',rows:['ififfifi','ffffffff','fiffffif'],speed:30,fire:.7,dive:.5},
  {th:2,name:'ทุ่งดาวเคราะห์น้อย',title:'ฝ่าทุ่งหินมรณะ',rows:['bbbbbb','iffffi','ffffff','ffffff'],speed:32,fire:.85,dive:.55,rocks:1},
  {th:3,name:'วงโคจรดาวมหาสมุทร',title:'เรือพิฆาตดวงดาว',boss:'destroyer'},
  {th:4,name:'เขตแดนเพลิง',title:'เอซแห่งจักรวรรดิ',rows:['iiiiiiii','bffbbffb','ffffffff'],speed:36,fire:1,dive:.8,ace:1},
  {th:5,name:'ด้านมืดของดวงจันทร์',title:'สถานีรบมรณะ',boss:'station'},
];
/* Easter egg: shoot 11 golden comets (progress is kept between games) and a secret mission 11 opens after the
   current mission. If the pilot falls in it, the route stays open for the next game. */
const EGG={th:6,name:'เนบิวลาทองคำ',title:'ขุมทรัพย์แห่งพลัง',rows:['iiiiiiii','bibbbbib','iiiiiiii'],speed:34,fire:.9,dive:.7,egg:1};
const GOLD_N=11, EGG_PTS=1000000;   // paid every time the secret mission is cleared; a new hunt can start right after
const GOLD_Q=[4,4,4,4,3,3];          // golden comets per mission: 22 in a full game; any a mission ends too soon for carry over
const PTS={f:100,i:150,b:250}, HP={f:1,i:1,b:3};
const PU={
  rapid:{c:'255,170,60',ic:'R',th:'ยิงรัว!'},
  spread:{c:'120,255,150',ic:'S',th:'กระสุนกระจาย!'},
  shield:{c:'110,190,255',ic:'◎',th:'โล่พลังงาน!'},
  torp:{c:'255,100,110',ic:'◆',th:'ตอร์ปิโด +1'},
  force:{c:'190,150,255',ic:'✦',th:'พลัง +35%'},
  life:{c:'255,120,200',ic:'♥',th:'ชีวิต +1'},
};
let root=null,cv=null,ctx=null,E={},built=false,raf=0,last=0,opts={},crawlSeen=false,SPR=null,hudC={},bgTimer=0;
const keys={};
const G={sid:0,run:false,paused:false,W:390,H:844,pr:1,PW:390,BL:0,BR:390,CX:195,SC:.7,SV:1,top:64,top2:86,
  yMin:440,yMax:748,sTop:0,sBot:0,sL:0,sR:0,rot:false,Ws:390,stars:[],hst:[],theme:0};

function reset(){
  Object.assign(G,{t:0,slow:1,slowTo:1,slowT:0,slowHold:false,ctrl:false,armed:false,over:false,dead:false,paused:false,
    stage:0,score:0,chain:0,mult:1,lives:3,kills:0,force:0,forceMode:0,forceFinal:false,torps:3,hitStage:false,
    shots:[],eshots:[],tps:[],enemies:[],parts:[],rings:[],rocks:[],pups:[],texts:[],actors:[],waiters:[],tweens:[],
    boss:null,ace:null,aceDue:false,wing:null,form:null,bar:null,fireT:2,diveT:4,rockT:2,shake:0,flash:0,flashCol:'255,255,255',
    hyper:0,starV:1,bgA:0,vision:0,drag:null,mouse:null,tipT:0,forceTip:false,inCrawl:false,
    gold:[],goldN:0,goldT:3,goldLeft:0,goldSeen:0,goldHint:false,eggOpen:false,eggs:0,curSt:null});
  G.p={x:G.CX,y:G.yMax,mx:0,inv:0,shield:0,rapid:0,spread:0,cool:0,side:1,alive:false,show:false,bank:0,enter:0};
  hudC={};
}

/* ---------- DOM ---------- */
function build(){
  if(built) return; built=true;
  root=document.getElementById('space');
  root.innerHTML=`<canvas id="swCanvas"></canvas>
  <div class="sw-hud">
    <div class="sw-score"><small>คะแนน</small><b id="swScore">0</b><span class="sw-mult" id="swMult"></span><span class="sw-gold" id="swGold"></span></div>
    <div class="sw-center"><div class="sw-stage" id="swStage"></div></div>
    <div class="sw-right"><div class="sw-lives" id="swLives"></div>
      <button class="sw-btn" id="swMuteBtn" type="button" aria-label="เสียง">🔊</button>
      <button class="sw-btn" id="swPauseBtn" type="button" aria-label="หยุด">❚❚</button></div>
  </div>
  <div class="sw-bosswrap"><div class="sw-bossbar" id="swBoss"><i id="swBossFill"></i></div><div class="sw-bossname" id="swBossName"></div></div>
  <div class="sw-tip" id="swTip"></div>
  <div class="sw-bottom">
    <button class="sw-act force" id="swForce" type="button"><span class="ring"></span><span class="ic">✦</span><small>พลัง<kbd>F</kbd></small></button>
    <button class="sw-act torp" id="swTorp" type="button"><span class="ic">◆</span><b id="swTorpN">3</b><small>ตอร์ปิโด<kbd>Space</kbd></small></button>
  </div>
  <div class="sw-msg" id="swMsg"></div>
  <div class="sw-crawl" id="swCrawl"></div>
  <div class="sw-talk" id="swTalk"><canvas id="swPortrait" width="168" height="168"></canvas>
    <div class="txt"><div class="who" id="swWho"></div><div class="line" id="swLine"></div></div><span class="tap">แตะเพื่อไปต่อ ▸</span></div>
  <button class="sw-skip" id="swSkip" type="button">ข้าม ⏭</button>
  <div class="sw-medal" id="swMedal"></div>
  <div class="sw-pause" id="swPause"><div class="box"><h2>หยุดชั่วคราว</h2>
    <button id="swResume" type="button">▶ เล่นต่อ</button>
    <button id="swRestart" type="button">↻ เริ่มใหม่ตั้งแต่ภารกิจ 1</button>
    <button id="swQuit" type="button">⌂ จบภารกิจ · บันทึกคะแนน</button>
    <p class="help" id="swHelp"></p></div></div>`;
  if(COARSE) root.classList.add('touch');
  const $=id=>document.getElementById(id);
  cv=$('swCanvas'); ctx=cv.getContext('2d');
  E={score:$('swScore'),mult:$('swMult'),gold:$('swGold'),stage:$('swStage'),boss:$('swBoss'),bossFill:$('swBossFill'),bossName:$('swBossName'),
    lives:$('swLives'),mute:$('swMuteBtn'),pauseBtn:$('swPauseBtn'),force:$('swForce'),ring:document.querySelector('#swForce .ring'),
    tip:$('swTip'),torp:$('swTorp'),torpN:$('swTorpN'),msg:$('swMsg'),crawl:$('swCrawl'),talk:$('swTalk'),portrait:$('swPortrait'),
    who:$('swWho'),line:$('swLine'),skip:$('swSkip'),medal:$('swMedal'),pause:$('swPause'),resume:$('swResume'),
    restart:$('swRestart'),quit:$('swQuit'),help:$('swHelp')};
  E.help.innerHTML=COARSE
    ?'ลากนิ้วที่ไหนก็ได้บนจอเพื่อบังคับยาน · ยานยิงอัตโนมัติ<br>✦ คลื่นพลัง (เมื่อเกจเต็ม) · ◆ ตอร์ปิโดนำวิถี'
    :'เมาส์ / ลูกศร / WASD บังคับยาน · ยิงอัตโนมัติ<br>F = คลื่นพลัง · Space = ตอร์ปิโด · P = หยุด · M = เสียง';
  St.bind(E);
  St.onCue=(fx,skipped)=>{ if(G.run&&fx==='aceStrike') aceStrike(skipped); };
  bindInput();
}

function probeSafe(){
  const d=document.createElement('div');
  d.style.cssText='position:absolute;visibility:hidden;pointer-events:none;'+
    'padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
  root.appendChild(d); const cs=getComputedStyle(d), n=v=>parseFloat(v)||0;
  G.sTop=n(cs.paddingTop); G.sBot=n(cs.paddingBottom); G.sL=n(cs.paddingLeft); G.sR=n(cs.paddingRight); d.remove();
}
/* Short landscape screens (a phone held sideways) play in a rotated world: the world keeps its tall portrait
   shape and is drawn turned 90° clockwise, so the ship sits on the left and the Empire comes from the right.
   World x runs down the screen; world y runs from the right edge (top of the world) to the left edge.
   Gameplay and balance stay exactly as in portrait. */
function resize(){
  if(!root) return; probeSafe();
  const Ws=root.clientWidth||innerWidth, Hs=root.clientHeight||innerHeight, pr=Math.min(2,devicePixelRatio||1);
  const rot=Ws>Hs*1.15&&Hs<560, W=rot?Hs:Ws, H=rot?Ws:Hs;
  Object.assign(G,{W,H,pr,rot,Ws}); cv.width=Math.round(Ws*pr); cv.height=Math.round(Hs*pr);
  root.classList.toggle('land',rot);
  if(rot){ G.BL=G.sTop+46; G.BR=W-Math.max(6,G.sBot); G.PW=G.BR-G.BL; G.CX=(G.BL+G.BR)/2; }   // the top bar covers the world's left edge
  else { G.PW=Math.min(W,760); G.BL=(W-G.PW)/2; G.BR=G.BL+G.PW; G.CX=W/2; }
  G.SC=clamp(Math.min(G.PW/560,H/860),.55,1); G.SV=clamp(H/820,.85,1.15);
  if(rot){ G.top=G.sR+84; G.top2=G.sR+112; G.yMax=H-G.sL-Math.max(60,44*G.SC+34); }   // action buttons stand at the right edge
  else { G.top=G.sTop+64; G.top2=G.sTop+92; G.yMax=H-G.sBot-Math.max(96,70*G.SC+44); }
  G.yMin=Math.max(H*.46,G.yMax-H*.36);
  const p=G.p; if(p){ p.x=clamp(p.x,G.BL+24*G.SC,G.BR-24*G.SC); if(G.ctrl&&p.alive&&p.enter<=0) p.y=clamp(p.y,G.yMin,G.yMax); }
  initStars(); makeVig();
  clearTimeout(bgTimer); bgTimer=setTimeout(()=>{ if(G.run) setTheme(G.theme); },140);
}
function setTheme(i){ G.theme=i; G.bg=SW.art.backdrop(SW.art.THEMES[i],G.W,G.H,Math.min(G.pr,1.5)); }
function makeVig(){
  const W=G.W,H=G.H,c=SW.art.mk(W/2,H/2),g=c.getContext('2d');
  const gr=g.createRadialGradient(W/4,H/4,Math.min(W,H)*.16,W/4,H/4,Math.hypot(W,H)/4);
  gr.addColorStop(0,'rgba(0,0,0,0)'); gr.addColorStop(1,'rgba(0,0,0,.6)'); g.fillStyle=gr; g.fillRect(0,0,W/2,H/2); G.vig=c;
}
function initStars(){
  const n=Math.round(clamp(G.W*G.H/4800,60,420)); G.stars=[];
  for(let i=0;i<n;i++) G.stars.push({x:Math.random()*G.W,y:Math.random()*G.H,z:Math.random(),tw:rand(0,TAU)});
  if(!G.hst.length) for(let i=0;i<170;i++) G.hst.push({a:rand(0,TAU),d:Math.random(),s:rand(.5,1.2)});
}
function makeRocks(){
  const out=[];
  for(let s=0;s<3;s++){
    const R=40,c=SW.art.mk((R*2+4)*2,(R*2+4)*2),g=c.getContext('2d'); g.scale(2,2); g.translate(R+2,R+2);
    const pts=[]; for(let i=0;i<11;i++){ const a=i/11*TAU, r=R*(.76+Math.random()*.24); pts.push(Math.cos(a)*r,Math.sin(a)*r); }
    const path=()=>{ g.beginPath(); g.moveTo(pts[0],pts[1]); for(let i=2;i<pts.length;i+=2) g.lineTo(pts[i],pts[i+1]); g.closePath(); };
    const gr=g.createRadialGradient(-R*.35,-R*.35,R*.1,0,0,R); gr.addColorStop(0,'#a29482'); gr.addColorStop(1,'#3a322b');
    g.fillStyle=gr; path(); g.fill(); g.strokeStyle='#221c17'; g.lineWidth=2; g.stroke();
    g.save(); path(); g.clip();
    for(let k=0;k<8;k++){ const x=rand(-R*.6,R*.6),y=rand(-R*.6,R*.6),r=rand(3,9);
      g.fillStyle='rgba(30,24,20,.45)'; g.beginPath(); g.arc(x,y,r,0,TAU); g.fill();
      g.fillStyle='rgba(255,240,220,.12)'; g.beginPath(); g.arc(x-1,y-1,r*.7,0,TAU); g.fill(); }
    g.restore(); out.push(c);
  }
  return out;
}
function initSprites(color){
  if(SPR&&SPR.color===color) return;
  SPR={color,player:SW.art.player(color),wing:SW.art.player('#ff9a3c'),en:(SPR&&SPR.en)||SW.art.enemies(),rocks:(SPR&&SPR.rocks)||makeRocks()};
}

/* ---------- input ---------- */
function bindInput(){
  addEventListener('keydown',e=>{
    if(!G.run||!root.classList.contains('active')) return;
    const c=e.code;
    if(MOVE.has(c)||c==='Space') e.preventDefault();
    if(MOVE.has(c)){ keys[c]=true; G.mouse=null; return; }
    if(e.repeat) return;
    if(c==='KeyF') useForce();
    else if(c==='Space'||c==='ShiftLeft'||c==='ShiftRight') fireTorp();
    else if(c==='KeyP'||c==='Escape') togglePause();
    else if(c==='KeyM') toggleMute();
  });
  addEventListener('keyup',e=>{ keys[e.code]=false; });
  addEventListener('blur',()=>{ for(const k in keys) keys[k]=false; });
  const wpos=e=>G.rot?{x:e.clientY,y:G.Ws-e.clientX}:{x:e.clientX,y:e.clientY};   // screen point → world point
  cv.addEventListener('pointerdown',e=>{
    if(!G.run) return; AU.init();
    if(e.pointerType==='mouse'){ G.mouse=wpos(e); return; }
    G.drag={id:e.pointerId,x:e.clientX,y:e.clientY}; try{ cv.setPointerCapture(e.pointerId); }catch(_){}
  });
  cv.addEventListener('pointermove',e=>{
    if(!G.run) return;
    if(e.pointerType==='mouse'){ G.mouse=wpos(e); return; }
    const d=G.drag; if(!d||d.id!==e.pointerId) return;
    let dx=(e.clientX-d.x)*1.3, dy=(e.clientY-d.y)*1.3; d.x=e.clientX; d.y=e.clientY;
    if(G.rot){ const t=dx; dx=dy; dy=-t; }
    const p=G.p;
    if(G.ctrl&&!G.paused&&p.alive&&p.enter<=0){ const S=G.SC;
      p.x=clamp(p.x+dx,G.BL+24*S,G.BR-24*S); p.y=clamp(p.y+dy,G.yMin,G.yMax); p.mx+=dx; }
  });
  const endDrag=e=>{ if(G.drag&&G.drag.id===e.pointerId) G.drag=null; };
  cv.addEventListener('pointerup',endDrag); cv.addEventListener('pointercancel',endDrag);
  cv.addEventListener('pointerleave',e=>{ if(e.pointerType==='mouse') G.mouse=null; });
  const act=(el,fn)=>el.addEventListener('pointerdown',e=>{ e.preventDefault(); e.stopPropagation(); AU.init(); if(G.run&&!G.paused) fn(); });
  act(E.force,useForce); act(E.torp,fireTorp);
  E.pauseBtn.onclick=()=>togglePause(); E.mute.onclick=toggleMute;
  E.resume.onclick=()=>togglePause(false);
  E.restart.onclick=()=>{ E.pause.classList.remove('on'); SW.start(Object.assign({},opts,{crawl:false,from:0})); };
  E.quit.onclick=()=>{ E.pause.classList.remove('on'); G.paused=false; AU.pause(false); finish('quit'); };
  document.addEventListener('visibilitychange',()=>{ if(document.hidden&&G.run&&!G.over) togglePause(true); });
  addEventListener('resize',()=>{ if(G.run) resize(); });
}
function togglePause(v){
  if(!G.run||G.over) return;
  const p=v===undefined?!G.paused:v; if(p===G.paused) return;
  G.paused=p; E.pause.classList.toggle('on',p); AU.pause(p); last=performance.now();
}
function toggleMute(){ AU.setMuted(!AU.muted()); E.mute.textContent=AU.muted()?'🔇':'🔊'; }

/* ---------- timing helpers (game-time promises) ---------- */
const wait=s=>new Promise(r=>G.waiters.push({t:G.t+s,r}));
const until=fn=>new Promise(r=>G.waiters.push({fn,r}));
const tween=(obj,key,to,dur,ease=easeIO)=>{
  for(let i=G.tweens.length-1;i>=0;i--){ const w=G.tweens[i]; if(w.obj===obj&&w.key===key){ G.tweens.splice(i,1); w.r(); } }
  return new Promise(r=>G.tweens.push({obj,key,from:obj[key],to,dur,t:0,ease,r}));
};

/* ---------- effects ---------- */
const GLOW={};
function glow(col,r=32){
  const k=col+'|'+r; if(GLOW[k]) return GLOW[k];
  const c=SW.art.mk(r*2,r*2),g=c.getContext('2d'),gr=g.createRadialGradient(r,r,0,r,r,r);
  gr.addColorStop(0,'rgba('+col+',1)'); gr.addColorStop(.22,'rgba('+col+',.6)'); gr.addColorStop(1,'rgba('+col+',0)');
  g.fillStyle=gr; g.fillRect(0,0,r*2,r*2); return GLOW[k]=c;
}
function part(o){
  if(G.parts.length>440) G.parts.shift(); o.t=0;
  if(o.k===1) o.g=glow(o.col,32); else if(o.k===0) o.cs='rgb('+o.col+')';
  G.parts.push(o);
}
function sparks(x,y,n,col,sp=220,life=.5){
  for(let i=0;i<n;i++){ const a=rand(0,TAU),v=rand(.25,1)*sp; part({k:0,x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:rand(.5,1)*life,col,w:rand(1,2.2)}); }
}
function puff(x,y,col,r,life=.25){ part({k:1,x,y,vx:0,vy:0,life,r,col}); }
function explode(x,y,s=1,col='255,170,70'){
  const S=G.SC;
  puff(x,y,'255,240,210',46*s*S,.3+s*.08); puff(x,y,col,30*s*S,.55+s*.1);
  sparks(x,y,(10+s*8)|0,col,200+s*90,.55+s*.12);
  for(let i=0;i<3+s*3;i++){ const a=rand(0,TAU),v=rand(10,60)*s;
    part({k:2,x:x+rand(-8,8)*s,y:y+rand(-8,8)*s,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:rand(.8,1.5),r:rand(8,15)*s*S}); }
  for(let i=0;i<2+s*2;i++){ const a=rand(0,TAU),v=rand(60,200)*(.7+s*.3);
    part({k:3,x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:rand(.6,1.2),w:rand(2,5)*S,a:rand(0,TAU),va:rand(-12,12)}); }
  G.rings.push({x,y,r:4,v:(160+s*80)*S,life:.42+s*.1,t:0,w:2+s,col});
  G.shake=Math.min(22,G.shake+s*2.4); AU.boom(s);
}
function megaBoom(x,y){
  const S=G.SC; G.flash=1; G.flashCol='255,250,235'; G.shake=26; AU.boom(3);
  G.rings.push({x,y,r:10,v:620*S,life:1.6,t:0,w:7,col:'200,240,255',flat:1});
  G.rings.push({x,y,r:10,v:430*S,life:1.3,t:0,w:4,col:'255,190,120'});
  G.rings.push({x,y,r:10,v:260*S,life:1.1,t:0,w:3,col:'255,240,200'});
  sparks(x,y,90,'255,200,120',720,1.4); sparks(x,y,40,'200,230,255',520,1.1);
  for(let i=0;i<12;i++) explode(x+rand(-1,1)*90*S,y+rand(-1,1)*70*S,rand(1,2.2));
}
function text(x,y,s,col='255,230,120',big){ G.texts.push({x,y,s,col,t:0,life:1.1,big}); }
function tip(s,dur=4.5){ E.tip.textContent=s; E.tip.classList.add('on'); G.tipT=dur; }
const later=(s,fn)=>G.waiters.push({t:G.t+s,r:fn});
const COMMS={
  hurt:['BX-7: บี๊บ-บู๊ป! [ตัวถังเสียหาย!]','ผู้บัญชาการ: ถอยออกมาก่อน! ระวังให้ดี!','BX-7: วี้ด! [ระบบสำรองทำงานแล้ว]'],
  power:['BX-7: บี๊บ! [ติดตั้งอุปกรณ์เรียบร้อย]','BX-7: วู้ป-วู้ป! [พลังงานเพิ่มขึ้น!]'],
  chain:['ไวเปอร์: ยิงสวย!','ผู้บัญชาการ: ยอดเยี่ยม! รักษาจังหวะไว้!','ไวเปอร์: นายนี่มันตัวจริง!'],
};
function comms(k,p=1){ if(G.tipT>0||Math.random()>p) return; const a=COMMS[k]; tip(a[(Math.random()*a.length)|0],2.6); }

/* ---------- scoring & HUD ---------- */
function addPts(n,x,y){ const v=Math.round(n*G.mult/10)*10; G.score+=v; if(x!=null&&n>=400) text(x,y,'+'+v.toLocaleString()); return v; }
function chainUp(){
  G.kills++; G.chain++; const m=Math.min(3,1+Math.floor(G.chain/6)*.5);
  if(m>G.mult){ text(G.p.x,G.p.y-56*G.SC,'คอมโบ ×'+m,'255,216,74',1); if(G.wing) comms('chain',.5); }
  G.mult=m;
}
function hset(k,v,fn){ if(hudC[k]!==v){ hudC[k]=v; fn(v); } }
function hud(){
  hset('score',G.score,v=>E.score.textContent=v.toLocaleString());
  hset('mult',G.mult,v=>E.mult.textContent=v>1?'×'+v:'');
  hset('force',Math.round(G.force*100),v=>{ E.ring.style.setProperty('--f',v+'%'); E.force.classList.toggle('ready',v>=100); });
  hset('torp',G.torps,v=>{ E.torpN.textContent=v; E.torp.classList.toggle('empty',v<=0); });
  hset('lives',G.lives,v=>{ E.lives.innerHTML=v>3?'<i></i><span>×'+v+'</span>':'<i></i>'.repeat(clamp(v,0,3)); });
  const b=G.bar;
  hset('bar',b?Math.ceil(b.f*200)/2:-1,v=>{ E.boss.classList.toggle('on',v>=0); root.classList.toggle('boss',v>=0); if(v>=0) E.bossFill.style.width=v+'%'; });
  hset('bname',b?b.n:'',v=>E.bossName.textContent=v);
  hset('gold',(G.eggOpen?'o':'')+G.goldN,()=>{ const n=G.goldN;
    E.gold.textContent=G.eggOpen?'★ ภารกิจลับเปิดแล้ว!'+(n>GOLD_N?' · '+(n-GOLD_N)+'/'+GOLD_N:''):n?'★ '+n+'/'+GOLD_N:''; });
}

/* ---------- player ---------- */
function updatePlayer(dt,rdt){
  const p=G.p,S=G.SC;
  if(p.inv>0) p.inv-=rdt;
  if(p.rapid>0) p.rapid-=dt; if(p.spread>0) p.spread-=dt; if(G.forceMode>0) G.forceMode-=dt;
  let vx=p.mx/Math.max(rdt,.001); p.mx=0;
  if(!p.alive) return;
  if(p.enter>0){ p.enter-=rdt; p.y=lerp(p.y,G.yMax,Math.min(1,rdt*6)); vx=0; }
  else if(G.ctrl){
    let ax=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0), ay=(keys.ArrowDown||keys.KeyS?1:0)-(keys.ArrowUp||keys.KeyW?1:0);
    if(G.rot){ const t=ax; ax=ay; ay=-t; }
    if(ax||ay){ const sp=480*Math.max(.8,S), n=Math.hypot(ax,ay); p.x+=ax/n*sp*rdt; p.y+=ay/n*sp*rdt; vx=ax/n*sp; }
    else if(G.mouse){ const dx=G.mouse.x-p.x, dy=clamp(G.mouse.y,G.yMin,G.yMax)-p.y, d=Math.hypot(dx,dy), st=Math.min(d,1000*rdt);
      if(d>.5){ p.x+=dx/d*st; p.y+=dy/d*st; vx=dx/d*st/Math.max(rdt,.001); } }
    p.x=clamp(p.x,G.BL+24*S,G.BR-24*S); p.y=clamp(p.y,G.yMin,G.yMax);
  }
  if(G.armed&&p.enter<=0){ p.cool-=dt; if(p.cool<=0) fireLaser(); }
  p.bank=lerp(p.bank,clamp(vx/800,-1,1),Math.min(1,rdt*10));
  if(p.show&&Math.random()<.45) part({k:1,x:p.x+rand(-1,1)*9*S,y:p.y+27*S,vx:rand(-10,10),vy:rand(130,210),life:.16,r:6*S,col:'110,160,255'});
}
function fireLaser(){
  const p=G.p,S=G.SC,fm=G.forceMode>0,sq=1-Math.abs(p.bank)*.28,dmg=fm?2:1;
  p.cool=p.rapid>0?.075:.13; p.side=-p.side;
  const off=p.side*31*S*sq, x=p.x+off, y=p.y-27*S, D=clamp(p.y-G.H*.3,160,520);   // bolts converge D px ahead
  G.shots.push({x,y,vx:-off*950/D,vy:-950,dmg,fm});
  if(p.spread>0&&p.side>0) for(const a of [-.22,.22]) G.shots.push({x:p.x,y:p.y-38*S,vx:Math.sin(a)*930,vy:-Math.cos(a)*930,dmg,fm});
  puff(x,y-4*S,fm?'170,220,255':'255,90,80',11*S,.07); AU.laser();
}
function fireTorp(){
  const p=G.p; if(!G.armed||!p.alive||p.enter>0) return;
  if(G.torps<=0){ AU.armor(); tip('ตอร์ปิโดหมด! เก็บไอเทม ◆ เพื่อเติม',2.4); return; }
  G.torps--; G.tps.push({x:p.x,y:p.y-30*G.SC,a:-Math.PI/2,sp:160,t:0,tg:null}); AU.torpedo();
}
function pickTarget(x,y){
  let best=null,bd=1e9;
  const c=(o,b=0)=>{ if(!o||o.dead||o.hp<=0||o.locked) return; const d=Math.hypot(o.x-x,o.y-y)-b; if(d<bd){ bd=d; best=o; } };
  if(G.boss&&G.boss.state==='fight') for(const q of G.boss.parts) c(q,q.key?420:140);
  c(G.ace,320);
  for(const e of G.enemies) if(e.y>-20) c(e,e.type==='b'?50:0);
  for(const r of G.rocks) c(r,-120);
  return best;
}
function updateTorps(dt){
  for(const t of G.tps){
    t.t+=dt;
    if(!t.tg||t.tg.dead||t.tg.hp<=0||t.tg.locked) t.tg=pickTarget(t.x,t.y);
    if(t.tg&&t.t>.12){ let d=Math.atan2(t.tg.y-t.y,t.tg.x-t.x)-t.a; d=Math.atan2(Math.sin(d),Math.cos(d)); t.a+=clamp(d,-5*dt,5*dt); }
    t.sp=Math.min(680,t.sp+950*dt); t.x+=Math.cos(t.a)*t.sp*dt; t.y+=Math.sin(t.a)*t.sp*dt;
    part({k:1,x:t.x-Math.cos(t.a)*7,y:t.y-Math.sin(t.a)*7,vx:rand(-25,25),vy:rand(-25,25),life:.3,r:8*G.SC,col:'255,110,120'});
    if(t.t>4||t.y<-80||t.y>G.H+80||t.x<-80||t.x>G.W+80) t.dead=true;
  }
}
function addForce(v){
  if(G.force>=1) return; G.force=Math.min(1,G.force+v);
  if(G.force>=1){ AU.power(); if(!G.forceTip){ G.forceTip=true; tip(COARSE?'พลังเต็มแล้ว! แตะปุ่ม ✦ เพื่อปล่อยคลื่นพลัง':'พลังเต็มแล้ว! กด F เพื่อปล่อยคลื่นพลัง',4.5); } }
}
function useForce(){
  const p=G.p; if(!G.armed||!p.alive||p.enter>0) return;
  if(G.force<1){ AU.armor(); return; }
  G.force=0; G.forceMode=6; AU.force(); G.slowT=.55;
  const fin=G.forceFinal;   // the finale's Force wave reaches the whole screen; normally it is a close-range shockwave
  G.rings.push({x:p.x,y:p.y,r:12,v:fin?1500:1050*G.SC,life:fin?1:.6,t:0,w:10,col:'170,215,255',force:1,hit:new Set()});
  G.flash=.5; G.flashCol='190,225,255';
  for(const s of G.eshots) puff(s.x,s.y,'170,215,255',10*G.SC,.3);
  G.eshots.length=0;
}
function forceHits(r){
  const inR=o=>o&&!o.dead&&o.hp>0&&!r.hit.has(o)&&Math.hypot(o.x-r.x,o.y-r.y)<r.r;
  for(const e of G.enemies) if(inR(e)){ r.hit.add(e); damageEnemy(e,3); }
  for(const k of G.rocks) if(inR(k)){ r.hit.add(k); damageRock(k,6); }
  if(inR(G.ace)){ r.hit.add(G.ace); damageAce(9); }
  if(G.boss) for(const q of G.boss.parts) if(inR(q)){ r.hit.add(q); damagePart(q,G.forceFinal&&q.kind==='vent'?9999:24); }
}
function hurtPlayer(){
  const p=G.p; if(!p.alive||p.inv>0||!G.armed||p.enter>0) return;
  if(p.shield>0){
    p.shield=0; p.inv=1.2; AU.shield(); G.shake+=5;
    G.rings.push({x:p.x,y:p.y,r:30*G.SC,v:260,life:.45,t:0,w:4,col:'120,200,255'}); sparks(p.x,p.y,18,'140,210,255',260,.5); return;
  }
  G.lives--; G.chain=0; G.mult=1; G.hitStage=true; AU.hurt();
  explode(p.x,p.y,2,'255,150,80'); p.alive=false; p.show=false; G.flash=.45; G.flashCol='255,70,50';
  if(G.lives<=0) gameOver(); else { respawn(); comms('hurt'); }
}
async function respawn(){
  const sid=G.sid; await wait(1.2); if(sid!==G.sid||G.dead||G.over) return;
  Object.assign(G.p,{x:G.CX,y:G.H+60*G.SC,alive:true,show:true,inv:3.2,enter:.9,rapid:0,spread:0});
  G.eshots.length=0;
}
async function gameOver(){
  const sid=G.sid; G.dead=true; G.armed=false; G.slowTo=.3; G.slowT=1.4; AU.music('off');
  St.banner('ยานถูกทำลาย','แต่ตำนานของ '+(opts.name||'คุณ')+' จะไม่มีวันถูกลืม','warn');
  await wait(.9); if(sid!==G.sid) return; finish('lose');
}

/* ---------- power-ups ---------- */
function dropPU(x,y,forced){
  if(!forced&&Math.random()>.085) return;
  const r=Math.random(); let k=r<.24?'rapid':r<.46?'spread':r<.63?'shield':r<.8?'torp':r<.95?'force':'life';
  if(k==='life'&&G.lives>=5) k='shield';
  G.pups.push({x,y,k,t:0,vy:75});
}
function updatePUs(dt){
  const p=G.p,S=G.SC;
  for(const u of G.pups){
    u.t+=dt; u.y+=u.vy*dt; u.x+=Math.sin(u.t*3)*22*dt;
    if(p.alive&&Math.hypot(u.x-p.x,u.y-p.y)<30*S+14){ u.dead=true; collect(u); }
    else if(u.y>G.H+30) u.dead=true;
  }
}
function collect(u){
  const p=G.p,d=PU[u.k]; AU.power(); text(p.x,p.y-44*G.SC,d.th,d.c,1); sparks(u.x,u.y,12,d.c,180,.4);
  if(u.k==='rapid') p.rapid=10; else if(u.k==='spread') p.spread=10; else if(u.k==='shield') p.shield=1;
  else if(u.k==='torp') G.torps=Math.min(6,G.torps+1); else if(u.k==='force') addForce(.35); else G.lives=Math.min(5,G.lives+1);
  addPts(50); comms('power',.35);
}

/* ---------- wingman (Viper) ---------- */
function makeWing(){ const S=G.SC; G.wing={x:G.CX-80*S,y:G.H+150*S,side:-1,cool:1,bank:0,hold:true,dying:false,t:0,vx:0,vy:0,spin:0}; }
function updateWing(dt){
  const w=G.wing; if(!w) return; const p=G.p,S=G.SC;
  if(w.dying){
    w.t+=dt; w.spin+=dt*(5+w.t*6); w.vy+=dt*70; w.x+=w.vx*dt; w.y+=w.vy*dt;
    part({k:2,x:w.x,y:w.y,vx:rand(-15,15),vy:rand(-40,-10),life:rand(.7,1.2),r:rand(6,11)*S});
    if(Math.random()<.5) puff(w.x+rand(-6,6)*S,w.y+rand(-6,6)*S,'255,150,60',14*S,.18);
    if(w.t>1.6){ explode(w.x,w.y,2.4); G.wing=null; }
    return;
  }
  if(w.hold) return;
  if(p.x-G.BL<100*S) w.side=1; else if(G.BR-p.x<100*S) w.side=-1;
  const tx=clamp(p.x+w.side*80*S,G.BL+24*S,G.BR-24*S), ty=Math.min(G.yMax+18*S,(p.alive?p.y:G.yMax)+28*S);
  const ox=w.x,k=Math.min(1,dt*3); w.x=lerp(w.x,tx,k); w.y=lerp(w.y,ty,k);
  w.bank=lerp(w.bank,clamp((w.x-ox)/Math.max(dt,.001)/700,-1,1),Math.min(1,dt*8));
  if(G.armed){ w.cool-=dt; if(w.cool<=0){ w.cool=rand(.32,.55); w.sd=-(w.sd||1);
    G.shots.push({x:w.x+w.sd*25*S*.8,y:w.y-22*S*.8,vx:0,vy:-930,dmg:1}); } }
}
/* ---------- imperial fighters ---------- */
const eScale=e=>G.SC*(e.type==='b'?.86:.8);
const eRad=e=>SPR.en[e.type].w*.44*eScale(e);
function spawnFormation(st){
  const S=G.SC, rows=st.rows, cols=Math.max(...rows.map(r=>r.length));
  const gx=Math.min(56*S,(G.PW-30*S)/cols), gy=44*S;
  G.form={st,gx,gy,cols,rows:rows.length,ph:0,cx:G.CX,fy:0,breath:0,total:0};
  rows.forEach((row,ri)=>{ const off=(cols-row.length)/2;
    [...row].forEach((ch,ci)=>{ G.enemies.push({type:ch,hp:HP[ch],col:ci+off,row:ri,state:'enter',t:-(ri*.3+ci*.07)-.3,
      x:-999,y:-999,sx:0,sy:0,hitT:0,side:ci<row.length/2?-1:1,rot:0}); G.form.total++; }); });
}
function slot(e){
  const F=G.form,S=G.SC,br=1+Math.sin(F.breath)*.035;
  return [F.cx+(e.col-(F.cols-1)/2)*F.gx*br, G.top+26*S+F.fy+e.row*F.gy*br];
}
function updateEnemies(dt){
  const F=G.form,S=G.SC;
  if(F){
    let n=0; for(const e of G.enemies) if(!e.solo) n++;
    const acc=1+(1-n/Math.max(1,F.total))*1.6;
    F.ph+=dt*F.st.speed/40*acc; F.breath+=dt*2.2;
    F.cx=G.CX+Math.sin(F.ph)*Math.max(0,(G.PW-F.cols*F.gx)/2-10*S);
    F.fy=Math.min(F.fy+dt*2.4*acc,Math.max(0,G.H*.42-(G.top+26*S+(F.rows-1)*F.gy)));
    if(G.armed){
      G.fireT-=dt; if(G.fireT<=0){ G.fireT=rand(.3,.9)/F.st.fire; formationShot(); }
      if(F.st.dive){ G.diveT-=dt; if(G.diveT<=0){ G.diveT=rand(2.2,4.4)/F.st.dive; startDive(); if(G.stage>=4&&Math.random()<.45) startDive(); } }
    }
  }
  for(const e of G.enemies){
    e.hitT=Math.max(0,e.hitT-dt);
    if(e.state==='enter'){
      if(!F){ beginDive(e,true); continue; }
      e.t+=dt; if(e.t<0) continue;
      const [tx,ty]=slot(e);
      if(e.x===-999){ e.sx=tx+e.side*rand(70,150)*S; e.sy=-40*S-rand(0,70); }
      const k=Math.min(1,e.t/1.15), q=easeOut(k);
      e.x=lerp(e.sx,tx,q)-Math.sin(k*Math.PI)*e.side*55*S; e.y=lerp(e.sy,ty,q); e.rot=(1-k)*e.side*.5;
      if(k>=1){ e.state='form'; e.rot=0; }
    } else if(e.state==='form'){ const [tx,ty]=slot(e); e.x=tx; e.y=ty; }
    else updateDive(e,dt);
  }
}
function formationShot(){
  const c=G.enemies.filter(e=>e.state==='form'); if(!c.length) return;
  const p=G.p; c.sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x));
  const e=c[(Math.random()*Math.min(5,c.length))|0];
  if(e.type==='b') for(const d of [-.28,0,.28]) aimedShot(e.x,e.y+12*G.SC,230,2,d,.3);
  else aimedShot(e.x,e.y+10*G.SC,280,0,0,.45);
}
function aimedShot(x,y,sp,c=0,da=0,maxA=.5){
  const p=G.p; let a=p.alive?Math.atan2(p.y-y,p.x-x):Math.PI/2;
  a=Math.PI/2+clamp(a-Math.PI/2,-maxA,maxA)+da;
  G.eshots.push({x,y,vx:Math.cos(a)*sp*G.SV,vy:Math.sin(a)*sp*G.SV,c}); AU.elaser();
  puff(x,y,c===1?'255,80,80':'90,255,120',9*G.SC,.1);
}
function startDive(){
  const c=G.enemies.filter(e=>e.state==='form'); if(!c.length) return;
  const pref=c.filter(e=>e.type==='i'), pool=pref.length&&Math.random()<.7?pref:c;
  beginDive(pool[(Math.random()*pool.length)|0]);
}
function beginDive(e,solo){
  const S=G.SC; e.state='dive'; e.dt=0; e.vx=e.side*rand(80,140)*S; e.vy=-rand(60,110)*S;
  e.shots=e.type==='i'?2:1; e.weave=rand(0,TAU); e.solo=!!solo;
}
function updateDive(e,dt){
  const S=G.SC,p=G.p; e.dt+=dt;
  if(e.dt<.55){ e.vy+=260*S*dt; e.vx*=1-dt*.8; }
  else { const tx=p.alive?p.x:G.CX; e.vx+=clamp((tx-e.x)*2.2,-420,420)*S*dt; e.vx*=1-dt*.9;
    e.vy=Math.min(e.vy+420*S*dt,(e.type==='i'?380:300)*G.SV); }
  e.x+=e.vx*dt+(e.dt>.55?Math.sin(e.dt*5+e.weave)*60*S*dt:0); e.y+=e.vy*dt; e.rot=clamp(e.vx/600,-.5,.5);
  if(G.armed&&e.shots>0&&e.dt>.7&&e.y<p.y-140*S&&Math.random()<dt*2.4){ e.shots--; aimedShot(e.x,e.y+10*S,300,0); }
  if(e.y>G.H+40){ if(e.solo||!G.form){ e.dead=true; e.gone=true; } else { e.state='enter'; e.t=-rand(.2,1); e.x=-999; e.rot=0; } }
}
function launchFighter(x,y,side){
  const e={type:Math.random()<.5?'f':'i',hp:1,col:0,row:0,x,y,hitT:0,side,rot:0};
  beginDive(e,true); e.vy=rand(40,90)*G.SC; e.vx=side*rand(60,120)*G.SC; G.enemies.push(e);
}
function damageEnemy(e,d){
  if(e.dead) return; e.hp-=d; e.hitT=.08;
  if(e.hp>0){ AU.hit(); return; }
  e.dead=true; explode(e.x,e.y,e.type==='b'?1.3:1); chainUp();
  addPts(PTS[e.type]*(e.state==='dive'?1.5:1),e.x,e.y); addForce(e.type==='b'?.075:.045); dropPU(e.x,e.y);
}

/* ---------- the ace ---------- */
function spawnAce(){
  const S=G.SC; G.aceDue=false;
  G.ace={x:G.BL-50*S,y:G.top+90*S,hp:46,max:46,tx:G.CX,ty:G.top+110*S,t:0,next:1.2,cool:2,burst:0,hitT:0,bank:0,n:'เอซ "เหยี่ยวทมิฬ"'};
  AU.alarm(); St.banner('WARNING','เอซแห่งจักรวรรดิกลับมาแล้ว!','warn');
}
function updateAce(dt){
  const a=G.ace; if(!a) return; const S=G.SC; a.t+=dt; a.hitT=Math.max(0,a.hitT-dt);
  if(a.t>a.next){ a.next=a.t+rand(1.1,2.2); a.tx=rand(G.BL+40*S,G.BR-40*S); a.ty=rand(G.top+50*S,G.H*.42); }
  const ox=a.x,k=Math.min(1,dt*2.4); a.x=lerp(a.x,a.tx,k); a.y=lerp(a.y,a.ty,k);
  a.bank=lerp(a.bank,clamp((a.x-ox)/Math.max(dt,.001)/500,-1,1),Math.min(1,dt*6));
  if(Math.random()<.5) part({k:1,x:a.x+rand(-4,4)*S,y:a.y-16*S,vx:0,vy:-120,life:.15,r:6*S,col:'255,90,80'});
  if(G.armed){ a.cool-=dt; if(a.cool<=0){ if(a.burst<=0) a.burst=a.hp<a.max/2?5:3; a.burst--;
    a.cool=a.burst>0?.13:rand(.9,1.6); aimedShot(a.x,a.y+14*S,340,1,0,.7); } }
  G.bar={n:a.n,f:a.hp/a.max};
}
function damageAce(d){
  const a=G.ace; if(!a||a.dead) return; a.hp-=d; a.hitT=.08; AU.hit();
  if(a.hp<=0){ a.dead=true; G.ace=null; explode(a.x,a.y,2.6,'255,120,90'); sparks(a.x,a.y,30,'255,90,80',420,.9);
    chainUp(); addPts(5000,a.x,a.y); addForce(.3); dropPU(a.x-14,a.y,1); dropPU(a.x+14,a.y,1);
    St.banner('ยิงตก!','เพื่อไวเปอร์!','clear'); }
}

/* ---------- golden comets (easter egg) ---------- */
function updateGold(dt){
  const S=G.SC;
  if(G.goldLeft>0&&G.armed&&G.ctrl&&!(G.curSt&&G.curSt.egg)){   // a backlog from a mission that ended early comes faster
    G.goldT-=dt; if(G.goldT<=0){ G.goldLeft--; G.goldT=G.goldLeft>=4?rand(2.6,3.4):rand(4.2,5.6); spawnGold(); } }
  for(const c of G.gold){
    c.t+=dt; c.x+=c.vx*dt; c.y=c.y0+Math.sin(c.t*2.6)*16*S;
    if(Math.random()<.8) part({k:1,x:c.x-Math.sign(c.vx)*9*S,y:c.y,vx:-c.vx*.2,vy:rand(-10,10),life:.4,r:7*S,col:'255,205,90'});
    if((c.vx>0&&c.x>G.BR+40)||(c.vx<0&&c.x<G.BL-40)) c.dead=true;
  }
  if(G.gold.some(c=>c.dead)) G.gold=G.gold.filter(c=>!c.dead);
}
function spawnGold(){
  const S=G.SC, side=Math.random()<.5?-1:1;
  G.goldSeen++; G.gold.push({x:side<0?G.BL-30:G.BR+30,y0:rand(G.H*.3,G.H*.46),y:0,vx:-side*rand(150,185)*Math.max(.8,S),t:0});
  if(!G.goldHint){ G.goldHint=true; AU.droid(5); tip('BX-7: บี๊บ?! [ดาวหางทองคำ! ทั้งเกมจะผ่านมา 22 ดวง ตำนานเล่าว่าใครยิงได้ครบ '+GOLD_N+' ดวง จะพบเส้นทางลับ...]',7); }
}
function grabGold(c){
  const S=G.SC; c.dead=true; G.goldN++; AU.gold(); addPts(250); if(opts.onGold) opts.onGold(G.goldN);
  sparks(c.x,c.y,16,'255,215,100',260,.6); puff(c.x,c.y,'255,235,160',30*S,.3);
  if(G.eggOpen){ text(c.x,c.y,'★ รอบถัดไป '+(G.goldN-GOLD_N)+'/'+GOLD_N,'255,215,90',1); return; }   // already open: counts toward the next route
  if(G.goldN<GOLD_N){ text(c.x,c.y,'★ '+G.goldN+'/'+GOLD_N,'255,215,90',1); return; }
  G.eggOpen=true; AU.fanfare();
  text(c.x,c.y,'★ ครบ '+GOLD_N+' ดวง!','255,215,90',1);
  St.banner('เส้นทางลับเปิดแล้ว!','ภารกิจลับ 11 รออยู่หลังจบภารกิจนี้','clear');
}
function drawGold(){
  const S=G.SC;
  for(const c of G.gold){
    addGlow('255,200,80',c.x,c.y,34*S,.85); addGlow('255,250,220',c.x,c.y,12*S,1);
    ctx.save(); ctx.translate(c.x,c.y); ctx.rotate(c.t*3); ctx.fillStyle='#ffe9a8'; ctx.beginPath();
    for(let i=0;i<10;i++){ const r=(i%2?5:12)*S, a=i/10*TAU-Math.PI/2; ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r); }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
}

/* ---------- asteroids ---------- */
function spawnRock(){
  const S=G.SC, big=Math.random()<.55, r=(big?rand(26,34):rand(13,18))*S;
  G.rocks.push({cls:'r',x:rand(G.BL+r,G.BR-r),y:-r-10,vx:rand(-35,35),vy:rand(50,90)*G.SV,r,hp:big?4:1,big,a:rand(0,TAU),va:rand(-1.2,1.2),s:(Math.random()*3)|0});
}
function updateRocks(dt){
  const st=G.curSt;
  if(st&&st.rocks&&G.armed){ G.rockT-=dt; if(G.rockT<=0){ G.rockT=rand(1.4,2.6); spawnRock(); } }
  for(const r of G.rocks){ r.x+=r.vx*dt; r.y+=r.vy*dt; r.a+=r.va*dt; if(r.y>G.H+r.r+20) r.dead=true; }
}
function damageRock(r,d){
  if(r.dead) return; r.hp-=d;
  if(r.hp>0){ AU.hit(); sparks(r.x,r.y+r.r*.6,3,'255,220,180',120,.25); return; }
  r.dead=true; explode(r.x,r.y,r.big?1.2:.7,'230,190,150'); addPts(r.big?60:30); addForce(.02);
  if(r.big) for(const s of [-1,1]) G.rocks.push({cls:'r',x:r.x+s*r.r*.4,y:r.y,vx:r.vx+s*rand(50,90),vy:r.vy*rand(.9,1.2),r:r.r*.5,hp:1,big:false,a:rand(0,TAU),va:rand(-2,2),s:(Math.random()*3)|0});
  dropPU(r.x,r.y);
}

/* ---------- projectiles & collisions ---------- */
function updateShots(dt){ for(const s of G.shots){ s.x+=s.vx*dt; s.y+=s.vy*dt; if(s.y<-40||s.x<-20||s.x>G.W+20) s.dead=true; } }
function updateEShots(dt){
  for(const s of G.eshots){ s.x+=s.vx*dt; s.y+=s.vy*dt; if(s.life!=null&&(s.life-=dt)<=0) s.dead=true;
    if(s.y>G.H+30||s.y<-60||s.x<-30||s.x>G.W+30) s.dead=true; }
}
const hit=(x,y,cx,cy,r)=>{ const dx=x-cx,dy=y-cy; return dx*dx+dy*dy<r*r; };
function collisions(){
  const S=G.SC,p=G.p;
  for(const s of G.shots){
    if(s.dead) continue;
    for(const c of G.gold) if(!c.dead&&hit(s.x,s.y,c.x,c.y,16*S)){ s.dead=true; grabGold(c); break; }
    if(s.dead) continue;
    for(const r of G.rocks) if(!r.dead&&hit(s.x,s.y,r.x,r.y,r.r)){ s.dead=true; damageRock(r,s.dmg); break; }
    if(s.dead) continue;
    for(const e of G.enemies) if(!e.dead&&e.y>-10&&hit(s.x,s.y,e.x,e.y,eRad(e))){ s.dead=true; damageEnemy(e,s.dmg); sparks(s.x,s.y,2,'255,200,150',90,.2); break; }
    if(s.dead) continue;
    const a=G.ace; if(a&&hit(s.x,s.y,a.x,a.y,24*S)){ s.dead=true; damageAce(s.dmg); continue; }
    if(G.boss) bossShot(s);
  }
  for(const t of G.tps){
    if(t.dead) continue; let tg=null;
    for(const e of G.enemies) if(!e.dead&&e.y>-10&&hit(t.x,t.y,e.x,e.y,eRad(e)+6*S)){ tg=e; break; }
    if(!tg) for(const r of G.rocks) if(!r.dead&&hit(t.x,t.y,r.x,r.y,r.r+4)){ tg=r; break; }
    if(!tg&&G.ace&&hit(t.x,t.y,G.ace.x,G.ace.y,28*S)) tg=G.ace;
    if(!tg&&G.boss) tg=bossTorpHit(t);
    if(tg) torpBlast(t,tg);
  }
  for(const s of G.eshots){ if(s.dead||s.cine) continue;
    for(const r of G.rocks) if(!r.dead&&hit(s.x,s.y,r.x,r.y,r.r)){ s.dead=true; sparks(s.x,s.y,4,'120,255,140',110,.25); break; } }
  if(!p.alive||!G.armed||p.inv>0||p.enter>0) return;
  const pr=(p.shield>0?30:8)*S, py=p.y-(p.shield>0?0:3*S);
  for(const s of G.eshots) if(!s.dead&&!s.cine&&hit(s.x,s.y,p.x,py,pr+(s.c===2?4:2.5)*S)){ s.dead=true; hurtPlayer(); if(!p.alive||p.inv>0) return; }
  for(const e of G.enemies) if(!e.dead&&hit(e.x,e.y,p.x,p.y,eRad(e)+14*S)){ damageEnemy(e,99); hurtPlayer(); return; }
  for(const r of G.rocks) if(!r.dead&&hit(r.x,r.y,p.x,p.y,r.r+13*S)){ damageRock(r,99); hurtPlayer(); return; }
  if(G.ace&&hit(G.ace.x,G.ace.y,p.x,p.y,34*S)) hurtPlayer();
}
function torpBlast(t,tg){
  const S=G.SC; t.dead=true; explode(t.x,t.y,1.6,'255,120,120');
  if(tg.cls==='q') damagePart(tg,G.forceFinal&&tg.kind==='vent'?42:14);
  else if(tg.cls==='r') damageRock(tg,14);
  else if(tg===G.ace) damageAce(14);
  else damageEnemy(tg,14);
  for(const e of G.enemies) if(!e.dead&&hit(e.x,e.y,t.x,t.y,75*S)) damageEnemy(e,3);
  for(const r of G.rocks) if(!r.dead&&hit(r.x,r.y,t.x,t.y,60*S)) damageRock(r,2);
}
function sweep(){ for(const k of ['shots','eshots','tps','enemies','rocks','pups']) if(G[k].some(o=>o.dead)) G[k]=G[k].filter(o=>!o.dead); }
/* ---------- boss parts (shared) ---------- */
function bossShot(s){
  const B=G.boss; if(!B||B.state!=='fight') return; const k=B.ds||B.k;
  for(const q of B.parts){ if(q.hp<=0) continue; if(hit(s.x,s.y,q.x,q.y,q.r*k+4)){ s.dead=true; damagePart(q,s.dmg); return; } }
}
function bossTorpHit(t){ const B=G.boss; if(!B||B.state!=='fight') return null; const k=B.ds||B.k;
  for(const q of B.parts) if(q.hp>0&&hit(t.x,t.y,q.x,q.y,q.r*k+10)) return q; return null; }
function damagePart(q,d){
  const B=G.boss; if(!B||q.hp<=0||B.state!=='fight') return;
  if(q.locked){ q.sh=.25; AU.armor(); sparks(q.x,q.y+q.r*.5,2,'150,230,255',100,.2); return; }
  q.hp-=d; q.hitT=.08; AU.hit();
  if(q.hp<=0){ q.hp=0; explode(q.x,q.y,q.key?1.8:1.4); chainUp(); addForce(q.key?.2:.1);
    addPts(q.kind==='turret'?(B.type==='station'?400:500):q.kind==='dome'?800:3000,q.x,q.y);
    if(q.kind!=='core'&&q.kind!=='vent') dropPU(q.x,q.y,1); }
}
function partFx(q,dt,S){
  q.hitT=Math.max(0,q.hitT-dt); q.sh=Math.max(0,q.sh-dt);
  if(q.hp<=0&&Math.random()<dt*6) part({k:2,x:q.x,y:q.y,vx:rand(-10,10),vy:rand(-30,-8),life:1,r:7*S});
}
function prepParts(parts){ for(const q of parts){ q.cls='q'; q.max=q.hp; q.cool=rand(1.2,2.8); q.hitT=0; q.sh=0; q.x=-999; q.y=-999; } return parts; }

/* ---------- boss 1: star destroyer ---------- */
function makeDestroyer(){
  const parts=prepParts([
    {kind:'turret',dx:-96,dy:-34,r:13,hp:16},{kind:'turret',dx:96,dy:-34,r:13,hp:16},
    {kind:'turret',dx:-48,dy:44,r:12,hp:16},{kind:'turret',dx:48,dy:44,r:12,hp:16},
    {kind:'dome',dx:-26,dy:-146,r:12,hp:28,key:1},{kind:'dome',dx:26,dy:-146,r:12,hp:28,key:1},
    {kind:'core',dx:0,dy:-124,r:18,hp:90,key:1,locked:true},
  ]);
  const ds=clamp(Math.min(G.PW*.92/380,G.H*.52/310),.55,1.05);
  return {type:'destroyer',spr:SW.art.destroyer(),parts,ds,x:G.CX,y:-170*ds,y0:-170*ds,t:0,state:'in',hang:6,n:'เรือพิฆาต "ทัณฑกร"'};
}
function randInHull(B){ let u=Math.random(),v=Math.random(); if(u+v>1){ u=1-u; v=1-v; }
  return [B.x+(-180+u*360+v*180)*B.ds*.9, B.y+(-118+v*264)*B.ds*.9]; }
function updateDestroyer(B,dt){
  const S=G.SC, ds=B.ds=clamp(Math.min(G.PW*.92/380,G.H*.52/310),.55,1.05), by=G.top2+160*ds; B.t+=dt;
  const core=B.parts[6];
  if(B.state==='in'){ const k=Math.min(1,B.t/4.5); B.x=G.CX; B.y=lerp(B.y0,by,easeOut(k)); if(k>=1){ B.state='fight'; B.t=0; } }
  else if(B.state==='fight'){
    B.x=G.CX+Math.sin(B.t*.32)*G.PW*.06; B.y=by+Math.sin(B.t*.55)*6*S;
    if(G.armed){
      for(const q of B.parts) if(q.kind==='turret'&&q.hp>0){ q.cool-=dt; if(q.cool<=0){ q.cool=rand(1.5,2.5);
        aimedShot(q.x,q.y+6*S,250,2,0,.8); if(q.dy>0) later(.16,()=>{ if(q.hp>0&&G.boss===B&&G.armed) aimedShot(q.x,q.y+6*S,250,2,0,.8); }); } }
      B.hang-=dt; if(B.hang<=0){ B.hang=7.5; AU.droid(2); for(const s of [-1,1]) launchFighter(B.x+s*22*ds,B.y+70*ds,s); }
    }
    if(core.locked&&!B.parts.some(q=>q.kind==='dome'&&q.hp>0)){ core.locked=false; AU.droid(6);
      tip('โดมเกราะพังแล้ว! ยิงสะพานบังคับการตรงกลางได้เลย',4.5); St.banner('','โล่สะพานบังคับการล่มแล้ว!',''); }
    if(core.hp<=0){ B.state='dying'; B.t=0; G.eshots.length=0; AU.music('off'); for(const e of G.enemies) damageEnemy(e,99); }
  } else if(B.state==='dying'){
    B.y+=dt*14*S; G.shake=Math.max(G.shake,3);
    if(Math.random()<dt*10){ const p=randInHull(B); explode(p[0],p[1],rand(.8,1.8)); }
    B.fade=Math.max(0,1-Math.max(0,B.t-3)/.3);
    if(B.t>3.2){ megaBoom(B.x,B.y-20*ds); addPts(10000,B.x,B.y); G.boss=null; return; }
  }
  for(const q of B.parts){ q.x=B.x+q.dx*ds; q.y=B.y+q.dy*ds; partFx(q,dt,S); }
  if(B.state!=='dying'){ let h=0,m=0; for(const q of B.parts) if(q.key){ h+=q.hp; m+=q.max; }
    G.bar={n:B.n+(core.locked?' · ทำลายโดมเกราะ 2 ลูก':' · ยิงสะพานบังคับการ!'),f:h/m}; }
}

/* ---------- boss 2: battle station ---------- */
function makeStation(){
  const parts=[]; for(const a of [-62,-38,-16,16,38,62]) parts.push({kind:'turret',ang:a*Math.PI/180,r:12,hp:12});
  parts.push({kind:'vent',r:20,hp:170,key:1,locked:true});
  return {type:'station',spr:SW.art.station(250),R0:250,R:250,k:1,parts:prepParts(parts),x:G.CX,y:-400,y0:null,t:0,state:'in',
    cyc:'idle',ct:3.5,aim:{x:G.CX,y:G.yMax},launch:8,forceDone:false,hold:false,glow:0,n:'สถานีรบมรณะ'};
}
function dishPos(B){ const d=B.spr.dish; return [B.x+d.x*B.k,B.y+d.y*B.k,d.r*B.k]; }
function beamGeo(B){ const [dx,dy,dr]=dishPos(B), a=Math.atan2(B.aim.y-dy,B.aim.x-dx); return {fx:dx+Math.cos(a)*dr*1.25,fy:dy+Math.sin(a)*dr*1.25,a,dx,dy,dr}; }
function beamHit(B){
  const p=G.p; if(!p.alive) return; const g=beamGeo(B), ux=Math.cos(g.a), uy=Math.sin(g.a), px=p.x-g.fx, py=p.y-g.fy;
  if(px*ux+py*uy>0&&Math.abs(-px*uy+py*ux)<(15+10)*G.SC) hurtPlayer();
}
function updateStation(B,dt){
  const S=G.SC, R=B.R=Math.min(250,G.PW*.44,G.H*.3), k=B.k=R/B.R0, by=G.top2+R*.6, vent=B.parts[6]; B.t+=dt;
  if(B.state==='in'){ if(B.y0==null) B.y0=-R*1.3; const q=Math.min(1,B.t/5); B.x=G.CX; B.y=lerp(B.y0,by,easeOut(q)); if(q>=1){ B.state='fight'; B.t=0; } }
  else if(B.state==='fight'){
    B.x=G.CX+Math.sin(B.t*.25)*G.PW*.03; B.y=by;
    if(G.armed&&!B.hold){
      for(const q of B.parts) if(q.kind==='turret'&&q.hp>0){ q.cool-=dt; if(q.cool<=0){ q.cool=rand(1.7,2.9); aimedShot(q.x,q.y+5*S,240,2,0,.9); } }
      B.launch-=dt; if(B.launch<=0){ B.launch=9; for(const s of [-1,1]) launchFighter(B.x+s*R*.75,B.y+R*.3,s); }
      B.ct-=dt; const p=G.p;
      if(B.cyc==='idle'&&B.ct<=0){ B.cyc='charge'; B.ct=2.6; vent.locked=false; AU.charge(2.6); B.aim={x:p.x,y:p.y};
        if(!B.tip){ B.tip=1; tip('ช่องระบายเปิดแล้ว! ยิงเลย — แต่หลบลำแสงสีเขียวให้ดี!',4); } }
      else if(B.cyc==='charge'){ const q=Math.min(1,dt*1.3); B.aim.x=lerp(B.aim.x,p.x,q); B.aim.y=lerp(B.aim.y,p.y,q);
        if(B.ct<=0){ B.cyc='fire'; B.ct=1.3; AU.beam(); G.shake=Math.max(G.shake,10); G.flash=.25; G.flashCol='120,255,140'; } }
      else if(B.cyc==='fire'){ G.shake=Math.max(G.shake,4); beamHit(B); if(B.ct<=0){ B.cyc='cool'; B.ct=1.6; } }
      else if(B.cyc==='cool'){ if(Math.random()<dt*14) part({k:2,x:vent.x+rand(-14,14)*k,y:vent.y,vx:rand(-20,20),vy:rand(10,40),life:1,r:8*S});
        if(B.ct<=0){ B.cyc='idle'; B.ct=rand(4,5.5); if(!B.forceDone) vent.locked=true; } }
    }
    if(!B.forceDone&&vent.hp>0&&vent.hp<=vent.max*.4) forceMoment(B);
    if(vent.hp<=0){ B.state='dying'; B.t=0; B.cyc='idle'; G.eshots.length=0; AU.music('off'); for(const e of G.enemies) damageEnemy(e,99); }
  } else if(B.state==='dying'){
    B.glow=Math.min(1,B.t/3.4); G.shake=Math.max(G.shake,2+B.glow*6);
    if(Math.random()<dt*12){ const a=rand(0,TAU),r=Math.sqrt(Math.random())*R*.95; explode(B.x+Math.cos(a)*r,B.y+Math.sin(a)*r,rand(.9,2)); }
    if(B.t>3.6){ megaBoom(B.x,B.y); addPts(20000,B.x,B.y); G.boss=null; tween(G,'vision',0,2); return; }
  }
  for(const q of B.parts){
    if(q.kind==='turret'){ q.x=B.x+Math.sin(q.ang)*R*.84; q.y=B.y+Math.cos(q.ang)*R*.84; } else { q.x=B.x; q.y=B.y+R*.9; }
    partFx(q,dt,S);
  }
  if(B.state!=='dying') G.bar={n:B.n+(vent.locked?' · ช่องระบายปิด':' · ช่องระบายเปิด ยิงเลย!'),f:vent.hp/vent.max};
}
async function forceMoment(B){
  const sid=G.sid, vent=B.parts[6];
  B.forceDone=true; B.hold=true; B.cyc='idle'; B.ct=99; vent.locked=true;
  G.eshots.length=0; for(const e of G.enemies) damageEnemy(e,99);
  G.slowHold=true; G.slowTo=.3; tween(G,'vision',1,1.2); AU.music('calm');
  await St.talk('s6force',vars()); if(sid!==G.sid||G.dead||G.over) return;
  G.slowHold=false; G.slowTo=1; tween(G,'vision',.4,1.5);
  G.force=1; G.forceFinal=true; vent.locked=false; B.hold=false; B.cyc='idle'; B.ct=4;
  AU.power(); AU.music('boss');
  St.banner('ใช้พลัง!','ปล่อยคลื่นพลังใส่ช่องระบาย','force');
  tip(COARSE?'แตะปุ่ม ✦ ปล่อยพลังใส่ช่องระบาย!':'กด F ปล่อยพลังใส่ช่องระบาย!',6);
}
/* ---------- rendering ---------- */
function drawSpr(spr,x,y,s,bank=0,rot=0,alpha=1,white=false){
  ctx.save(); ctx.translate(x,y); if(rot) ctx.rotate(rot); ctx.scale(s*(1-Math.abs(bank)*.28),s); if(alpha<1) ctx.globalAlpha=alpha;
  ctx.drawImage(white?spr.white:spr.c,-spr.ox,-spr.oy,spr.w,spr.h); ctx.restore();
}
function flame(x,y,s,f){
  const l=(.8+Math.random()*.4)*f;
  ctx.drawImage(glow('100,160,255',32),x-9*s,y-6*s,18*s,(16+22*l)*s);
  ctx.drawImage(glow('235,242,255',16),x-4*s,y-3*s,8*s,(7+9*l)*s);
}
function drawShip(spr,x,y,s,bank,alpha,thr){
  const sq=1-Math.abs(bank)*.28;
  ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=alpha;
  for(const e of [-1,1]) flame(x+e*9.5*s*sq,y+19*s,s,thr);
  ctx.globalAlpha=1; ctx.globalCompositeOperation='source-over';
  drawSpr(spr,x,y,s,bank,0,alpha);
}
function drawStars(){
  const hy=G.hyper,W=G.W,H=G.H;
  if(hy<.98){
    ctx.globalAlpha=1-hy;
    if(G.starV>2.5){ ctx.strokeStyle='rgba(210,230,255,.7)'; ctx.lineWidth=1.2; ctx.beginPath();
      for(const s of G.stars){ const l=(2+s.z*s.z*14)*G.starV; ctx.moveTo(s.x,s.y); ctx.lineTo(s.x,s.y-l); } ctx.stroke(); }
    else { const base=1-hy;
      for(const blue of [false,true]){ ctx.fillStyle=blue?'#bedcff':'#fff';
        for(const s of G.stars){ if((s.z>.85)!==blue) continue; const sz=.6+s.z*1.7;
          ctx.globalAlpha=base*(.25+s.z*.75)*(.65+.35*Math.sin(G.t*2+s.tw)); ctx.fillRect(s.x,s.y,sz,sz); } } }
    ctx.globalAlpha=1;
  }
  if(hy>.01){
    const cx=W/2,cy=H*.42,M=Math.hypot(W,H)*.62;
    ctx.globalCompositeOperation='lighter'; ctx.lineCap='round'; ctx.strokeStyle='rgba(200,225,255,'+(.85*hy)+')'; ctx.lineWidth=1.7; ctx.beginPath();
    for(const s of G.hst){ const d1=s.d*s.d*M, d0=Math.max(0,d1-(16+s.d*M*.55)*hy), c=Math.cos(s.a), n=Math.sin(s.a);
      ctx.moveTo(cx+c*d0,cy+n*d0); ctx.lineTo(cx+c*d1,cy+n*d1); }
    ctx.stroke(); ctx.globalCompositeOperation='source-over';
  }
}
function updateStars(dt){
  for(const s of G.stars){ s.y+=(14+s.z*s.z*130)*G.starV*dt; if(s.y>G.H+20){ s.y=-rand(0,20); s.x=Math.random()*G.W; } }
  if(G.hyper>.01) for(const s of G.hst){ s.d+=dt*(.15+s.d*2.2)*G.hyper*s.s; if(s.d>1.15){ s.d=rand(0,.15); s.a=rand(0,TAU); } }
}
function reticle(x,y,r,col){
  const a=G.t*1.5; ctx.strokeStyle='rgba('+col+',.9)'; ctx.lineWidth=1.6; ctx.beginPath();
  for(let i=0;i<4;i++){ const b=a+i*Math.PI/2; ctx.moveTo(x+Math.cos(b)*r,y+Math.sin(b)*r); ctx.lineTo(x+Math.cos(b)*r*.62,y+Math.sin(b)*r*.62); }
  ctx.stroke(); ctx.beginPath(); ctx.arc(x,y,r,a+.3,a+1.2); ctx.stroke(); ctx.beginPath(); ctx.arc(x,y,r,a+Math.PI+.3,a+Math.PI+1.2); ctx.stroke();
}
function addGlow(col,x,y,r,a=1){ ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=a; ctx.drawImage(glow(col,32),x-r,y-r,r*2,r*2); ctx.globalAlpha=1; ctx.globalCompositeOperation='source-over'; }
function scorch(x,y,r){ ctx.fillStyle='rgba(20,16,14,.85)'; ctx.beginPath(); ctx.arc(x,y,r*.9,0,TAU); ctx.fill(); addGlow('255,120,40',x,y,r*.8,.4+.4*Math.random()); }
function drawDestroyer(B){
  const ds=B.ds,sp=B.spr,sh=B.state==='dying'?rand(-2,2):0, fade=B.fade==null?1:B.fade;
  ctx.globalAlpha=fade;
  for(const x of [-74,0,74]){ const f=.85+Math.random()*.3; addGlow('120,180,255',B.x+sh+x*ds,B.y-124*ds,26*ds*f,fade); }
  ctx.globalAlpha=fade; ctx.drawImage(sp.c,B.x+sh-sp.ox*ds,B.y-sp.oy*ds,sp.w*ds,sp.h*ds); ctx.globalAlpha=1;
  for(const q of B.parts){ const r=q.r*ds;
    if(q.hp<=0){ scorch(q.x,q.y,r); continue; }
    if(q.kind==='turret'){ const p=G.p, a=Math.atan2(p.y-q.y,p.x-q.x);
      ctx.strokeStyle='#2b3036'; ctx.lineWidth=4*ds; ctx.beginPath(); ctx.moveTo(q.x,q.y); ctx.lineTo(q.x+Math.cos(a)*r*1.6,q.y+Math.sin(a)*r*1.6); ctx.stroke();
      const g=ctx.createRadialGradient(q.x-r*.3,q.y-r*.3,1,q.x,q.y,r); g.addColorStop(0,'#d3d8de'); g.addColorStop(1,'#4b525b');
      ctx.fillStyle=g; ctx.beginPath(); ctx.arc(q.x,q.y,r,0,TAU); ctx.fill(); ctx.strokeStyle='#2a2f35'; ctx.lineWidth=1.4; ctx.stroke();
      ctx.fillStyle='rgba(120,255,140,'+(.5+.5*Math.sin(G.t*5+q.dx))+')'; ctx.beginPath(); ctx.arc(q.x,q.y,r*.28,0,TAU); ctx.fill();
    } else if(q.kind==='dome'){ const dmg=1-q.hp/q.max, g=ctx.createRadialGradient(q.x-r*.35,q.y-r*.4,1,q.x,q.y,r);
      g.addColorStop(0,'#f2f5f8'); g.addColorStop(1,'rgb('+((110+dmg*130)|0)+',108,116)');
      ctx.fillStyle=g; ctx.beginPath(); ctx.arc(q.x,q.y,r,0,TAU); ctx.fill(); ctx.strokeStyle='#30363e'; ctx.lineWidth=1.4; ctx.stroke();
      if(B.state==='fight') reticle(q.x,q.y,r*1.7,'255,210,90');
    } else if(q.locked){ ctx.strokeStyle='rgba(120,220,255,'+Math.min(1,.35+q.sh*2.6)+')'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(q.x,q.y,r*1.25,0,TAU); ctx.stroke(); }
    else { addGlow('255,70,50',q.x,q.y,r*1.7,.55+.45*Math.sin(G.t*8)); reticle(q.x,q.y,r*1.7,'255,90,90'); }
    if(q.hitT>0) addGlow('255,255,255',q.x,q.y,r);
  }
}
function drawBeam(B,S){
  const g=beamGeo(B), q=B.cyc==='charge'?clamp(1-B.ct/2.6,0,1):1;
  addGlow('80,255,110',g.dx,g.dy,g.dr*1.5,q);
  ctx.globalCompositeOperation='lighter'; ctx.strokeStyle='rgba(130,255,150,'+(.25+.6*q)+')'; ctx.lineWidth=1+q*2.5; ctx.beginPath();
  for(let i=0;i<8;i++){ const a=i/8*TAU+G.t*.8; ctx.moveTo(g.dx+Math.cos(a)*g.dr*.92,g.dy+Math.sin(a)*g.dr*.92); ctx.lineTo(g.fx,g.fy); }
  ctx.stroke(); ctx.globalCompositeOperation='source-over';
  addGlow('210,255,220',g.fx,g.fy,(10+q*18)*S);
  ctx.globalCompositeOperation='lighter';
  if(B.cyc==='charge'){ ctx.setLineDash([10,8]); ctx.strokeStyle='rgba(255,80,80,'+(.25+.35*Math.abs(Math.sin(G.t*10)))+')'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(g.fx,g.fy); ctx.lineTo(g.fx+Math.cos(g.a)*2400,g.fy+Math.sin(g.a)*2400); ctx.stroke(); ctx.setLineDash([]); }
  else { const hw=15*S*(1+Math.random()*.15),L=2600; ctx.save(); ctx.translate(g.fx,g.fy); ctx.rotate(g.a);
    ctx.fillStyle='rgba(40,255,90,.22)'; ctx.fillRect(0,-hw*2.3,L,hw*4.6); ctx.fillStyle='rgba(110,255,140,.85)'; ctx.fillRect(0,-hw,L,hw*2);
    ctx.fillStyle='#f2fff2'; ctx.fillRect(0,-hw*.38,L,hw*.76); ctx.restore(); }
  ctx.globalCompositeOperation='source-over';
}
function drawStation(B,S){
  const sp=B.spr,k=B.k,sz=sp.size*k;
  ctx.drawImage(sp.c,B.x-sz/2,B.y-sz/2,sz,sz);
  for(const q of B.parts){ const r=q.r*k;
    if(q.kind==='turret'){
      if(q.hp<=0){ scorch(q.x,q.y,r); continue; }
      ctx.fillStyle='#3a4048'; ctx.fillRect(q.x-r,q.y-r*.7,r*2,r*1.4); ctx.strokeStyle='#15181c'; ctx.lineWidth=1; ctx.strokeRect(q.x-r,q.y-r*.7,r*2,r*1.4);
      ctx.fillStyle='rgba(120,255,140,'+(.45+.45*Math.sin(G.t*4+q.ang*5))+')'; ctx.fillRect(q.x-r*.35,q.y-r*.2,r*.7,r*.4);
    } else {
      const open=!q.locked&&q.hp>0;
      ctx.fillStyle=open?'#3a0d05':'#252a31'; ctx.fillRect(q.x-r*1.4,q.y-r*.5,r*2.8,r);
      ctx.strokeStyle='#6b737d'; ctx.lineWidth=1.5; ctx.strokeRect(q.x-r*1.4,q.y-r*.5,r*2.8,r);
      if(open){ addGlow('255,120,40',q.x,q.y,r*1.8,.6+.4*Math.sin(G.t*9)); reticle(q.x,q.y,r*2.1,G.vision>.2?'170,220,255':'255,110,90'); }
      else { ctx.strokeStyle='rgba(150,160,170,.6)'; ctx.lineWidth=1; ctx.beginPath();
        for(let i=-1;i<=1;i++){ ctx.moveTo(q.x+i*r*.8,q.y-r*.45); ctx.lineTo(q.x+i*r*.8,q.y+r*.45); } ctx.stroke();
        if(q.sh>0){ ctx.strokeStyle='rgba(120,220,255,'+Math.min(1,q.sh*3)+')'; ctx.strokeRect(q.x-r*1.6,q.y-r*.7,r*3.2,r*1.4); } }
    }
    if(q.hitT>0) addGlow('255,255,255',q.x,q.y,r);
  }
  if(B.cyc==='charge'||B.cyc==='fire') drawBeam(B,S);
  if(B.state==='dying') addGlow('255,250,230',B.x,B.y,B.R*1.4,B.glow*.9);
}
function strokeBolts(arr,len,cols,ws){
  for(let i=0;i<cols.length;i++){ ctx.strokeStyle=cols[i]; ctx.lineWidth=ws[i]; ctx.beginPath();
    for(const s of arr){ const v=Math.hypot(s.vx,s.vy)||1; ctx.moveTo(s.x,s.y); ctx.lineTo(s.x-s.vx/v*len,s.y-s.vy/v*len); } ctx.stroke(); }
}
function drawShots(){
  const S=G.SC; ctx.globalCompositeOperation='lighter'; ctx.lineCap='round';
  const red=[],blue=[]; for(const s of G.shots) (s.fm?blue:red).push(s);
  if(red.length) strokeBolts(red,20*S,['rgba(255,50,40,.35)','rgba(255,90,80,.95)','rgba(255,235,230,1)'],[7*S,3*S,1.2*S]);
  if(blue.length) strokeBolts(blue,22*S,['rgba(80,150,255,.4)','rgba(140,200,255,.95)','#fff'],[8*S,3.4*S,1.4*S]);
  const g=[],r=[],h=[]; for(const s of G.eshots) (s.c===1?r:s.c===2?h:g).push(s);
  if(g.length) strokeBolts(g,13*S,['rgba(40,255,80,.3)','rgba(110,255,130,.95)','#eaffea'],[7*S,3*S,1.2*S]);
  if(h.length) strokeBolts(h,16*S,['rgba(40,255,80,.35)','rgba(120,255,140,.95)','#fff'],[10*S,4.4*S,1.8*S]);
  if(r.length) strokeBolts(r,15*S,['rgba(255,40,40,.35)','rgba(255,90,90,.95)','#fff'],[8*S,3.2*S,1.3*S]);
  for(const t of G.tps){ ctx.drawImage(glow('255,90,100',32),t.x-16*S,t.y-16*S,32*S,32*S); ctx.drawImage(glow('255,240,240',16),t.x-6*S,t.y-6*S,12*S,12*S); }
  ctx.globalCompositeOperation='source-over';
}
function drawPUs(){
  const s=G.SC;
  for(const u of G.pups){ const d=PU[u.k], r=13*s, pul=1+Math.sin(u.t*6)*.08;
    addGlow(d.c,u.x,u.y,28*s,.9);
    ctx.save(); ctx.translate(u.x,u.y); ctx.scale(pul,pul); ctx.beginPath();
    for(let i=0;i<6;i++){ const a=i/6*TAU+Math.PI/6; ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r); } ctx.closePath();
    ctx.fillStyle='rgba(8,16,30,.85)'; ctx.fill(); ctx.strokeStyle='rgb('+d.c+')'; ctx.lineWidth=2; ctx.stroke();
    if(G.rot) ctx.rotate(-Math.PI/2);   // keep the icon upright on a rotated screen
    ctx.fillStyle='#fff'; ctx.font='700 '+(12*s+3)+'px Orbitron, Mitr, sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(d.ic,0,1); ctx.restore(); }
}
function drawEnemies(){
  for(const r of G.rocks){ const c=SPR.rocks[r.s], L=r.r/40*(c.width/2); ctx.save(); ctx.translate(r.x,r.y); ctx.rotate(r.a); ctx.drawImage(c,-L/2,-L/2,L,L); ctx.restore(); }
  for(const e of G.enemies){ if(e.x<-500) continue; const spr=SPR.en[e.type], s=eScale(e);
    drawSpr(spr,e.x,e.y,s,0,e.rot); if(e.hitT>0) drawSpr(spr,e.x,e.y,s,0,e.rot,.85,true); }
  const a=G.ace; if(a){ const s=G.SC*.95; drawSpr(SPR.en.a,a.x,a.y,s,0,a.bank*.35); if(a.hitT>0) drawSpr(SPR.en.a,a.x,a.y,s,0,a.bank*.35,.85,true); }
}
function drawPlayer(){
  const p=G.p,S=G.SC,w=G.wing;
  if(w){ const s=S*.8; if(w.dying) drawSpr(SPR.wing,w.x,w.y,s*Math.max(.4,1-w.t*.2),0,w.spin); else drawShip(SPR.wing,w.x,w.y,s,w.bank,1,1); }
  if(!p.show) return;
  const al=p.inv>0&&((G.t*14)|0)%2===0?.35:1, thr=(p.enter>0||G.starV>2||!G.ctrl&&p.y<G.yMax-4)?1.9:1;
  drawShip(SPR.player,p.x,p.y,S,p.bank,al,thr);
  if(p.shield>0){ const r=36*S,a=.3+.15*Math.sin(G.t*6),gr=ctx.createRadialGradient(p.x,p.y,r*.55,p.x,p.y,r);
    gr.addColorStop(0,'rgba(90,170,255,0)'); gr.addColorStop(1,'rgba(130,205,255,'+a+')');
    ctx.globalCompositeOperation='lighter'; ctx.fillStyle=gr; ctx.beginPath(); ctx.arc(p.x,p.y,r,0,TAU); ctx.fill(); ctx.globalCompositeOperation='source-over'; }
  if(G.forceMode>0) addGlow('150,200,255',p.x,p.y,52*S,Math.min(1,G.forceMode)*.45);
}
function updateParts(dt){
  for(const q of G.parts){ q.t+=dt; q.x+=q.vx*dt; q.y+=q.vy*dt;
    if(q.k===0||q.k===3){ const f=1-dt*1.8; q.vx*=f; q.vy*=f; if(q.k===3) q.a+=q.va*dt; } else if(q.k===2){ q.vx*=1-dt; q.vy*=1-dt; } }
  if(G.parts.some(q=>q.t>=q.life)) G.parts=G.parts.filter(q=>q.t<q.life);
  for(const r of G.rings){ r.t+=dt; r.r+=r.v*dt; r.v*=1-dt*1.2; if(r.force) forceHits(r); }
  if(G.rings.some(r=>r.t>=r.life)) G.rings=G.rings.filter(r=>r.t<r.life);
  for(const x of G.texts){ x.t+=dt; if(G.rot) x.x-=40*dt; else x.y-=40*dt; }   // float up the screen
  if(G.texts.some(x=>x.t>=x.life)) G.texts=G.texts.filter(x=>x.t<x.life);
}
function drawParts(){
  ctx.fillStyle='#6b6f78';
  for(const q of G.parts) if(q.k===2){ const k=q.t/q.life; ctx.globalAlpha=(1-k)*.35; ctx.beginPath(); ctx.arc(q.x,q.y,q.r*(1+k*1.6),0,TAU); ctx.fill(); }
  ctx.globalAlpha=1; ctx.fillStyle='#8a929c';
  for(const q of G.parts) if(q.k===3){ ctx.globalAlpha=1-q.t/q.life; ctx.save(); ctx.translate(q.x,q.y); ctx.rotate(q.a); ctx.fillRect(-q.w,-q.w*.4,q.w*2,q.w*.8); ctx.restore(); }
  ctx.globalCompositeOperation='lighter'; ctx.lineCap='round';
  for(const q of G.parts){ const a=1-q.t/q.life;
    if(q.k===1){ ctx.globalAlpha=a; const r=q.r*(1+(1-a)*.6); ctx.drawImage(q.g,q.x-r,q.y-r,r*2,r*2); }
    else if(q.k===0){ ctx.globalAlpha=a; ctx.strokeStyle=q.cs; ctx.lineWidth=q.w; ctx.beginPath(); ctx.moveTo(q.x,q.y); ctx.lineTo(q.x-q.vx*.03,q.y-q.vy*.03); ctx.stroke(); } }
  for(const r of G.rings){ const k=r.t/r.life; ctx.globalAlpha=(1-k)*.9; ctx.strokeStyle='rgb('+r.col+')'; ctx.lineWidth=r.w*(1-k*.5)*G.SC+1;
    ctx.beginPath(); if(r.flat) ctx.ellipse(r.x,r.y,r.r,r.r*.2,0,0,TAU); else ctx.arc(r.x,r.y,r.r,0,TAU); ctx.stroke(); }
  ctx.globalAlpha=1; ctx.globalCompositeOperation='source-over';
  ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.lineWidth=3; ctx.strokeStyle='rgba(0,0,0,.6)';
  for(const x of G.texts){ const k=x.t/x.life; ctx.globalAlpha=k<.7?1:(1-k)/.3;
    ctx.font='700 '+((x.big?16:13)*G.SC+5)+'px Orbitron, Mitr, sans-serif';
    ctx.save(); ctx.translate(x.x,x.y); if(G.rot) ctx.rotate(-Math.PI/2);
    ctx.strokeText(x.s,0,0); ctx.fillStyle='rgb('+x.col+')'; ctx.fillText(x.s,0,0); ctx.restore(); }
  ctx.globalAlpha=1;
}
function visCanvas(){
  if(G.visC&&G.visC._k===G.W+'x'+G.H) return G.visC;
  const W=G.W,H=G.H,c=SW.art.mk(W/2,H/2),g=c.getContext('2d'),gr=g.createRadialGradient(W/4,H/4,Math.min(W,H)*.14,W/4,H/4,Math.hypot(W,H)/4);
  gr.addColorStop(0,'rgba(120,190,255,0)'); gr.addColorStop(.6,'rgba(110,180,255,.12)'); gr.addColorStop(1,'rgba(150,205,255,.5)');
  g.fillStyle=gr; g.fillRect(0,0,W/2,H/2); c._k=W+'x'+H; return G.visC=c;
}
function baseT(){   // world → screen; rotated mode turns the world 90° clockwise (screen x = Ws - y, screen y = x)
  const r=G.pr; if(G.rot) ctx.setTransform(0,r,-r,0,G.Ws*r,0); else ctx.setTransform(r,0,0,r,0,0);
}
function render(){
  const W=G.W,H=G.H; baseT(); ctx.globalAlpha=1; ctx.globalCompositeOperation='source-over';
  ctx.fillStyle='#000'; ctx.fillRect(0,0,W,H);
  if(G.bg&&G.bgA>0){ ctx.globalAlpha=G.bgA; ctx.drawImage(G.bg,0,0,W,H); ctx.globalAlpha=1; }
  drawStars();
  const sh=G.shake; if(sh>.3) ctx.translate(rand(-sh,sh),rand(-sh,sh));
  const B=G.boss; if(B){ if(B.type==='destroyer') drawDestroyer(B); else drawStation(B,G.SC); }
  drawPUs(); drawGold(); drawEnemies();
  for(const a of G.actors) a.draw();
  drawPlayer(); drawShots(); drawParts();
  baseT();
  if(G.BL>0&&!G.inCrawl){ ctx.fillStyle='rgba(0,0,0,.45)'; ctx.fillRect(0,0,G.BL,H); ctx.fillRect(G.BR,0,W-G.BR,H);
    ctx.fillStyle='rgba(110,180,255,.14)'; ctx.fillRect(G.BL-1,0,1,H); ctx.fillRect(G.BR,0,1,H); }
  if(G.vig) ctx.drawImage(G.vig,0,0,W,H);
  if(G.vision>0){ ctx.globalAlpha=Math.min(1,G.vision); ctx.drawImage(visCanvas(),0,0,W,H); ctx.globalAlpha=1; }
  if(G.flash>0){ ctx.globalAlpha=Math.min(1,G.flash); ctx.fillStyle='rgb('+G.flashCol+')'; ctx.fillRect(0,0,W,H); ctx.globalAlpha=1; }
}

/* ---------- loop ---------- */
function update(dt,rdt){
  G.t+=dt;
  for(let i=G.tweens.length-1;i>=0;i--){ const w=G.tweens[i]; w.t+=dt; const k=Math.min(1,w.t/w.dur);
    w.obj[w.key]=lerp(w.from,w.to,w.ease(k)); if(k>=1){ G.tweens.splice(i,1); w.r(); } }
  for(let i=G.waiters.length-1;i>=0;i--){ const w=G.waiters[i]; if(w.fn?w.fn():G.t>=w.t){ G.waiters.splice(i,1); w.r(); } }
  G.bar=null;
  updateStars(dt); updatePlayer(dt,rdt); updateWing(dt); updateEnemies(dt); updateAce(dt);
  if(G.boss) (G.boss.type==='destroyer'?updateDestroyer:updateStation)(G.boss,dt);
  updateRocks(dt); updateGold(dt); updateShots(dt); updateEShots(dt); updateTorps(dt); updatePUs(dt);
  for(const a of G.actors) a.update(dt); if(G.actors.some(a=>a.dead)) G.actors=G.actors.filter(a=>!a.dead);
  collisions(); updateParts(dt); sweep();
  G.shake*=Math.pow(.86,rdt*60); if(G.shake<.3) G.shake=0;
  if(G.flash>0) G.flash=Math.max(0,G.flash-rdt*2.2);
  if(G.tipT>0){ G.tipT-=rdt; if(G.tipT<=0) E.tip.classList.remove('on'); }
  hud();
}
function step(rdt){
  if(!G.run||G.paused) return;
  if(G.slowT>0){ G.slowT-=rdt; G.slowTo=Math.min(G.slowTo,.3); } else if(!G.slowHold) G.slowTo=1;
  G.slow+=(G.slowTo-G.slow)*Math.min(1,rdt*6);
  update(rdt*G.slow,rdt);
}
function frame(ts){
  raf=requestAnimationFrame(frame);
  let rdt=(ts-last)/1000; last=ts; if(!(rdt>0)) rdt=0; if(rdt>.05) rdt=.05;
  if(!SW._manual) step(rdt);
  render();
}

/* ---------- cutscenes ---------- */
function vars(){ const q=SQUAD[opts.team]||SQUAD.blue; return {name:opts.name||'นักบิน',squad:q[0],call:q[1]}; }
async function launch(i){
  const p=G.p,S=G.SC; Object.assign(p,{x:G.CX,y:G.H+80*S,alive:true,show:true,inv:0,enter:0,bank:0}); G.ctrl=false;
  G.wing=null; if(i<=4) makeWing(); const w=G.wing; G.starV=9; AU.launch();
  tween(G,'starV',1,3.6,easeOut); tween(G,'bgA',1,1.8);
  if(i===0) St.banner('STAR REBELS','ฐานลับเคลรอน-4 · ดวงจันทร์น้ำแข็ง');
  else St.banner('กลับสู่สมรภูมิ','ภารกิจ '+(i+1)+' · '+STAGES[i].name);
  if(w) later(.45,()=>tween(w,'y',G.yMax+26*S,2.6,easeOut));
  await tween(p,'y',G.yMax,2.8,easeOut);
  await wait(.5); if(w&&G.wing===w) w.hold=false; G.ctrl=true;
}
async function hyperJump(th){
  const p=G.p; G.ctrl=false; G.armed=false;
  if(p.alive&&p.enter<=0){ tween(p,'x',G.CX,1.1); tween(p,'y',G.yMax,1.1); }
  await wait(.5); AU.hyper();
  tween(G,'hyper',1,1.2); tween(G,'bgA',0,1); tween(G,'starV',4,1.2);
  await wait(1.35);
  G.flash=1; G.flashCol='225,238,255'; setTheme(th); G.rocks.length=0; G.pups.length=0; G.gold.length=0;
  tween(G,'bgA',1,1.2); tween(G,'hyper',0,1.1,easeOut); tween(G,'starV',1,1.6,easeOut);
  await wait(1.1); G.ctrl=true;
}
function aceStrike(skipped){
  const w=G.wing; if(!w||w.dying) return;
  if(skipped){ explode(w.x,w.y,2.2); G.wing=null; return; }
  const S=G.SC, a={x:G.BL-60*S,y:G.top+30*S,t:0,fired:0,bank:.6}, x0=a.x, y0=a.y;
  G.actors.push({
    update(dt){ a.t+=dt; const W=G.wing;
      if(a.t<1.4){ const e=easeOut(a.t/1.4); a.x=lerp(x0,W?W.x-50*S:G.CX,e); a.y=lerp(y0,W?W.y-230*S:G.H*.4,e); a.bank=.6; }
      else { a.x+=560*S*dt; a.y-=(a.t-1.4)*900*S*dt; a.bank=-.8; }
      if(W&&!W.dying&&a.t>1.05+a.fired*.11&&a.fired<3){ a.fired++; const tt=.3;
        G.eshots.push({x:a.x,y:a.y+12*S,vx:(W.x-a.x)/tt,vy:(W.y-a.y-12*S)/tt,c:1,cine:1,life:tt}); AU.elaser(); }
      if(W&&!W.dying&&a.t>1.5){ W.dying=true; W.t=0; W.vx=-70*S; W.vy=30*S; sparks(W.x,W.y,20,'255,160,80',260,.6);
        puff(W.x,W.y,'255,200,120',30*S,.3); AU.hurt(); G.shake+=6; }
      if(a.t>3.6) this.dead=true;
    },
    draw(){ drawSpr(SPR.en.a,a.x,a.y,G.SC*.95,0,a.bank*.35); },
  });
}

/* ---------- mission flow ---------- */
async function playStage(st){
  G.armed=true; G.ctrl=true; G.fireT=1.6; G.diveT=3.5; G.rockT=.8; G.curSt=st;
  if(st.boss){
    AU.music('boss'); AU.alarm();
    St.banner('WARNING',st.boss==='destroyer'?'ตรวจพบเรือพิฆาตดวงดาว!':'ตรวจพบพลังงานมหาศาล!','warn');
    G.boss=st.boss==='destroyer'?makeDestroyer():makeStation();
    await until(()=>!G.boss||G.dead);
    if(!G.dead) await wait(1.4);
  } else {
    AU.music('battle'); spawnFormation(st);
    if(st.ace){ G.aceDue=true; later(7,()=>{ if(G.aceDue&&G.armed&&!G.dead) spawnAce(); }); }
    await until(()=>G.dead||(!G.enemies.length&&!G.ace&&!G.aceDue));
  }
  G.armed=false; G.form=null; G.curSt=null;
}
async function secretMission(ok){
  E.stage.innerHTML='ภารกิจลับ 11<small>'+EGG.name+'</small>';
  await hyperJump(EGG.th); if(!ok()) return;
  AU.droid(8); await St.talk('egg',vars()); if(!ok()) return;
  St.banner('ภารกิจลับ 11',EGG.title+' · '+EGG.name,'clear');
  await playStage(EGG); if(!ok()) return;
  const bonus=EGG_PTS; G.score+=bonus; G.eggs++;
  AU.fanfare(); G.eshots.length=0; G.flash=.6; G.flashCol='255,225,140';
  text(G.p.x,G.p.y-60*G.SC,'+'+bonus.toLocaleString(),'255,215,90',1);
  St.banner('ค้นพบขุมทรัพย์!'+(G.eggs>1?' ×'+G.eggs:''),'+'+bonus.toLocaleString()+' แต้ม','clear');
  await wait(3); if(!ok()) return;
  G.goldN-=GOLD_N; G.eggOpen=G.goldN>=GOLD_N; if(opts.onGold) opts.onGold(G.goldN);   // this route is used up; extra comets count toward the next
  await St.talk('eggpost',vars());
}
async function runGame(sid,withCrawl,from){
  const ok=()=>sid===G.sid&&!G.over&&!G.dead;
  if(withCrawl){ root.classList.add('crawl'); G.inCrawl=true; await St.crawl(vars()); G.inCrawl=false; crawlSeen=true; root.classList.remove('crawl'); if(!ok()) return; }
  else AU.music('calm');
  for(let i=from;i<STAGES.length;i++){
    const st=STAGES[i]; G.stage=i; G.hitStage=false;
    E.stage.innerHTML='ภารกิจ '+(i+1)+'/'+STAGES.length+'<small>'+st.name+'</small>';
    if(i===from){ setTheme(st.th); await launch(i); } else await hyperJump(st.th);
    if(!ok()) return;
    await St.talk('s'+(i+1)+'pre',vars()); if(!ok()) return;
    St.banner('ภารกิจ '+(i+1),st.title+' · '+st.name);
    G.goldLeft+=GOLD_Q[i]||0; G.goldT=3;
    if(i===0) tip(COARSE?'ลากนิ้วที่ไหนก็ได้เพื่อบังคับยาน · ยานยิงอัตโนมัติ':'ใช้เมาส์หรือปุ่มลูกศรบังคับยาน · ยานยิงอัตโนมัติ',6);
    if(i===from&&G.eggOpen) later(7,()=>{ if(G.armed&&G.eggOpen) tip('BX-7: วี้ด! [เส้นทางลับยังเปิดอยู่! ผ่านภารกิจนี้แล้วไปภารกิจลับ 11 กัน]',5); });
    if(i===3) later(9,()=>{ if(G.stage===3&&G.armed) tip(COARSE?'แตะปุ่ม ◆ ยิงตอร์ปิโดนำวิถีใส่จุดอ่อน!':'กด Space ยิงตอร์ปิโดนำวิถีใส่จุดอ่อน!',4.5); });
    await playStage(st); if(!ok()) return;
    const bonus=(i+1)*1000+(G.hitStage?0:2000);
    G.score+=bonus; AU.fanfare(); G.eshots.length=0;
    St.banner('ภารกิจสำเร็จ',(G.hitStage?'':'ไร้รอยขีดข่วน! ')+'โบนัส +'+bonus.toLocaleString(),'clear');
    if(st.boss==='destroyer'&&G.lives<5){ G.lives++; later(1.2,()=>text(G.p.x,G.p.y-50*G.SC,'ชีวิต +1','255,120,200',1)); }
    await wait(2.8); if(!ok()) return;
    AU.music('calm');
    await St.talk('s'+(i+1)+'post',vars()); if(!ok()) return;
    while(G.eggOpen){ await secretMission(ok); if(!ok()) return; }
  }
  G.ctrl=false; AU.launch(); tween(G,'starV',6,2);
  tween(G.p,'y',-140,2.2,t=>t*t); await wait(2.4); if(!ok()) return;
  await St.medal(Object.assign(vars(),{score:G.score})); if(!ok()) return;
  finish('win');
}
function finish(result){
  if(G.over) return; G.over=true; G.armed=false; G.dead=true; AU.music('off'); St.abort();
  const data={score:G.score,result,stage:Math.min(STAGES.length,G.stage+1),stages:STAGES.length,kills:G.kills,egg:G.eggs,img:SW.shipImage(opts.color)};
  if(result==='quit'){ opts.onEnd&&opts.onEnd(data); return; }
  setTimeout(()=>{ if(G.over&&G.run&&opts.onEnd) opts.onEnd(data); },450);
}

/* ---------- public API ---------- */
function goFull(){
  if(!COARSE||document.fullscreenElement) return;
  const el=document.documentElement;
  try{ const r=el.requestFullscreen?el.requestFullscreen({navigationUI:'hide'}):(el.webkitRequestFullscreen&&el.webkitRequestFullscreen());
    if(r&&r.catch) r.catch(()=>{});   // any orientation is fine: landscape plays in the rotated layout
  }catch(_){}
}
function exitFull(){ try{ if(document.fullscreenElement&&document.exitFullscreen) document.exitFullscreen().catch(()=>{}); }catch(_){} }
SW.start=function(o){
  build();
  opts=Object.assign({name:'นักบิน',team:'blue',color:'#4b8dff'},o||{});
  AU.init(); G.run=false; G.sid++; St.hideAll();
  reset(); resize(); G.p.x=G.CX; initSprites(opts.color);
  G.goldN=clamp(opts.gold|0,0,GOLD_N*2); G.eggOpen=G.goldN>=GOLD_N;
  G.run=true; E.pause.classList.remove('on'); E.mute.textContent=AU.muted()?'🔇':'🔊';
  E.tip.classList.remove('on'); E.stage.innerHTML=''; root.classList.remove('crawl');
  document.body.classList.add('sw-on'); goFull(); AU.music('off');
  last=performance.now(); if(!raf) raf=requestAnimationFrame(frame);
  const from=clamp(opts.from|0,0,STAGES.length-1); G.stage=from;
  runGame(G.sid,from===0&&opts.crawl!==false&&!crawlSeen,from);
};
SW.stop=function(){
  if(!built) return; G.sid++; G.run=false; St.hideAll(); AU.music('off'); AU.pause(false);
  cancelAnimationFrame(raf); raf=0; E.pause.classList.remove('on'); root.classList.remove('crawl');
  document.body.classList.remove('sw-on'); exitFull();
};
SW.current=()=>({run:!!(G.run&&!G.over),score:G.score|0,egg:G.eggs});   // used when the event closes mid-game
SW.shipImage=c=>SW.art.player(c||opts.color||'#4b8dff').c.toDataURL();
let tieURL=null;
SW.preview=c=>({ship:SW.shipImage(c),tie:tieURL||(tieURL=SW.art.enemies().f.c.toDataURL())});
/* test hooks (used only by automated checks) */
SW._G=G; SW._step=step; SW._render=()=>{ if(ctx) render(); };
})();
