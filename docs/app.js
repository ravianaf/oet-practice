'use strict';
const $=i=>document.getElementById(i), STORE='oet3';
let D={}; try{D=JSON.parse(localStorage.getItem(STORE))||{}}catch(e){}
D.ans=D.ans||{}; D.hist=D.hist||[]; D.flags=D.flags||{}; D.talk=D.talk||{};
const save=()=>{try{localStorage.setItem(STORE,JSON.stringify(D))}catch(e){}};
const MOD={L:['Listening','Three recordings, 42 questions.'],R:['Reading','Part A (15 minutes), then Parts B and C (45 minutes).'],W:['Writing','One referral letter. Type it or upload photos of it.'],S:['Speaking','Two role plays with a partner.']};
const RULES={L:['About 40 minutes.','Each recording plays once. No pause or rewind.','2 minutes to check answers at the end.'],R:['Part A: 15 minutes, then it closes.','Parts B and C: 45 minutes.'],W:['5 minutes reading, then 40 minutes writing.','Writing on paper? Upload photos when time ends.'],S:['Two role plays, each 3 minutes preparation and 5 minutes speaking.','You need a partner.'],F:['Listening, Reading, Writing and Speaking, in that order.','About 2 hours 45 minutes. You may pause only between sections.','You need headphones and a speaking partner.']};
const AUDIO=['Listening_Part_A','Listening_Part_B','Listening_Part_C'];
let viewing='home', selected='L', pending=null, photos=[], beginNo=null;

