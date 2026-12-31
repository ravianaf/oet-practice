'use strict';
(()=>{
const q=i=>document.getElementById(i), D=window.IELTS, KEY='ielts1';
let saved={}; try{saved=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}
const gen=()=>location.hash==='#general';
const esc=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;');
const id=()=>(gen()?'g':'a')+q('mod').value+q('set').value;
function chart(c){
  const names=Object.keys(c.series), cols=['#10233f','#0f8b8d'], max=Math.ceil(Math.max(...names.flatMap(n=>c.series[n]))/10)*10;
  const W=360,H=220,L=34,B=24,w=W-L-8,h=H-B-18, y=v=>18+h-v/max*h, step=w/c.x.length;
  let s=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${c.unit}">`;
  for(let i=0;i<=4;i++){const v=max*i/4; s+=`<line x1="${L}" x2="${W-8}" y1="${y(v)}" y2="${y(v)}" stroke="#dde1e8"/><text x="${L-4}" y="${y(v)+4}" text-anchor="end">${v}</text>`}
  c.x.forEach((l,i)=>s+=`<text x="${L+step*(i+.5)}" y="${H-6}" text-anchor="middle">${l}</text>`);
  names.forEach((n,k)=>{const d=c.series[n];
    if(c.type==='line'){s+=`<polyline fill="none" stroke="${cols[k]}" stroke-width="2.5" points="${d.map((v,i)=>L+step*(i+.5)+','+y(v)).join(' ')}"/>`; d.forEach((v,i)=>s+=`<text x="${L+step*(i+.5)}" y="${y(v)-6}" text-anchor="middle" fill="${cols[k]}">${v}</text>`)}
    else d.forEach((v,i)=>{const bw=step*.36, x=L+step*i+step*.14+k*bw; s+=`<rect x="${x}" y="${y(v)}" width="${bw}" height="${v/max*h}" fill="${cols[k]}"/><text x="${x+bw/2}" y="${y(v)-4}" text-anchor="middle">${v}</text>`})});
  return `<p>${c.unit} &mdash; ${names.map((n,k)=>`<span style="color:${cols[k]}">&#9632; ${n}</span>`).join(' &nbsp; ')}</p>`+s+'</svg>';
}
/* the model answer unlocks after 50 words of the student's own */
function model(){
  const m=q('mod').value, t=m==='sp'?'':((window.IM||{})[(gen()?'gt':'ac')+m[1]]||[])[+q('set').value];
  const on=!!t&&q('ans').value.trim().split(/\s+/).filter(Boolean).length>=50;
  q('model').hidden=!on; if(!on)q('model').open=false; q('mtext').innerHTML=t?t.split('\n\n').map(p=>'<p>'+esc(p).replace(/\n/g,'<br>')+'</p>').join(''):'';
}
const list=()=>{const m=q('mod').value; return m==='sp'?D.speaking:D[(gen()?'gt':'ac')+m[1]]};
function draw(){
  stop();
  const m=q('mod').value, x=list()[+q('set').value], ul=a=>'<ul>'+a.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>';
  let h;
  if(m==='sp')h=`<h3>Part 1 (4–5 minutes)</h3>${ul(x.p1)}<h3>Part 2 (1 minute to prepare, up to 2 to speak)</h3><p><b>${esc(x.cue[0])}.</b> You should say:</p>${ul(x.cue.slice(1))}<h3>Part 3 (4–5 minutes)</h3>${ul(x.p3)}`;
  else if(m==='t2')h=`<p>Spend about 40 minutes on this task. Write at least 250 words.</p><p><b>${esc(x)}</b></p><p>Give reasons for your answer and include relevant examples from your own knowledge or experience.</p>`;
  else if(gen())h=`<p>Spend about 20 minutes on this task. Write at least 150 words.</p><p><b>${esc(x.ask)}</b></p><p>In your letter:</p>${ul(x.points)}<p>You do not need to write any addresses.</p>`;
  else h=`<p>Spend about 20 minutes on this task. Write at least 150 words.</p><p><b>${esc(x.ask)}</b></p><p>Summarise the information by selecting and reporting the main features, and make comparisons where relevant.</p>`+
    (x.chart?chart(x.chart):x.table?'<table>'+x.table.map((r,i)=>'<tr>'+r.map(c=>i?`<td>${c}</td>`:`<th>${c}</th>`).join('')+'</tr>').join('')+'</table><p class="small">Hours per week.</p>':'<ol>'+x.steps.map(t=>'<li>'+t+'</li>').join('')+'</ol>');
  q('task').innerHTML=h;
  q('write').hidden=m==='sp'; q('ans').value=saved[id()]||''; count();
  q('start').textContent=m==='sp'?'Start Part 2 timer':'Start timer';
  q('marks').innerHTML=m==='sp'?'<p>Four equal criteria: fluency and coherence; lexical resource; grammatical range and accuracy; pronunciation.</p>':'<p>Four equal criteria: '+(m==='t1'?'task achievement':'task response')+'; coherence and cohesion; lexical resource; grammatical range and accuracy. Task 2 counts twice as much as Task 1.</p>';
}
function count(){q('count').textContent=(q('ans').value.trim().match(/\S+/g)||[]).length+' words'}
let timer=null;
function stop(){clearInterval(timer); timer=null; q('clock').textContent=''}
function run(secs,label,then){
  const end=Date.now()+secs*1000;
  const tick=()=>{const s=Math.max(0,Math.round((end-Date.now())/1000)); q('clock').textContent=label+' '+Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); if(!s){clearInterval(timer); if(then)then(); else q('clock').textContent='Time is up'}};
  clearInterval(timer); timer=setInterval(tick,500); tick();
}
q('start').onclick=()=>{const m=q('mod').value; if(m==='sp')run(60,'Prepare',()=>run(120,'Speak')); else run(m==='t1'?1200:2400,'Time left')};
q('ans').oninput=()=>{saved[id()]=q('ans').value; try{localStorage.setItem(KEY,JSON.stringify(saved))}catch(e){} count(); model()};
function start(){
  q('ver').textContent=gen()?'General Training':'Academic';
  q('set').innerHTML=[1,2,3,4,5].map(n=>`<option value="${n-1}">Set ${n}</option>`).join(''); draw();
}
q('mod').onchange=()=>{q('set').value=0; draw(); model()}; q('set').onchange=()=>{draw(); model()}; addEventListener('hashchange',()=>{start(); model()});
start(); model();
/* signed-out visitors go to the home page to sign in */
const c=window.AUTH||{};
if(c.url&&c.key){
  document.querySelector('main').hidden=true;
  const s=document.createElement('script'); s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
  s.onload=async()=>{const {data}=await window.supabase.createClient(c.url,c.key).auth.getSession(); if(!data.session)location.replace('./'); else if(window.guard(data.session))document.querySelector('main').hidden=false};
  s.onerror=()=>{document.body.textContent='Sign-in could not load. Check your connection and refresh.'};
  document.head.append(s);
}
})();
