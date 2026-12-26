/* Star Rebels — story: opening crawl, dialogue cutscenes, banners, medal ceremony */
(function(){
'use strict';
const SW=window.SW=window.SW||{};
const AU=new Proxy({},{get:(o,k)=>(window.SWA&&window.SWA[k])||(()=>{})});
const St=SW.story={};
let E=null, aborts=[];
St.bind=refs=>{E=refs;};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fill=(s,v)=>s.replace(/\{(\w+)\}/g,(m,k)=>v[k]!=null?v[k]:m);
function track(fn){ aborts.push(fn); return ()=>{ aborts=aborts.filter(x=>x!==fn); }; }
St.abort=()=>{ const a=aborts.slice(); aborts=[]; a.forEach(f=>f(true)); };

const WHO={
  cmd:{n:'ผู้บัญชาการ ไอริส เวล',c:'blue'},
  wing:{n:'ไวเปอร์ · นักบินคู่หู',c:'blue'},
  droid:{n:'BX-7 · ดรอยด์ผู้ช่วย',c:'blue'},
  villain:{n:'จอมพล วาร์คัส',c:'red'},
  spirit:{n:'เสียงจากพลัง',c:'spirit'},
};
const SCRIPTS={
  s1pre:[
    {w:'cmd',t:'{call} ที่นี่ฐานเคลรอน-4 ยานขนส่งลำแรกกำลังขึ้นบิน เราต้องการเวลาอีกนิด!'},
    {w:'droid',t:'บี๊บ-บู๊ป! [ระบบอาวุธพร้อม ปืนเลเซอร์ตั้งเป็นยิงอัตโนมัติแล้วครับ]'},
    {w:'wing',t:'ไวเปอร์ประจำตำแหน่ง! ข้างหลังนายฉันดูแลเอง {name}'},
    {w:'cmd',t:'ฝูงยานรบจักรวรรดิกำลังเข้ามา ห้ามให้ผ่านไปแม้แต่ลำเดียว... ขอให้พลังจงสถิตอยู่กับท่าน'},
  ],
  s1post:[
    {w:'cmd',t:'ยอดเยี่ยม {call}! ยานขนส่งลำแรกออกจากวงโคจรแล้ว'},
    {w:'droid',t:'วี้ด-วี้ด! [ตรวจพบยานสกัดกั้นความเร็วสูง พวกมันชอบดิ่งพุ่งเข้าหาเราครับ!]'},
    {w:'cmd',t:'ตามไปสกัดพวกมันที่เนบิวลาม่วง เตรียมกระโดดสู่ไฮเปอร์สเปซ!'},
  ],
  s2pre:[
    {w:'wing',t:'มาแล้ว! ยานสกัดกั้นพวกนั้นจะดิ่งลงมาหาเรา หลบให้ดีนะ!'},
  ],
  s2post:[
    {w:'droid',t:'บู๊ป...บี๊บ? [ยานศัตรูที่เหลือหนีเข้าไปในทุ่งดาวเคราะห์น้อย]'},
    {w:'wing',t:'ตามไปเลย! อย่าให้พวกมันได้รวมพล'},
  ],
  s3pre:[
    {w:'droid',t:'บี๊บ-บี๊บ-บู๊ป! [โอกาสบินผ่านทุ่งดาวเคราะห์น้อยอย่างปลอดภัยคือ 1 ต่อ 3,720 ครับ!]'},
    {w:'wing',t:'ไม่ต้องบอกตัวเลขพวกนั้น! ใช้หินพวกนี้เป็นที่กำบังกระสุนซะ'},
  ],
  s3post:[
    {w:'cmd',t:'{call} เรดาร์จับวัตถุขนาดมหึมาได้... มันคือเรือพิฆาตดวงดาว!'},
  ],
  s4pre:[
    {w:'villain',t:'ฝ่ายกบฏผู้น่าสมเพช... คิดว่ายานลำจิ๋วจะหยุดเรือพิฆาตของข้าได้งั้นหรือ'},
    {w:'villain',t:'ข้าคือจอมพลวาร์คัส และวันนี้ฐานของพวกเจ้าจะกลายเป็นฝุ่นดาว'},
    {w:'cmd',t:'{call} ทำลายป้อมปืนก่อน แล้วยิงโดมเกราะทั้งสองบนสะพานบังคับการ!'},
    {w:'droid',t:'บี๊บ! [เมื่อโดมพังหมด สะพานบังคับการจะเปิดรับการโจมตีครับ]'},
  ],
  s4post:[
    {w:'cmd',t:'เรือพิฆาตถูกทำลายแล้ว!! ยานขนส่งชุดที่สองออกเดินทางได้'},
    {w:'villain',t:'เจ้าชนะแค่การรบ... ไม่ใช่สงคราม'},
  ],
  s5pre:[
    {w:'wing',t:'{name}! มียานลำหนึ่งพุ่งตรงมาเร็วมาก ไม่เคยเห็นความเร็วแบบนี้มาก่อน—',fx:'aceStrike'},
    {w:'wing',t:'อ๊ากกก—! เครื่องยนต์ถูกยิง! ฉันคุมยานไม่อยู่แล้ว—!'},
    {w:'cmd',t:'ไวเปอร์!! ...เราเสียไวเปอร์ไปแล้ว'},
    {w:'villain',t:'เพื่อนของเจ้าบินได้ดี แต่ยังไม่ดีพอ เอซของข้าจะส่งเจ้าตามไปเอง'},
    {w:'droid',t:'บี๊บ... [ผมเสียใจด้วยครับ... ล็อกเป้ายานเอซไว้ให้แล้ว]'},
  ],
  s5post:[
    {w:'cmd',t:'เอซของจักรวรรดิถูกยิงตกแล้ว! ไวเปอร์คงภูมิใจในตัวนาย'},
    {w:'droid',t:'วี้ดดด!! [ตรวจพบพลังงานมหาศาลหลังดวงจันทร์!]'},
  ],
  s6pre:[
    {w:'cmd',t:'นั่นมัน... สถานีรบมรณะ! มันกำลังชาร์จอาวุธหลักเล็งมาที่เคลรอน-4!'},
    {w:'villain',t:'จงดูพลังทำลายล้างของสถานีนี้ให้เต็มตา... ก่อนที่ทุกอย่างจะสายเกินไป'},
    {w:'droid',t:'บี๊บ-บู๊ป! [จุดอ่อนคือช่องระบายความร้อนใต้สถานี มันเปิดเฉพาะตอนชาร์จอาวุธเท่านั้น!]'},
    {w:'cmd',t:'หลบลำแสงสีเขียวให้ได้ แล้วยิงเข้าช่องระบาย... ทุกชีวิตฝากไว้กับนายแล้ว {call}'},
  ],
  s6force:[
    {w:'spirit',t:'{name}... หลับตาลง... อย่าเชื่อเครื่องมือ จงเชื่อในพลัง'},
    {w:'droid',t:'บี๊บ?! [ระบบเล็งเป้าถูกปิด! แต่พลังของคุณ... เต็มเปี่ยมเลยครับ!]'},
    {w:'spirit',t:'ปล่อยให้พลังนำทาง... ตอนนี้แหละ!'},
  ],
  egg:[
    {w:'droid',t:'บี๊บ-บี๊บ-บี๊บ!! [ดาวทองครบ 11 ดวง! พิกัดลับปรากฏบนแผนที่... ภารกิจที่ 11 ที่ไม่มีใครเคยไปถึง!]'},
    {w:'spirit',t:'{name}... เส้นทางนี้เปิดให้เฉพาะผู้ที่ไม่ยอมแพ้ ขุมทรัพย์แห่งพลังรออยู่เบื้องหน้า'},
    {w:'cmd',t:'ไม่มีภารกิจนี้ในบันทึกเลย... ระวังตัวด้วย {call} กองเรือผู้พิทักษ์กำลังมา!'},
  ],
  eggpost:[
    {w:'spirit',t:'เจ้าค้นพบมันแล้ว... ขุมทรัพย์แห่งพลังเป็นของเจ้า'},
    {w:'droid',t:'วู้-ฮู้!! [ได้รับ 1,000,000 แต้ม!! ผมจะไปบอกใครดีเนี่ย!]'},
    {w:'cmd',t:'เหลือเชื่อจริง ๆ {name}... กลับเข้าสู่เส้นทางภารกิจเดิมได้!'},
  ],
  eggagain:[
    {w:'spirit',t:'เจ้าเคยมาที่นี่แล้ว... ขุมทรัพย์ใหญ่มอบให้ได้เพียงครั้งเดียว'},
    {w:'droid',t:'บี๊บ! [แต่ผมแอบเก็บโบนัสเล็ก ๆ มาให้ +11,111 แต้ม!]'},
  ],
  s6post:[
    {w:'cmd',t:'สถานีรบมรณะถูกทำลายแล้ว!!! ยานขนส่งลำสุดท้ายปลอดภัย!'},
    {w:'droid',t:'บี๊บ-บี๊บ-วู้ฮู้!! [เราทำได้แล้ว! เราทำได้แล้ว!]'},
    {w:'villain',t:'ไม่... เป็นไปไม่ได้... นี่ยังไม่จบ ฝ่ายกบฏ...!'},
    {w:'cmd',t:'กลับฐานเถอะ {name} {squad}จะจดจำวันนี้ตลอดไป'},
  ],
};

/* opening crawl (~40s, skippable) */
St.crawl=function(v){
  return new Promise(res=>{
    E.crawl.innerHTML=`<div class="sw-intro">นานมาแล้ว ในกาแล็กซีอันไกลโพ้น....</div>
      <div class="sw-logo">STAR<br>REBELS</div>
      <div class="sw-stagec"><div class="sw-crawltext">
        <p class="ep">ภาค ๑</p><h3>กองเรือเงา</h3>
        <p>ยุคแห่งความมืดปกคลุมทั่วกาแล็กซี กองทัพจักรวรรดิภายใต้การบัญชาของจอมพลวาร์คัสผู้โหดเหี้ยม ได้ค้นพบที่ตั้งฐานลับของฝ่ายกบฏบนดวงจันทร์น้ำแข็ง เคลรอน-4</p>
        <p>ขณะที่ยานขนส่งกำลังอพยพผู้คนนับพันออกจากฐาน ${esc(v.squad)}ได้รับคำสั่งให้ขึ้นบินสกัดกองเรือศัตรู นำโดยนักบินฝีมือดีผู้ไม่เคยยอมแพ้ — ${esc(v.name)}</p>
        <p>แต่ในเงามืดหลังกองเรือนั้น จักรวรรดิได้ซ่อนอาวุธที่ทรงพลังที่สุดเท่าที่กาแล็กซีเคยพบเห็นเอาไว้ และเวลาของฝ่ายกบฏกำลังจะหมดลง....</p>
      </div></div>`;
    E.crawl.classList.add('on'); E.skip.style.display='block';
    const t1=setTimeout(()=>{ AU.fanfare(); AU.music('calm'); },5400);
    let done=false, untrack=()=>{};
    const finish=()=>{ if(done) return; done=true; clearTimeout(t1); clearTimeout(t2);
      E.crawl.classList.remove('on'); E.crawl.innerHTML=''; E.skip.style.display='none'; E.skip.onclick=null; untrack(); res(); };
    const t2=setTimeout(finish,40500);
    E.skip.onclick=()=>finish(); untrack=track(finish);
  });
};

/* dialogue: typewriter text + animated hologram portrait; tap = next, auto-advances */
St.talk=function(key,v){
  const lines=typeof key==='string'?SCRIPTS[key]:key;
  if(!lines||!lines.length) return Promise.resolve();
  return new Promise(res=>{
    const box=E.talk, pc=E.portrait.getContext('2d');
    let i=0, cur=null, full='', shown=0, typing=0, auto=0, raf=0, done=false, untrack=()=>{};
    const pace=()=>Math.max(1900,full.length*55);
    const draw=()=>{ if(cur) SW.art.portrait(pc,cur.w,performance.now()/1000,E.portrait.width,E.portrait.height); raf=requestAnimationFrame(draw); };
    const next=()=>{
      clearInterval(typing); clearTimeout(auto); typing=0;
      if(i>=lines.length) return finish();
      cur=lines[i++]; full=fill(cur.t,v); shown=0;
      const who=WHO[cur.w]; box.className='sw-talk on '+who.c; E.who.textContent=who.n; E.line.textContent='';
      if(cur.w==='droid') AU.droid(7);
      if(cur.fx&&St.onCue) St.onCue(cur.fx,false);
      typing=setInterval(()=>{
        shown=Math.min(full.length,shown+2); E.line.textContent=full.slice(0,shown);
        if(cur.w!=='droid'&&shown%6===0) AU.tick();
        if(shown>=full.length){ clearInterval(typing); typing=0; auto=setTimeout(next,pace()); }
      },28);
    };
    const finish=()=>{
      if(done) return; done=true; clearInterval(typing); clearTimeout(auto); cancelAnimationFrame(raf);
      for(let j=i;j<lines.length;j++) if(lines[j].fx&&St.onCue) St.onCue(lines[j].fx,true);   // skipped story beats still happen
      box.className='sw-talk'; box.onclick=null; E.skip.style.display='none'; E.skip.onclick=null; untrack(); res();
    };
    box.onclick=()=>{ if(typing){ clearInterval(typing); typing=0; E.line.textContent=full; auto=setTimeout(next,pace()); } else next(); };
    E.skip.style.display='block'; E.skip.onclick=()=>finish(); untrack=track(finish);
    draw(); next();
  });
};

St.banner=function(big,sub,cls=''){
  E.msg.classList.remove('show'); void E.msg.offsetWidth;
  E.msg.innerHTML=(big?`<div class="big ${cls}">${esc(big)}</div>`:'')+(sub?`<div class="sub">${esc(sub)}</div>`:'');
  E.msg.classList.add('show');
};

St.medal=function(v){
  return new Promise(res=>{
    E.medal.innerHTML=`<div class="mb"><div class="rib"></div><div class="md">★</div>
      <h2>เหรียญวีรชนแห่งกาแล็กซี</h2>
      <p>มอบแด่ <b>${esc(v.name)}</b> · ${esc(v.squad)}</p>
      <p>ผู้ปกป้องฐานเคลรอน-4 และผู้ทำลายสถานีรบมรณะ</p>
      <div class="sc">${Number(v.score).toLocaleString()}</div>
      <button type="button">รับเหรียญ ✦</button></div>`;
    E.medal.classList.add('on'); AU.fanfare();
    let done=false, untrack=()=>{};
    const finish=()=>{ if(done) return; done=true; clearTimeout(t); E.medal.classList.remove('on'); E.medal.innerHTML=''; untrack(); res(); };
    const t=setTimeout(finish,10000);
    E.medal.querySelector('button').onclick=finish; untrack=track(finish);
  });
};
St.hideAll=()=>{ St.abort(); if(E){ E.msg.classList.remove('show'); E.msg.innerHTML=''; } };
})();