function show(v){
  if((v==='modules'||v==='module')&&!D.goal)v='home';
  if(v==='test'&&!D.run)v='modules';
  if(v!=='test')hush(); viewing=v; menu(false);
  ['home','modules','module','test','guide','feedback','grade'].forEach(s=>$(s).hidden=s!==v);
  document.querySelectorAll('nav [data-go]').forEach(b=>b.dataset.go===v?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  document.body.classList.toggle('exam',v==='test');
  if(v==='modules')history_();
  render(); scrollTo(0,0);
}
function history_(){
  $('hist').innerHTML=D.hist.length?'<div class="tw"><table><tr><th>Date</th><th>Module</th><th>Mode</th><th>Score</th></tr>'+D.hist.slice(-10).reverse().map(h=>`<tr><td>${h.d}</td><td>${MOD[h.m][0]}</td><td>${h.mode}</td><td>${h.s} / 42</td></tr>`).join('')+'</table></div>':'<p>No scores yet. They are saved on this device only.</p>';
}

/* ---- test runner ---- */
const cur=()=>D.run&&D.run.list[D.run.i];
function clearAnswers(list){
  list.forEach(m=>{
    if(m==='L'||m==='R')Object.keys(D.ans).concat(Object.keys(D.flags)).forEach(k=>{if(k[0]===m){delete D.ans[k];delete D.flags[k]}});
    if(m==='S'){D.talk={};drawTalk()}
    if(m==='W'){delete D.ans.letter;delete D.result;delete D.self;photos=[];$('thumbs').textContent='';$('photos').value='';$('fbk').textContent=''}
  });
  restore();
  document.querySelectorAll('.mark').forEach(e=>e.textContent='');
  ['L','R'].forEach(p=>{if(list.includes(p)){$('score'+p).textContent='';delete D['score'+p]}}); $('afterL').hidden=true; $('model').hidden=true;
}
function start(list,mode){
  /* a new writing test moves on to the next task if this one was already tried */
  if(mode==='mock'&&list.includes('W')&&(D.ans.letter||D.self))setTask((D.wt+1)%$('wsel').options.length);
  if(mode==='mock'&&list.includes('S')){if(D.spoke){D.st=(D.st+1)%5; drawSets()} D.spoke=1}
  if(mode==='mock'&&list.includes('L')){if(D.heard)newL(((D.lt||0)+1)%LT.length); D.heard=1}
  if(mode==='mock'&&list.includes('R')){if(D.read)newR(((D.rt||0)+1)%RT.length); D.read=1}
  clearAnswers(list); stopAudio();
  D.run={list,mode,i:0,pg:{}}; enter(); show('test');
}
function enter(){
  const r=D.run, m=cur(), now=Date.now(), mock=r.mode==='mock';
  r.pg={}; r.stage=!mock?'free':{L:'audio',R:'A',W:'read',S:'p1'}[m];
  r.end=mock?({R:15,W:5,S:3}[m]||0)*60000+now:0; r.track=0; r.pos=0;
  if(!r.end||m==='L')r.end=0;
  save(); if(r.stage==='audio')play();
}
function go(stage,minutes){D.run.pg={}; D.run.stage=stage; D.run.end=minutes?Date.now()+minutes*60000:0; save(); render(); scrollTo(0,0)}
function advance(){
  hush();
  const r=D.run, m=cur(), s=r.stage;
  if(s==='audio'){stopAudio(); return go('check',2)}
  if(m==='R'&&s==='A')return go('BC',45);
  if(m==='W'&&s==='read')return go('write',40);
  if(m==='S'&&s==='p1')return go('s1',5);
  if(m==='S'&&s==='s1')return go('p2',3);
  if(m==='S'&&s==='p2')return go('s2',5);
  if(s==='next'){r.i++; enter(); return render()}
  stopAudio();
  if(m==='L'||m==='R')mark(m,false);
  go(r.i<r.list.length-1?'next':'done',0);
}
function play(){
  const a=$('a_'+AUDIO[D.run.track]);
  a.onended=()=>{if(!D.run||D.run.stage!=='audio')return; D.run.track++; D.run.pos=0; if(D.run.track<3)(D.run.pg||(D.run.pg={})).L=D.run.track; if(D.run.track<3){save();play();render()}else advance()};
  a.ontimeupdate=()=>{if(D.run&&D.run.stage==='audio'){D.run.pos=a.currentTime; save()}};
  const startAt=D.run.pos||0;
  if(Math.abs(a.currentTime-startAt)>1)a.currentTime=startAt;
  a.play().then(render).catch(render);
}
function stopAudio(){AUDIO.forEach(f=>{const a=$('a_'+f);a.onended=a.ontimeupdate=null;a.pause();a.currentTime=0})}
/* profession, writing task and speaking set */
const PROFS=Object.assign({med:['Medicine','doctor'],nur:['Nursing','nurse']},SETS.P);
D.prof=D.prof||(D.goal||'').slice(4); if(!PROFS[D.prof])D.prof='med'; D.wt=D.wt||0; D.st=D.st||0; D.letters=D.letters||{};
const keepLetter=()=>{D.letters[D.prof+D.wt]=D.ans.letter||''};
const loadLetter=()=>{D.ans.letter=D.letters[D.prof+D.wt]||''; delete D.self; $('model').hidden=true; save(); restore()};
function setTask(n){keepLetter(); D.wt=n; loadLetter()}
function setProf(p){if(p!==D.prof){keepLetter(); D.prof=p; D.wt=0; D.st=0; D.talk={}; loadLetter()} D.goal='oet-'+p; drawSets(); save()}
const esc=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;');
function addSets(){
  Object.keys(SETS.W).forEach(p=>SETS.W[p].forEach((w,i)=>{
    const n=i+(p==='med'?3:0);
    [['.wtask',w.task,'wtask'],['.wm',w.model,'wm']].forEach(([sel,html,cls])=>{
      const all=document.querySelectorAll(sel), d=document.createElement('div'); d.className=cls; d.dataset.p=p; d.dataset.t=n; d.hidden=true; d.innerHTML=html; all[all.length-1].after(d)})}));
  ['s1','s2'].forEach(id=>{const box=$(id), o=document.createElement('div'); o.className='orig'; while(box.firstChild)o.append(box.firstChild); const alt=document.createElement('div'); alt.className='alt'; box.append(o,alt)});
}
function drawSets(){
  const med=D.prof==='med', titles=(med?['Referral to a gastroenterologist','Referral to a dietitian','Discharge letter to a GP']:[]).concat(SETS.W[D.prof].map(w=>w.title));
  $('wsel').innerHTML=titles.map((t,i)=>`<option value="${i}">${i+1}. ${esc(t)}</option>`).join(''); $('wsel').value=D.wt;
  const sp=(med?[null]:[]).concat(SETS.S[D.prof]);
  $('ssel').innerHTML=sp.map((x,i)=>`<option value="${i}">Set ${i+1}</option>`).join(''); $('ssel').value=D.st;
  const set=sp[D.st];
  ['s1','s2'].forEach((id,i)=>{const o=$(id).querySelector('.orig'), alt=$(id).querySelector('.alt'); o.hidden=!!set; alt.hidden=!set;
    if(set){const r=set[i]; alt.innerHTML=`<h3>Role play ${i+1}: ${esc(r.title)}</h3><p><strong>Candidate card.</strong> ${esc(r.card)}</p><p>Tasks:</p><ul>${r.tasks.map(t=>'<li>'+esc(t)+'.</li>').join('')}</ul><details class="partner"><summary>Partner card (open only if you are playing the patient or relative)</summary><p>${esc(r.partner)}</p></details>`}});
  document.querySelectorAll('.profname').forEach(e=>e.textContent='OET '+PROFS[D.prof][0]);
  document.querySelectorAll('.role').forEach(e=>e.textContent=PROFS[D.prof][1]);
}
let DUR=[708,428,732];
const fmt=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
function render(){
  const r=D.run, on=!!r&&viewing==='test';
  $('navTest').hidden=!r; $('bar').hidden=!on; if(!r)return;
  const m=cur(), s=r.stage, mock=r.mode==='mock', over=s==='done'||s==='next';
  document.body.classList.toggle('locked',mock&&s!=='done');
  ['L','R','W','S'].forEach(x=>$(x).hidden=!(x===m&&s!=='next'));
  if(s==='done'){r.list.forEach(x=>$(x).hidden=false)}
  pages(); $('modelbox').hidden=!(D.result||D.self);
  $('selfdone').hidden=!!D.self||(mock&&(s==='read'||s==='write'));
  document.querySelectorAll('.ai').forEach(a=>{a.querySelector('[data-debrief]').hidden=mock&&s!=='done'; a.hidden=mock&&(s==='p1'||s==='p2')});
  $('afterL').hidden=!(r.list.includes('L')&&(s==='done'||(!mock&&D.run.marked)));
  AUDIO.forEach(f=>{const a=$('a_'+f); a.hidden=mock&&s!=='done'});
  const lockW=mock&&(s==='read'||s==='done'||s==='next');
  $('letter').readOnly=lockW; $('upbox').hidden=mock&&(s==='read'||s==='write');
  document.querySelectorAll('[data-check]').forEach(b=>b.hidden=mock&&(s==='read'||s==='write'));
  $('s1').hidden=mock&&(s==='p2'||s==='s2'); $('s2').hidden=mock&&(s==='p1'||s==='s1'); $('s3').hidden=mock&&s!=='done';
  const st=$('status'); let msg='';
  if(s==='audio'){const a=$('a_'+AUDIO[r.track]), at=Math.floor(a.currentTime); msg=`<b>Recording ${r.track+1} of 3</b> ${a.paused?'<button data-resume>Play recording</button>':'is playing. Answer as you listen.'}<br><progress max="${DUR[r.track]}" value="${at}"></progress> ${fmt(at)} / ${fmt(DUR[r.track])}`}
  if(s==='check')msg='Check your answers.';
  if(s==='read')msg='Reading time: read the case notes. You cannot write yet.';
  if(s==='write')msg='Writing time.';
  if(s==='p1'||s==='p2')msg='Preparation time. Read the candidate card.';
  if(s==='s1'||s==='s2')msg='Speak now.';
  if(s==='next')msg=`<b>${MOD[m][0]} finished.</b> Next: ${MOD[r.list[r.i+1]][0]}. <button class="primary" data-next>Begin next section</button>`;
  if(s==='done')msg='<b>Finished.</b> '+r.list.filter(x=>x==='L'||x==='R').map(x=>MOD[x][0]+': '+(D['score'+x]??'-')+' / 42').join(' &middot; ')+(r.list.includes('L')||r.list.includes('R')?' (raw marks, not OET grades). ':'')+(r.list.includes('W')?'You can now compare your letter with the model. ':'')+'<button data-go="modules">Back to modules</button>';
  st.hidden=!msg; if(st.dataset.msg!==msg){st.dataset.msg=msg; st.innerHTML=msg}
  $('barTitle').textContent=MOD[m][0]+(mock?' mock':' practice');
  const keys=Object.keys(KEY).filter(k=>k[0]===m);
  $('barCount').textContent=keys.length?keys.filter(k=>D.ans[k]).length+' / '+keys.length+' answered':'';
  let left=r.end&&!over?Math.ceil((r.end-Date.now())/1000):null;
  /* listening: time left = rest of the recordings plus 2 minutes to check */
  if(s==='audio')left=DUR.slice(r.track).reduce((x,y)=>x+y,0)-Math.floor($('a_'+AUDIO[r.track]).currentTime)+120;
  $('clock').textContent=left===null?'':fmt(Math.max(0,left))+' left';
  $('wsel').value=D.wt; $('ssel').value=D.st; $('wsel').disabled=$('ssel').disabled=$('rsel').disabled=$('lsel').disabled=mock&&s!=='done';
  document.querySelectorAll('.wtask,.wm').forEach(e=>e.hidden=e.dataset.p!==D.prof||+e.dataset.t!==D.wt);
  $('finish').hidden=!mock||over;
}
setInterval(()=>{const r=D.run; if(!r)return; if(r.end&&!['done','next'].includes(r.stage)&&Date.now()>=r.end)advance(); else render()},500);

/* ---- pages, question numbers and flags ---- */
function allowed(p){const s=D.run.stage, all=[...$(p).querySelectorAll('.page')];
  return p==='R'&&s==='A'?all.slice(0,1):p==='R'&&s==='BC'?all.slice(1):all}
const field=k=>$(k)||document.querySelector('#test [name="'+k+'"]');
function pages(){
  const r=D.run;
  ['L','R'].forEach(p=>{
    const all=[...$(p).querySelectorAll('.page')], ok=allowed(p), i=Math.min((r.pg||{})[p]||0,ok.length-1), now=ok[i];
    all.forEach(x=>x.hidden=x!==now);
    const nums=Object.keys(KEY).filter(k=>k[0]===p&&now.contains(field(k)));
    const html='<div class="nums">'+nums.map(k=>`<button data-q="${k}" class="${D.ans[k]?'done ':''}${D.flags[k]?'flagged':''}">${k.slice(1)}</button>`).join('')+'</div>'+
      `<div class="turn"><button data-page="-1" ${i?'':'disabled'}>&larr; Back</button><span>${ok.map((x,n)=>`<button data-to="${n}" ${n===i?'aria-current="page"':''}>Part ${x.dataset.page}</button>`).join('')}</span><button data-page="1" ${i<ok.length-1?'':'disabled'}>Next &rarr;</button></div>`;
    const g=$('pager'+p); if(g.dataset.h!==html){g.dataset.h=html; g.innerHTML=html}
  });
}
function turn(p,n){(D.run.pg||(D.run.pg={}))[p]=n; save(); render(); $(p).scrollIntoView(); scrollBy(0,-150)}
function flags(){
  for(const k of Object.keys(KEY)){
    if(document.querySelector('[data-flag="'+k+'"]'))continue;
    const b=document.createElement('button'); b.className='flag'; b.dataset.flag=k; b.textContent='\u2691'; b.title='Flag question '+k.slice(1); b.setAttribute('aria-label',b.title);
    const t=$(k); if(t)$('m'+k).after(b); else field(k).closest('fieldset').querySelector('legend').append(b);
  }
}
const drawFlags=()=>document.querySelectorAll('.flag').forEach(b=>b.setAttribute('aria-pressed',!!D.flags[b.dataset.flag]));

/* ---- extra reading tests: swap the three pages and the R part of the key ---- */
const R1={pages:[...$('R').querySelectorAll('.page')].map(x=>x.innerHTML),key:Object.fromEntries(Object.entries(KEY).filter(e=>e[0][0]==='R'))};
const RT=['pressure injuries'].concat(RSETS.map(t=>t.topic));
RT.forEach((t,i)=>$('rsel').add(new Option('Test '+(i+1)+': '+t,i)));
function rbuild(t){
  const key={}; let n=0;
  const mk=k=>`<span class="mark" id="mR${k}"></span>`;
  const input=k=>`<input type="text" id="R${k}" aria-label="Question ${k}" autocomplete="off" spellcheck="false">${mk(k)}`;
  const mc=(stem,o,ans)=>{const k=++n; key['R'+k]=ans; return `<fieldset><legend><b>${k}.</b> ${stem} ${mk(k)}</legend>`+o.map((x,i)=>{const v='ABCD'[i]; return `<label><input type="radio" name="R${k}" id="R${k}${v}" value="${v}"> ${v}. ${x}</label>`}).join('')+'</fieldset>'};
  let A=`<h2 class="band">Reading sub-test &ndash; Part A</h2><h3>Part A: ${t.topic} (15 minutes)</h3>`+t.a.map(([h,b])=>`<p><strong>${h}</strong></p>${b}`).join('');
  A+='<p><strong>Questions 1\u20137.</strong> In which text (A, B, C or D) can you find information about</p>';
  t.match.forEach(([q,v])=>{const k=++n; key['R'+k]=v; A+=`<p class="q"><b>${k}.</b> ${q} <select id="R${k}" aria-label="Question ${k}"><option value="">\u2013</option><option>A</option><option>B</option><option>C</option><option>D</option></select>${mk(k)}</p>`});
  A+='<p><strong>Questions 8\u201314.</strong> Answer each question with a word or short phrase from the texts.</p>';
  t.short.forEach(([q,v])=>{const k=++n; key['R'+k]=v; A+=`<p class="q"><b>${k}.</b> ${q} ${input(k)}</p>`});
  A+='<p><strong>Questions 15\u201320.</strong> Complete each sentence with a word or short phrase from the texts.</p>';
  t.comp.forEach(([x,y,v])=>{const k=++n; key['R'+k]=v; A+=`<p class="q"><b>${k}.</b> ${x} ${input(k)} ${y==='.'?'':y}</p>`});
  const B='<h2 class="band">Reading sub-test &ndash; Part B</h2><p>Choose A, B or C.</p>'+t.b.map(([h,text,stem,o,ans],i)=>`<p><strong>Extract ${i+1}. ${h}</strong><br>${text}</p>`+mc(stem,o,ans)).join('');
  const C='<h2 class="band">Reading sub-test &ndash; Part C</h2>'+t.c.map(([h,ps,qs],i)=>{const from=n+1; const q=qs.map(x=>mc(...x)).join(''); return `<div class="split"><div class="passage"><h3>Part C: text ${i+1} (questions ${from}\u2013${n})</h3><p><strong>${h}</strong></p>${ps.map(p=>'<p>'+p+'</p>').join('')}</div><div class="qs">${q}</div></div>`}).join('');
  return {pages:[A,B,C],key};
}
function setR(i){
  D.rt=RSETS[i-1]?i:0;
  const t=D.rt?rbuild(RSETS[D.rt-1]):R1;
  $('R').querySelectorAll('.page').forEach((x,n)=>x.innerHTML=t.pages[n]);
  Object.keys(KEY).filter(k=>k[0]==='R').forEach(k=>delete KEY[k]); Object.assign(KEY,t.key);
  $('rsel').value=D.rt; $('pagerR').dataset.h=''; flags(); drawFlags(); restore(); save();
}
/* answers belong to one test, so changing test clears them */
function newR(i){clearAnswers(['R']); if(D.run){D.run.pg={}; D.run.marked=false} setR(i)}

/* ---- extra listening tests: swap pages, audio, scripts and the L part of the key ---- */
const L1={pages:[...$('L').querySelectorAll('.page')].map(x=>[...x.children].filter(c=>c.tagName!=='H2'&&c.tagName!=='AUDIO').map(c=>c.outerHTML).join('')),
  key:Object.fromEntries(Object.entries(KEY).filter(e=>e[0][0]==='L')),scripts:$('afterL').innerHTML,dur:DUR.slice()};
const LT=['reflux and asthma'].concat(LSETS.map(t=>t.topic));
LT.forEach((t,i)=>$('lsel').add(new Option('Test '+(i+1)+': '+t,i)));
function setL(i){
  D.lt=LSETS[i-1]?i:0;
  const t=D.lt?LSETS[D.lt-1]:L1;
  stopAudio(); DUR=t.dur;
  $('L').querySelectorAll('.page').forEach((x,n)=>{
    [...x.children].forEach(c=>{if(c.tagName!=='H2'&&c.tagName!=='AUDIO')c.remove()});
    x.insertAdjacentHTML('beforeend',t.pages[n]);
    const a=x.querySelector('audio'), src=D.lt?'L'+(D.lt+1)+'_'+'ABC'[n]+'.mp3':AUDIO[n]+'.mp3'; if(a.getAttribute('src')!==src)a.setAttribute('src',src);
  });
  $('afterL').innerHTML=t.scripts;
  Object.keys(KEY).filter(k=>k[0]==='L').forEach(k=>delete KEY[k]); Object.assign(KEY,t.key);
  $('lsel').value=D.lt; $('pagerL').dataset.h=''; flags(); drawFlags(); restore(); save();
}
function newL(i){clearAnswers(['L']); if(D.run){D.run.pg={}; D.run.marked=false; D.run.pos=0} setL(i)}

/* ---- marking of L and R ---- */
const norm=s=>s.toLowerCase().replace(/[.,;]+$/,'').replace(/\s+/g,' ').trim();
function mark(p,practice){
  let n=0;
  for(const [k,a] of Object.entries(KEY)){
    if(k[0]!==p)continue;
    const g=D.ans[k]||''; const ok=a.split('|').some(x=>norm(x)===norm(g)); if(ok)n++;
    const m=$('m'+k); m.textContent=ok?'\u2713':'\u2717 '+a.split('|')[0]; m.className='mark '+(ok?'ok':'no');
  }
  D['score'+p]=n; D.hist.push({d:new Date().toLocaleDateString(),m:p,mode:D.run.mode,s:n});
  $('score'+p).textContent='Score: '+n+' / 42';
  if(window.sb)window.sb.from('results').insert({test:'OET '+(p==='L'?'Listening ':'Reading ')+((p==='L'?D.lt:D.rt)+1||1),score:n,total:42}).then(()=>{},()=>{});
  if(practice)D.run.marked=true;
  /* in a timed mock, marks stay hidden until the whole test ends */
  save(); render();
}

/* ---- answers ---- */
function restore(){
  document.querySelectorAll('#test input[type=text],#test select:not(#wsel):not(#ssel):not(#rsel):not(#lsel),#letter').forEach(e=>e.value=D.ans[e.id]||'');
  document.querySelectorAll('#test input[type=radio]').forEach(e=>e.checked=D.ans[e.name]===e.value);
  document.querySelectorAll('#feedback select,#fText').forEach(e=>e.value=D.ans[e.id]||'');
  wc();
}
const words=()=>($('letter').value.trim().match(/\S+/g)||[]).length;
function wc(){$('wc').textContent=words()+' words'}
addEventListener('input',e=>{const x=e.target; if(x.id==='wsel'){setTask(+x.value); render(); return}
  if(x.id==='rsel'){newR(+x.value); render(); return}
  if(x.id==='lsel'){newL(+x.value); render(); return}
  if(x.id==='ssel'){D.st=+x.value; D.talk={}; drawSets(); save(); render(); return}
  if(x.type==='file'||(!x.id&&!x.name))return; D.ans[x.type==='radio'?x.name:x.id]=x.value; save(); if(x.id==='letter')wc(); render()});

/* ---- photos and letter check ---- */
$('photos').addEventListener('change',async e=>{
  photos=[]; $('thumbs').textContent='';
  for(const f of [...e.target.files].slice(0,3)){
    try{
      const bmp=await createImageBitmap(f), k=Math.min(1,1600/Math.max(bmp.width,bmp.height));
      const c=document.createElement('canvas'); c.width=bmp.width*k; c.height=bmp.height*k; c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
      const url=c.toDataURL('image/jpeg',0.8); photos.push(url.split(',')[1]);
      const im=new Image(); im.src=url; im.alt='Page '+photos.length; $('thumbs').append(im);
    }catch(err){const p=document.createElement('p'); p.textContent='Could not read '+f.name+'. Use a JPG or PNG photo.'; $('thumbs').append(p)}
  }
});
function add(tag,text){const e=document.createElement(tag); e.textContent=text; $('fbk').append(e); return e}
const MAX={purpose:3,content:7,conciseness:7,genre:7,organisation:7,language:7};
function showResult(){
  const j=D.result; $('fbk').textContent=''; if(!j)return;
  add('h3','AI practice feedback (not an official grade)'); add('p','Estimated grade: '+j.grade).className='score';
  Object.entries(MAX).forEach(([k,m])=>add('p',k+': '+j.scores[k]+' / '+m));
  if(j.transcript){add('h3','What was read from your photos'); add('p',j.transcript).style.whiteSpace='pre-wrap'}
  (j.issues||[]).forEach(i=>add('p','"'+i.quote+'": '+i.problem+' Better: '+i.fix));
  if((j.missing||[]).length)add('p','Missing: '+j.missing.join('; '));
}
let sample=null;
const cap=n=>window.claude&&window.claude.use?window.claude.use(n).catch(()=>null):Promise.resolve(null);
const sampleReady=cap('sample').then(x=>sample=x);
const why=e=>({not_granted:'Claude was not allowed on this page.',rate_limited:'Too many requests just now. Try again later.',image_rejected:'A photo could not be used. Take it again.',images_unavailable:'Photo checking is not available in this view.'})[e&&e.code]||'This did not work. Please try again.';
async function post(path,body){
  let res; try{res=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})}catch(e){throw new Error('This feature is not available on this copy of the site.')}
  const j=await res.json().catch(()=>null);
  if(!res.ok||!j)throw new Error(j&&j.error||'This feature is not available on this copy of the site.');
  return j;
}
async function markLetter(kind){
  await (window.claude?sampleReady:null);
  if(!sample)return post('api/mark',kind==='photo'?{images:photos}:{letter:$('letter').value});
  const prompt='';
  const opt={cache:false}; if(kind==='photo')opt.images=photos.map(b=>new Blob([Uint8Array.from(atob(b),c=>c.charCodeAt(0))],{type:'image/jpeg'}));
  try{return await sample.json(prompt,opt)}catch(e){throw new Error(why(e))}
}
async function check(kind,btn){
  delete D.result; save(); $('fbk').textContent=''; render();
  if(kind==='photo'&&!photos.length)return add('p','Choose your photos first.');
  if(kind==='typed'&&words()<50)return add('p','Write at least 50 words first.');
  btn.disabled=true; add('p','Checking. This can take a minute or two.');
  try{
    const j=await markLetter(kind);
    if(!j||!j.scores||!Object.entries(MAX).every(([k,m])=>j.scores[k]>=0&&j.scores[k]<=m))throw new Error('The marking came back incomplete. Please try again.');
    D.result=j; save(); showResult(); render();
  }catch(err){$('fbk').textContent=''; add('p',err.message)}
  btn.disabled=false;
}

