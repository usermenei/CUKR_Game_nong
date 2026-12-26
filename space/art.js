/* Star Rebels — procedural vector art (everything drawn in code) */
(function(){
'use strict';
const SW=window.SW=window.SW||{};
const A=SW.art={};
const TAU=Math.PI*2;
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;};
A.mk=mk;
A.rgb=hex=>{const n=parseInt(hex.slice(1),16);return [n>>16&255,n>>8&255,n&255];};
A.shade=(hex,a)=>{const f=v=>Math.round(Math.max(0,Math.min(255,a>0?v+(255-v)*a:v*(1+a))));return 'rgb('+A.rgb(hex).map(f).join(',')+')';};
function poly(g,p){g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();}
const mir=p=>p.map((v,i)=>i%2?v:-v);
function seeded(s){return()=>{s=(s*16807)%2147483647;return(s-1)/2147483646;};}
A.white=function(src){const c=mk(src.width,src.height),g=c.getContext('2d');g.drawImage(src,0,0);
  g.globalCompositeOperation='source-in';g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);return c;};

/* ---------- rebel starfighter, nose up ---------- */
A.player=function(color){
  const S=2,w=84,h=90,ox=42,oy=49,c=mk(w*S,h*S),g=c.getContext('2d');
  g.scale(S,S); g.translate(ox,oy); g.lineJoin='round';
  const wing=[4,4, 33,10, 33,17, 4,15];
  g.fillStyle='#5d6672'; poly(g,wing.map((v,i)=>i%2?v+4:v)); g.fill(); poly(g,mir(wing).map((v,i)=>i%2?v+4:v)); g.fill();
  const wg=g.createLinearGradient(0,4,0,18); wg.addColorStop(0,'#eef1f4'); wg.addColorStop(1,'#98a1ac');
  g.fillStyle=wg; g.strokeStyle='#454c56'; g.lineWidth=1;
  poly(g,wing); g.fill(); g.stroke(); poly(g,mir(wing)); g.fill(); g.stroke();
  g.fillStyle=color; for(const s of [1,-1]){ poly(g,[s*19,7.6, s*27,9.4, s*27,13.4, s*19,11.8]); g.fill(); }
  for(const s of [1,-1]){
    const x=s*31;
    g.fillStyle='#59616c'; g.fillRect(x-1.7,-26,3.4,44);
    g.fillStyle='#c9cfd6'; g.fillRect(x-1.7,-26,1.1,44);
    g.fillStyle='#2a2f36'; g.fillRect(x-2.5,-29,5,5); g.fillRect(x-2.8,6,5.6,8);
    g.fillStyle='#4a525d'; g.beginPath(); g.ellipse(s*9.5,9,4.6,11.5,0,0,TAU); g.fill();
    g.fillStyle='#1d2127'; g.beginPath(); g.arc(s*9.5,19.5,3.8,0,TAU); g.fill();
  }
  const fg=g.createLinearGradient(-7,0,7,0); fg.addColorStop(0,'#a7afb9'); fg.addColorStop(.5,'#f6f8fa'); fg.addColorStop(1,'#959ea8');
  g.fillStyle=fg; g.strokeStyle='#454c56'; poly(g,[0,-40, 3.2,-25, 6.2,-6, 7.2,21, -7.2,21, -6.2,-6, -3.2,-25]); g.fill(); g.stroke();
  g.fillStyle=color; poly(g,[-4.4,-18, 4.4,-18, 4.9,-13.5, -4.9,-13.5]); g.fill();
  g.fillStyle=A.shade(color,-.35); poly(g,[-2.7,-29, 2.7,-29, 3.3,-25, -3.3,-25]); g.fill();
  const cg=g.createLinearGradient(0,-9,0,7); cg.addColorStop(0,'#a9e0ff'); cg.addColorStop(1,'#0f3354');
  g.fillStyle=cg; g.beginPath(); g.ellipse(0,-1,3.8,8,0,0,TAU); g.fill(); g.strokeStyle='#262b33'; g.stroke();
  g.fillStyle='rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(-1.2,-4.5,1,2.5,0,0,TAU); g.fill();
  g.fillStyle='#eceff2'; g.beginPath(); g.arc(0,12,3.5,0,TAU); g.fill();
  g.fillStyle=color; g.beginPath(); g.arc(0,12,3.5,Math.PI,TAU); g.fill();
  g.fillStyle='#16222f'; g.beginPath(); g.arc(.9,11.2,1.15,0,TAU); g.fill();
  return {c,w,h,ox,oy};
};

