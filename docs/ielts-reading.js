'use strict';
(()=>{
const q=i=>document.getElementById(i), GT=/v=general/.test(location.search), KEY=GT?'ielts-gr':'ielts-r', UNIT=GT?'Section':'Passage';
let S={t:0,a:{}}; try{S=Object.assign(S,JSON.parse(localStorage.getItem(KEY))||{})}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const esc=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;');
const T=GT?window.IG:window.IR;
if(GT){document.title='IELTS General Training Reading practice'; document.querySelector('h1').textContent='IELTS General Training Reading'; document.querySelector('h1+p').textContent='Original practice tests: 3 sections, 40 questions. The texts are shorter than in the real exam, so set yourself 45 minutes rather than 60. Not affiliated with IELTS.'; document.querySelector('main>p a').href='ielts.html#general'} if(!T[S.t])S.t=0;
let page=0, timer=null;
const ans=()=>S.a[S.t]||(S.a[S.t]={});
function render(){
  let n=0; const marks=ans();
  q('body').innerHTML=T[S.t].map((p,pi)=>{
    const letters=p.groups.some(g=>g.type==='match'||g.type==='which');
    let h=`<section class="passage" data-p="${pi}"><div class="box2"><h2>${UNIT} ${pi+1}: ${esc(p.title)}</h2>`+p.paras.map((x,i)=>`<p>${letters?'<b>'+'ABCDEFGH'[i]+'</b> ':''}${esc(x)}</p>`).join('')+'</div>';
    p.groups.forEach(g=>{
      h+=`<h3>Questions ${n+1}&ndash;${n+g.items.length}</h3><p>${g.instr}</p>`;
      if(g.options)h+='<ul class="opts">'+g.options.map(o=>`<li><b>${o[0]}</b> ${esc(o[1])}</li>`).join('')+'</ul>';
      g.items.forEach(it=>{
        const k=++n, v=marks[k]||'', id='q'+k; let c;
        if(g.type==='gap')c=`<input type="text" id="${id}" data-k="${k}" autocomplete="off" spellcheck="false" aria-label="Question ${k}" value="${esc(v).replace(/"/g,'&quot;')}">`;
        else if(g.type==='mc')c=it[1].map((o,i)=>{const l='ABCD'[i]; return `<label><input type="radio" name="${id}" data-k="${k}" value="${l}" ${v===l?'checked':''}> ${l}. ${esc(o)}</label>`}).join('');
        else{const o=g.type==='tfng'?['TRUE','FALSE','NOT GIVEN']:g.type==='ynng'?['YES','NO','NOT GIVEN']:g.options.map(x=>x[0]); c=`<select id="${id}" data-k="${k}" aria-label="Question ${k}"><option value="">&ndash;</option>`+o.map(x=>`<option ${v===x?'selected':''}>${x}</option>`).join('')+'</select>'}
        h+=`<div class="qq"><b>${k}.</b> ${esc(it[0])}<div>${c}</div><span class="res" id="m${k}"></span></div>`;
      });
    });
    return h+'</section>';
  }).join('');
  q('score').textContent=''; show(0); count();
}
function show(i){page=i; const P=document.querySelectorAll('section.passage'); P.forEach((s,n)=>s.hidden=n!==i); q('tabs').innerHTML=[...P].map((x,n)=>`<button data-to="${n}" ${n===i?'aria-current="page"':''}>${UNIT} ${n+1}</button>`).join('')}
function count(){q('done').textContent=Object.values(ans()).filter(x=>x.trim()).length+' / 40 answered'}
const norm=s=>(s||'').toLowerCase().replace(/[.,;]+$/,'').replace(/’/g,"'").replace(/\s+/g,' ').trim();
/* approximate conversions; real tests vary slightly */
const band=n=>(GT?[[40,'9'],[39,'8.5'],[37,'8'],[36,'7.5'],[34,'7'],[32,'6.5'],[30,'6'],[27,'5.5'],[23,'5'],[19,'4.5'],[15,'4']]:[[39,'9'],[37,'8.5'],[35,'8'],[33,'7.5'],[30,'7'],[27,'6.5'],[23,'6'],[19,'5.5'],[15,'5'],[13,'4.5'],[10,'4']]).find(b=>n>=b[0]);
function mark(){
  let n=0, got=0; const a=ans();
  T[S.t].forEach(p=>p.groups.forEach(g=>g.items.forEach(it=>{
    const k=++n, right=g.type==='mc'?it[2]:it[1], ok=right.split('|').some(x=>norm(x)===norm(a[k])); if(ok)got++;
    const m=q('m'+k); m.textContent=ok?'✓ Correct':'✗ Answer: '+right.split('|')[0]; m.className='res '+(ok?'ok':'no');
  })));
  const b=band(got); if(window.sb)window.sb.from('results').insert({test:'IELTS '+(GT?'General':'Academic')+' Reading '+(S.t+1),score:got,total:40}).then(()=>{},()=>{});
  q('score').textContent=`Score: ${got} / 40. Approximate band: ${b?b[1]:'below 4'}.`;
}
function stop(){clearInterval(timer); timer=null; q('clock').textContent=''; q('go').hidden=false}
q('go').onclick=()=>{const end=Date.now()+3600000; q('go').hidden=true; const tick=()=>{const l=Math.max(0,Math.round((end-Date.now())/1000)); q('clock').textContent=Math.floor(l/60)+':'+String(l%60).padStart(2,'0'); if(!l){stop(); q('clock').textContent='Time is up'; mark()}}; timer=setInterval(tick,500); tick()};
T.forEach((t,i)=>q('rt').add(new Option('Test '+(i+1),i))); q('rt').value=S.t;
q('rt').onchange=()=>{S.t=+q('rt').value; save(); stop(); render()};
q('tabs').onclick=e=>{const b=e.target.closest('[data-to]'); if(b){show(+b.dataset.to); q('body').scrollIntoView()}};
q('body').oninput=e=>{const k=e.target.dataset.k; if(k){ans()[k]=e.target.value; save(); count()}};
q('submit').onclick=()=>{mark(); q('score').scrollIntoView({block:'center'})};
q('reset').onclick=()=>{delete S.a[S.t]; save(); stop(); render()};
render();
/* signed-out visitors go to the home page to sign in */
const c=window.AUTH||{};
if(c.url&&c.key){
  document.querySelector('main').hidden=true;
  const s=document.createElement('script'); s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
  s.onload=async()=>{window.sb=window.supabase.createClient(c.url,c.key); const {data}=await window.sb.auth.getSession(); if(!data.session)location.replace('./'); else if(window.guard(data.session))document.querySelector('main').hidden=false};
  s.onerror=()=>{document.body.textContent='Sign-in could not load. Check your connection and refresh.'};
  document.head.append(s);
}
})();