/* ---- AI patient ---- */
let tts=null, dict=null, listening=null, activeMic=null;
cap('tts').then(x=>tts=x);
const Rec=!window.claude&&(window.SpeechRecognition||window.webkitSpeechRecognition);
const mics=()=>document.querySelectorAll('.mic').forEach(b=>b.hidden=!(dict||Rec));
cap('dictation').then(x=>{dict=x; mics(); if(!x)return;
  x.onFinal(({text})=>{if(activeMic){const i=activeMic.querySelector('.line'); i.value=(i.value+' '+text).trim()}});
  x.onState(({state})=>{if(activeMic)activeMic.querySelector('.mic').textContent=state==='listening'?'Stop':'\u{1F3A4} Speak'});
});
function mic(a){
  if(dict){if(listening){listening=null; dict.stop()} else{activeMic=a; listening=true; dict.start().catch(()=>{listening=null; a.querySelector('.aimsg').textContent='Microphone not available. Type instead.'})} return}
  if(listening){listening.stop(); return}
  const r=new Rec(); r.lang='en-GB'; r.interimResults=false; r.continuous=true; listening=r;
  const i=a.querySelector('.line'), b=a.querySelector('.mic');
  r.onresult=e=>{for(let n=e.resultIndex;n<e.results.length;n++)i.value=(i.value+' '+e.results[n][0].transcript).trim()};
  r.onerror=()=>{a.querySelector('.aimsg').textContent='Microphone not available. Type instead.'};
  r.onend=()=>{listening=null; b.textContent='\u{1F3A4} Speak'};
  b.textContent='Stop'; r.start();
}
function stopMic(){if(!listening)return; if(dict)dict.stop(); else listening.stop(); listening=null}
function mouth(a,on){a.querySelector('.face').classList.toggle('talking',on)}
function speak(a,text){
  if(!a.querySelector('.voice').checked)return;
  const c=a.dataset.card, end=()=>mouth(a,false);
  if(tts){mouth(a,true); tts.speak(text,{language:'en',voice:c==='1'?'airy':'rounded'}).then(end,end); return}
  if(!window.speechSynthesis)return;
  const u=new SpeechSynthesisUtterance(text); u.lang='en-GB'; u.onend=u.onerror=end; mouth(a,true); speechSynthesis.cancel(); speechSynthesis.speak(u);
}
function hush(){stopMic(); if(tts)tts.stop(); if(window.speechSynthesis)speechSynthesis.cancel()}
function drawTalk(){
  document.querySelectorAll('.ai').forEach(a=>{
    const box=a.querySelector('.chat'); box.textContent='';
    (D.talk[a.dataset.card]||[]).forEach(t=>{const p=document.createElement('p'); p.className=t.role; p.textContent=t.content; box.append(p)});
    box.scrollTop=box.scrollHeight;
    if(!D.talk[a.dataset.card]){a.querySelector('.debrief').textContent=''; a.querySelector('.aimsg').textContent='You start: greet your patient.'}
  });
}
async function say(a){
  const c=a.dataset.card, i=a.querySelector('.line'), msg=a.querySelector('.aimsg'), b=a.querySelector('[data-say]'), text=i.value.trim();
  if(!text||b.disabled)return; stopMic();
  const turns=D.talk[c]||(D.talk[c]=[]);
  if(turns.length>=40){msg.textContent='This role play is long enough. Get your feedback or start again.'; return}
  turns.push({role:'user',content:text}); i.value=''; drawTalk(); b.disabled=true; msg.textContent='The patient is thinking...';
  try{
    await (window.claude?sampleReady:null);
    let reply;
    if(sample){try{reply=(await sample([{role:'user',content:''},...turns],{cache:false})).text}catch(e){throw new Error(why(e))}}
    else reply=(await post('api/talk',{card:c,turns})).reply;
    if(D.talk[c]!==turns)return;
    turns.push({role:'assistant',content:reply}); save(); drawTalk(); msg.textContent=''; speak(a,reply);
  }catch(e){turns.pop(); i.value=text; drawTalk(); msg.textContent=e.message}
  finally{b.disabled=false}
}
async function debrief(a,btn){
  const c=a.dataset.card, turns=D.talk[c]||[], out=a.querySelector('.debrief');
  if(turns.filter(t=>t.role==='user').length<3){out.textContent='Say at least three things to the patient first.'; return}
  hush(); btn.disabled=true; out.textContent='Reading your role play...';
  try{
    await (window.claude?sampleReady:null);
    const script=turns.map(t=>(t.role==='user'?'DOCTOR: ':'PATIENT: ')+t.content).join('\n');
    if(sample){try{out.textContent=(await sample('',{cache:false})).text}catch(e){throw new Error(why(e))}}
    else out.textContent=(await post('api/debrief',{card:c,turns})).text;
  }catch(e){out.textContent=e.message}
  btn.disabled=false;
}
addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.classList.contains('line')){e.preventDefault(); say(e.target.closest('.ai'))}});