/* ---------- imperial fighters (front view) ---------- */
function ball(g,r,glass){
  const bg=g.createRadialGradient(-r*.4,-r*.4,r*.1,0,0,r); bg.addColorStop(0,'#d3d8de'); bg.addColorStop(1,'#4b525b');
  g.fillStyle=bg; g.beginPath(); g.arc(0,0,r,0,TAU); g.fill(); g.strokeStyle='#262a30'; g.lineWidth=1; g.stroke();
  g.fillStyle='#101418'; g.beginPath(); g.arc(0,0,r*.6,0,TAU); g.fill();
  g.strokeStyle=glass||'#66707b'; g.lineWidth=.8;
  for(let k=0;k<8;k++){const a=k/8*TAU; g.beginPath(); g.moveTo(Math.cos(a)*r*.18,Math.sin(a)*r*.18); g.lineTo(Math.cos(a)*r*.6,Math.sin(a)*r*.6); g.stroke();}
  g.beginPath(); g.arc(0,0,r*.18,0,TAU); g.stroke();
}
function panel(g,p){
  poly(g,p); g.fillStyle='#262c34'; g.fill(); g.strokeStyle='#a3acb6'; g.lineWidth=1.8; g.stroke();
  let cx=0,cy=0; const n=p.length/2; for(let i=0;i<p.length;i+=2){cx+=p[i];cy+=p[i+1];} cx/=n; cy/=n;
  g.strokeStyle='rgba(120,130,142,.8)'; g.lineWidth=.7;
  for(let i=0;i<p.length;i+=2){ g.beginPath(); g.moveTo(cx,cy); g.lineTo(p[i],p[i+1]); g.stroke(); }
}
const hexW=(x,h,w)=>[x,-h/2, x+w/2,-h/4, x+w/2,h/4, x,h/2, x-w/2,h/4, x-w/2,-h/4];
function sprite(draw,w,h){ const S=2,c=mk(w*S,h*S),g=c.getContext('2d'); g.scale(S,S); g.translate(w/2,h/2); g.lineJoin='round'; draw(g);
  return {c,w,h,ox:w/2,oy:h/2,white:A.white(c)}; }
A.enemies=function(){
  return {
    f:sprite(g=>{ g.fillStyle='#69727d'; g.fillRect(-17,-2.2,34,4.4); panel(g,hexW(-17,38,11)); panel(g,hexW(17,38,11)); ball(g,8.5); },48,42),
    i:sprite(g=>{ g.fillStyle='#69727d'; g.fillRect(-15,-2,30,4);
      for(const s of [-1,1]) panel(g,[s*12,-20, s*19,-9, s*19,9, s*12,20, s*15.5,7, s*15.5,-7]); ball(g,8); },46,44),
    b:sprite(g=>{ g.fillStyle='#69727d'; g.fillRect(-20,-2,40,4);
      for(const s of [-1,1]) panel(g,[s*16,-18, s*23,-10, s*23,10, s*16,18, s*19,0]);
      g.save(); g.translate(-6,0); ball(g,7.5); g.restore();
      const pg=g.createLinearGradient(2,0,14,0); pg.addColorStop(0,'#8d959f'); pg.addColorStop(1,'#4b525b');
      g.fillStyle=pg; g.beginPath(); g.ellipse(7.5,0,6.5,10,0,0,TAU); g.fill(); g.strokeStyle='#262a30'; g.stroke();
      g.fillStyle='#ff9a3c'; g.fillRect(5.5,7,4,2); },52,44),
    a:sprite(g=>{ g.fillStyle='#3d434b'; g.fillRect(-14,-2.4,28,4.8);
      for(const s of [-1,1]){ poly(g,[s*9,-5, s*21,-19, s*24,-17, s*14,-3, s*14,3, s*24,17, s*21,19, s*9,5]);
        g.fillStyle='#1b1f25'; g.fill(); g.strokeStyle='#7d8691'; g.lineWidth=1.6; g.stroke(); }
      ball(g,9.5,'#ff4b4b'); g.fillStyle='rgba(255,60,60,.55)'; g.beginPath(); g.arc(0,0,3,0,TAU); g.fill(); },54,46),
  };
};