/* ---- clicks ---- */
function ask(title,rules,yes,no){
  pending=yes; beginNo=no||null; $('bTitle').textContent=title; $('bRules').innerHTML=rules.map(x=>'<li>'+x+'</li>').join(''); $('begin').showModal();
}
function menu(open){$('menu').hidden=!open; $('menuBtn').setAttribute('aria-expanded',open)}
function openModule(m){selected=m; $('mName').textContent=MOD[m][0]; $('mAbout').textContent=MOD[m][1]; show('module')}
$('bGo').onclick=()=>{$('begin').close(); pending&&pending()};
$('bNo').onclick=()=>$('begin').close();
$('mMock').onclick=()=>ask(MOD[selected][0]+' mock test',RULES[selected].concat('Your earlier answers for this module will be cleared.'),()=>start([selected],'mock'));
$('mPractice').onclick=()=>start([selected],'practice');
$('finish').onclick=()=>{const b=$('finish'); if(b.dataset.sure){delete b.dataset.sure; b.textContent='Finish section'; advance()}else{b.dataset.sure=1; b.textContent='Tap again to finish'; setTimeout(()=>{delete b.dataset.sure; b.textContent='Finish section'},4000)}};
addEventListener('click',e=>{
  const b=e.target.closest('button'); if(!b){if(!e.target.closest('#menu'))menu(false); return} const d=b.dataset, a=b.closest('.ai');
  if(b.id==='menuBtn')return menu($('menu').hidden);
  if(d.pick){menu(false); setProf(d.p||'med'); if(d.pick==='F'){show('modules'); document.querySelector('[data-mock]').click()} else openModule(d.pick); return}
  if(d.q){field(d.q).scrollIntoView({block:'center'}); field(d.q).focus({preventScroll:true})}
  if(d.flag){e.preventDefault(); D.flags[d.flag]=!D.flags[d.flag]; save(); drawFlags(); render()}
  if(d.page||d.to!==undefined){const p=b.closest('.pager').id.slice(-1); turn(p,d.to!==undefined?+d.to:((D.run.pg||{})[p]||0)+ +d.page)}
  if(a&&b.classList.contains('mic'))mic(a);
  if(d.say!==undefined)say(a);
  if(d.debrief!==undefined)debrief(a,b);
  if(d.again!==undefined){hush(); delete D.talk[a.dataset.card]; save(); drawTalk()}
  if(d.goal){setProf(d.goal.slice(4)); show('modules')}
  if(d.ielts){location.href=d.ielts==='academic-r'?'ielts-reading.html':d.ielts==='general-r'?'ielts-reading.html?v=general':d.ielts==='listening'?'ielts-listening.html':'ielts.html#'+d.ielts; return}
  if(d.go)show(d.go);
  if(d.mod)openModule(d.mod);
  if(d.mock)ask('Full mock test',RULES.F.concat('Your earlier answers will be cleared.'),()=>start(['L','R','W','S'],'mock'));
  if(d.mark)mark(d.mark,true);
  if(d.show){const x=$(d.show); x.hidden=!x.hidden}
  if(d.resume!==undefined)play();
  if(d.next!==undefined)advance();
  if(d.check)check(d.check,b);
  if(d.send!==undefined)send(b);
});
async function send(b){
  const o={subtest:$('fSub').value,difficulty:$('fDiff').value,useful:$('fUse').value,comment:$('fText').value.trim()};
  if(!o.useful&&!o.comment){$('fMsg').textContent='Add a rating or a comment first.';return}
  b.disabled=true;
  try{const {error}=await window.sb.from('feedback').insert(o); if(error)throw error; $('fMsg').textContent='Thank you. Your feedback was sent.'}
  catch(e){b.disabled=false; $('fMsg').textContent='Could not send. Sign in from the home page and try again, or copy the text below and send it to the person who shared this site.'; const c=$('fCopy'); c.hidden=false; c.value=Object.entries(o).map(x=>x.join(': ')).join('\n')}
}
$('selfdone').onclick=()=>{D.self=1; save(); render()};
/* the self-contained timer buttons from practice pages */
document.querySelectorAll('.timer').forEach(e=>e.parentElement.remove());
addSets(); drawSets(); setR(D.rt||0); setL(D.lt||0); flags(); drawFlags(); restore(); drawTalk(); showResult(); mics(); show(D.run&&!['done'].includes(D.run.stage)&&D.run.mode==='mock'?'test':'home');
/* GitHub Pages has no server, so hide what needs one */
document.body.classList.add('static');

/* only one recording plays at a time */
document.addEventListener('play',e=>{if(e.target.tagName==='AUDIO')document.querySelectorAll('audio').forEach(a=>{if(a!==e.target)a.pause()})},true);