/* ---------- star destroyer style capital ship (wedge points down) ---------- */
A.destroyer=function(){
  const S=1.6,w=380,h=310,ox=190,oy=160,c=mk(w*S,h*S),g=c.getContext('2d'); g.scale(S,S); g.translate(ox,oy); g.lineJoin='round';
  const R=seeded(7), hull=[-180,-118, 180,-118, 0,146];
  const hg=g.createLinearGradient(-180,0,180,0);
  hg.addColorStop(0,'#7d858f'); hg.addColorStop(.48,'#e2e6ea'); hg.addColorStop(.52,'#c9ced5'); hg.addColorStop(1,'#727a84');
  g.fillStyle=hg; g.strokeStyle='#353b43'; g.lineWidth=2; poly(g,hull); g.fill(); g.stroke();
  g.save(); poly(g,hull); g.clip();
  g.strokeStyle='rgba(40,46,54,.45)'; g.lineWidth=1;
  for(let i=1;i<10;i++){ const y=-118+i*26; g.beginPath(); g.moveTo(-180,y); g.lineTo(180,y); g.stroke(); }
  g.beginPath(); g.moveTo(0,-118); g.lineTo(0,146); g.stroke();
  for(let i=0;i<180;i++){ const y=-118+R()*250, hw=180*(1-(y+118)/264), x=(R()*2-1)*hw*.92;
    g.fillStyle=R()<.5?'rgba(255,255,255,.22)':'rgba(30,35,42,.3)'; g.fillRect(x,y,2+R()*9,2+R()*5); }
  g.fillStyle='rgba(255,255,255,.12)'; poly(g,[-36,-118, 36,-118, 0,120]); g.fill();
  g.restore();
  g.fillStyle='#b9bfc7'; g.strokeStyle='#353b43'; g.lineWidth=1.5;
  poly(g,[-64,-118, 64,-118, 44,-74, -44,-74]); g.fill(); g.stroke();
  g.fillStyle='#a5acb5'; poly(g,[-38,-118, 38,-118, 30,-92, -30,-92]); g.fill(); g.stroke();
  g.fillStyle='#d3d8de'; g.fillRect(-30,-136,60,20); g.strokeRect(-30,-136,60,20);
  g.fillStyle='#2a2f36'; g.fillRect(-26,-128,52,3);
  for(const x of [-74,0,74]){ g.fillStyle='#2f343b'; g.beginPath(); g.ellipse(x,-120,17,6,0,0,TAU); g.fill(); }
  return {c,w,h,ox,oy};
};

/* ---------- battle station sphere ---------- */
A.station=function(R){
  const S=1.25,size=R*2+8,c=mk(size*S,size*S),g=c.getContext('2d'); g.scale(S,S); g.translate(size/2,size/2);
  const rnd=seeded(11);
  const sg=g.createRadialGradient(-R*.35,-R*.4,R*.05,0,0,R); sg.addColorStop(0,'#dfe3e8'); sg.addColorStop(.5,'#959ca5'); sg.addColorStop(1,'#2c3138');
  g.fillStyle=sg; g.beginPath(); g.arc(0,0,R,0,TAU); g.fill();
  g.save(); g.beginPath(); g.arc(0,0,R,0,TAU); g.clip();
  g.strokeStyle='rgba(25,29,35,.35)'; g.lineWidth=1;
  for(let y=-R+14;y<R;y+=16){ const hw=Math.sqrt(R*R-y*y); g.beginPath(); g.moveTo(-hw,y); g.lineTo(hw,y); g.stroke(); }
  for(let k=1;k<7;k++){ const rx=R*Math.cos(k/7*Math.PI/2); g.beginPath(); g.ellipse(0,0,rx,R,0,0,TAU); g.stroke(); }
  for(let i=0;i<420;i++){ const a=rnd()*TAU, rr=Math.sqrt(rnd())*R;
    g.fillStyle=rnd()<.5?'rgba(255,255,255,.16)':'rgba(20,24,30,.28)'; g.fillRect(Math.cos(a)*rr,Math.sin(a)*rr,2+rnd()*8,1.5+rnd()*4); }
  g.fillStyle='rgba(12,15,20,.85)'; g.fillRect(-R,-5,R*2,10);
  g.fillStyle='rgba(255,255,255,.12)'; g.fillRect(-R,5,R*2,2);
  for(let i=0;i<70;i++){ const a=rnd()*TAU, rr=Math.sqrt(rnd())*R*.95; g.fillStyle='rgba(255,240,200,'+(.3+rnd()*.5)+')'; g.fillRect(Math.cos(a)*rr,Math.sin(a)*rr,1.4,1.4); }
  const d={x:-R*.38,y:R*.42,r:R*.2};
  const dg=g.createRadialGradient(d.x+d.r*.35,d.y+d.r*.35,d.r*.05,d.x,d.y,d.r);
  dg.addColorStop(0,'#4f565f'); dg.addColorStop(.7,'#8a919a'); dg.addColorStop(1,'#b7bdc4');
  g.fillStyle=dg; g.beginPath(); g.arc(d.x,d.y,d.r,0,TAU); g.fill(); g.strokeStyle='#22272d'; g.lineWidth=2; g.stroke();
  g.lineWidth=.8; g.strokeStyle='rgba(30,34,40,.6)';
  for(let k=0;k<8;k++){ const a=k/8*TAU; g.beginPath(); g.moveTo(d.x+Math.cos(a)*d.r,d.y+Math.sin(a)*d.r); g.lineTo(d.x,d.y); g.stroke(); }
  g.fillStyle='#1d2126'; g.beginPath(); g.arc(d.x,d.y,d.r*.15,0,TAU); g.fill();
  g.restore();
  const rg=g.createRadialGradient(0,0,R*.8,0,0,R); rg.addColorStop(0,'rgba(0,0,0,0)'); rg.addColorStop(1,'rgba(0,0,0,.5)');
  g.fillStyle=rg; g.beginPath(); g.arc(0,0,R,0,TAU); g.fill();
  return {c,size,dish:d};
};

/* ---------- space backdrops: nebula + planet ---------- */
A.THEMES=[
  {seed:3,bg:'#02040b',neb:[[.25,.2,.45,'rgba(40,90,210,.28)'],[.85,.55,.4,'rgba(20,170,210,.18)'],[.5,.95,.5,'rgba(90,60,210,.2)']],
    planet:{x:.22,y:1.08,r:.62,c1:'#f2f9ff',c2:'#56809f',atmo:'rgba(160,220,255,.5)',craters:1}},
  {seed:5,bg:'#05020b',neb:[[.3,.3,.5,'rgba(150,40,210,.3)'],[.8,.7,.4,'rgba(230,60,160,.2)'],[.1,.85,.35,'rgba(70,40,200,.25)']],
    planet:{x:.85,y:.2,r:.14,c1:'#f6dcff',c2:'#552a6e',atmo:'rgba(230,160,255,.45)',bands:1}},
  {seed:9,bg:'#080503',neb:[[.6,.3,.55,'rgba(210,110,40,.26)'],[.2,.75,.45,'rgba(170,70,30,.24)']],
    planet:{x:.18,y:.16,r:.24,c1:'#ffe4b0',c2:'#7d4119',atmo:'rgba(255,190,120,.35)',bands:1,ring:1}},
  {seed:13,bg:'#02030a',neb:[[.5,.35,.6,'rgba(30,70,160,.3)'],[.9,.9,.4,'rgba(10,130,170,.18)']],
    planet:{x:.82,y:.88,r:.4,c1:'#a9d6ff',c2:'#0f3463',atmo:'rgba(120,190,255,.45)',bands:1}},
  {seed:17,bg:'#0a0204',neb:[[.4,.3,.55,'rgba(210,30,45,.28)'],[.85,.75,.4,'rgba(255,110,40,.18)'],[.1,.9,.4,'rgba(150,20,90,.25)']],
    planet:{x:.1,y:.62,r:.12,c1:'#ffb8a6',c2:'#5a1010',atmo:'rgba(255,120,100,.4)'}},
  {seed:21,bg:'#010203',neb:[[.5,.6,.7,'rgba(20,90,60,.2)'],[.2,.2,.35,'rgba(60,60,130,.18)']],
    planet:{x:.88,y:.75,r:.09,c1:'#d8e2ff',c2:'#2b3150',atmo:'rgba(170,190,255,.35)',craters:1}},
  {seed:11,bg:'#0a0702',neb:[[.5,.35,.6,'rgba(255,190,60,.26)'],[.15,.8,.45,'rgba(255,140,40,.2)'],[.9,.15,.35,'rgba(255,230,140,.22)']],   // secret mission 11
    planet:{x:.78,y:.82,r:.3,c1:'#fff1c2',c2:'#9a6a12',atmo:'rgba(255,215,120,.5)',bands:1,ring:1}},
];
A.backdrop=function(th,w,h,pr){
  const c=mk(w*pr,h*pr),g=c.getContext('2d'); g.scale(pr,pr);
  g.fillStyle=th.bg; g.fillRect(0,0,w,h);
  const R=seeded(th.seed), M=Math.max(w,h), m=Math.min(w,h);
  g.globalCompositeOperation='lighter';
  for(const [x,y,r,col] of th.neb){ for(let k=0;k<4;k++){
    const px=(x+(R()-.5)*.25)*w, py=(y+(R()-.5)*.25)*h, rr=r*M*(.5+R()*.6);
    const gr=g.createRadialGradient(px,py,0,px,py,rr); gr.addColorStop(0,col); gr.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=gr; g.fillRect(0,0,w,h); } }
  for(let i=0;i<w*h/700;i++){ g.fillStyle='rgba(255,255,255,'+(R()*.35)+')'; g.fillRect(R()*w,R()*h,1,1); }
  g.globalCompositeOperation='source-over';
  const p=th.planet; if(!p) return c;
  const px=p.x*w, py=p.y*h, r=p.r*m*1.15;
  const ring=(a0,a1)=>{ g.save(); g.translate(px,py); g.rotate(-.3); g.scale(1,.3);
    for(let k=0;k<3;k++){ g.strokeStyle='rgba(255,225,180,'+(.3-k*.08)+')'; g.lineWidth=r*.07; g.beginPath(); g.arc(0,0,r*(1.45+k*.13),a0,a1); g.stroke(); } g.restore(); };
  const ag=g.createRadialGradient(px,py,r*.92,px,py,r*1.25); ag.addColorStop(0,p.atmo); ag.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=ag; g.beginPath(); g.arc(px,py,r*1.25,0,TAU); g.fill();
  if(p.ring) ring(Math.PI,TAU);
  const bg=g.createRadialGradient(px-r*.45,py-r*.45,r*.08,px,py,r); bg.addColorStop(0,p.c1); bg.addColorStop(1,p.c2);
  g.fillStyle=bg; g.beginPath(); g.arc(px,py,r,0,TAU); g.fill();
  g.save(); g.beginPath(); g.arc(px,py,r,0,TAU); g.clip();
  if(p.bands) for(let k=0;k<10;k++){ g.fillStyle=(R()<.5?'rgba(255,255,255,':'rgba(0,0,0,')+(.04+R()*.08)+')'; g.fillRect(px-r,py-r+R()*2*r,2*r,r*(.04+R()*.12)); }
  if(p.craters) for(let k=0;k<30;k++){ const cx=px+(R()*2-1)*r, cy=py+(R()*2-1)*r, cr=r*(.02+R()*.07);
    g.fillStyle='rgba(60,90,120,.18)'; g.beginPath(); g.arc(cx,cy,cr,0,TAU); g.fill(); g.strokeStyle='rgba(255,255,255,.14)'; g.lineWidth=1; g.stroke(); }
  const sh=g.createLinearGradient(px-r*.2,py-r*.2,px+r,py+r); sh.addColorStop(0,'rgba(0,0,0,0)'); sh.addColorStop(1,'rgba(0,0,0,.78)');
  g.fillStyle=sh; g.fillRect(px-r,py-r,2*r,2*r);
  g.restore();
  if(p.ring) ring(0,Math.PI);
  return c;
};

/* ---------- hologram portraits for dialogue ---------- */
A.portrait=function(g,who,t,W,H){
  const hol=who==='villain'?'255,70,70':who==='spirit'?'200,240,255':'110,205,255';
  g.setTransform(1,0,0,1,0,0); g.globalAlpha=1; g.fillStyle='#02060c'; g.fillRect(0,0,W,H);
  const bgG=g.createRadialGradient(W/2,H*.55,4,W/2,H*.55,W*.6); bgG.addColorStop(0,'rgba('+hol+',.28)'); bgG.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=bgG; g.fillRect(0,0,W,H);
  g.save(); g.translate(W/2,H/2); g.scale(W/120,H/120);
  if(Math.random()<.06) g.translate((Math.random()-.5)*7,0);
  const fill='rgba('+hol+',.5)', line='rgba('+hol+',.95)', dark='rgba(0,10,20,.55)';
  g.fillStyle=fill; g.strokeStyle=line; g.lineWidth=2; g.lineJoin='round';
  const shoulders=()=>{ g.beginPath(); g.ellipse(0,60,46,26,0,Math.PI,TAU); g.fill(); g.stroke(); };
  if(who==='cmd'){
    shoulders(); g.fillRect(-7,14,14,16);
    g.beginPath(); g.ellipse(0,-6,17,21,0,0,TAU); g.fill(); g.stroke();
    g.beginPath(); g.arc(0,-10,20,Math.PI*1.02,Math.PI*1.98); g.lineTo(18,-2); g.quadraticCurveTo(0,-26,-18,-2); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.arc(17,-20,7,0,TAU); g.fill(); g.stroke();
    g.strokeStyle=dark; g.lineWidth=2.4; g.beginPath(); g.moveTo(-10,-5); g.lineTo(-4,-5); g.moveTo(4,-5); g.lineTo(10,-5); g.moveTo(-5,8); g.lineTo(5,8); g.stroke();
    g.strokeStyle=line; g.lineWidth=1.5; g.beginPath(); g.moveTo(-16,36); g.lineTo(0,48); g.lineTo(16,36); g.stroke();
  } else if(who==='wing'){
    shoulders();
    g.beginPath(); g.ellipse(0,10,14,13,0,0,TAU); g.fill(); g.stroke();
    g.beginPath(); g.arc(0,-6,25,Math.PI,TAU); g.lineTo(25,10); g.lineTo(17,12); g.lineTo(17,-2); g.lineTo(-17,-2); g.lineTo(-17,12); g.lineTo(-25,10); g.closePath(); g.fill(); g.stroke();
    g.fillStyle=dark; g.fillRect(-19,-10,38,9);
    g.strokeStyle=line; g.lineWidth=1.4; g.beginPath(); g.arc(0,-22,5,0,TAU); g.stroke();
    g.beginPath(); g.moveTo(-30,42); g.lineTo(-12,60); g.moveTo(30,42); g.lineTo(12,60); g.stroke();
  } else if(who==='droid'){
    g.beginPath(); g.roundRect?g.roundRect(-24,6,48,50,6):g.rect(-24,6,48,50); g.fill(); g.stroke();
    g.beginPath(); g.arc(0,6,24,Math.PI,TAU); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle=line; g.lineWidth=1.2; g.beginPath(); g.moveTo(-24,-4); g.lineTo(24,-4); g.moveTo(-10,-18); g.lineTo(-10,-4); g.moveTo(14,-14); g.lineTo(14,-4); g.stroke();
    g.fillStyle='rgba('+hol+','+(.7+.3*Math.sin(t*6))+')'; g.beginPath(); g.arc(3,-11,5.5,0,TAU); g.fill();
    g.fillStyle=Math.sin(t*9)>0?'rgba(255,90,90,.9)':'rgba('+hol+',.4)'; g.beginPath(); g.arc(-15,-8,2.4,0,TAU); g.fill();
    g.strokeStyle=line; g.strokeRect(-14,18,28,10); g.strokeRect(-14,34,12,14); g.strokeRect(4,34,10,14);
  } else if(who==='villain'){
    g.beginPath(); g.ellipse(0,62,54,30,0,Math.PI,TAU); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-28,32); g.lineTo(-32,-4); g.quadraticCurveTo(-30,-36,0,-40); g.quadraticCurveTo(30,-36,32,-4); g.lineTo(28,32);
    g.lineTo(13,22); g.lineTo(0,36); g.lineTo(-13,22); g.closePath(); g.fill(); g.stroke();
    g.fillStyle='rgba(255,'+(140+90*Math.abs(Math.sin(t*3)))+',140,.95)';
    poly(g,[-18,-8, -4,-4, -4,0, -19,-3]); g.fill(); poly(g,[18,-8, 4,-4, 4,0, 19,-3]); g.fill();
    g.strokeStyle=line; g.lineWidth=1.3; poly(g,[-9,10, 9,10, 0,26]); g.stroke();
    g.beginPath(); for(let k=-6;k<=6;k+=3){ g.moveTo(k,12); g.lineTo(k*.4,22); } g.stroke();
  } else {
    g.beginPath(); g.moveTo(-36,60); g.quadraticCurveTo(-34,-12,0,-36); g.quadraticCurveTo(34,-12,36,60); g.closePath(); g.fill(); g.stroke();
    g.fillStyle='rgba(0,10,25,.5)'; g.beginPath(); g.ellipse(0,2,14,19,0,0,TAU); g.fill();
    g.fillStyle='rgba('+hol+','+(.5+.3*Math.sin(t*2))+')'; g.beginPath(); g.arc(-5,-1,1.6,0,TAU); g.arc(5,-1,1.6,0,TAU); g.fill();
  }
  g.restore();
  g.fillStyle='rgba(0,0,0,.3)'; for(let y=((t*24)|0)%3;y<H;y+=3) g.fillRect(0,y,W,1);
  if(Math.random()<.1){ g.fillStyle='rgba('+hol+',.14)'; g.fillRect(0,Math.random()*H,W,4+Math.random()*10); }
};
})();
