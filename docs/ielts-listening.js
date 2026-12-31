'use strict';
(()=>{
const q=i=>document.getElementById(i), KEY='ielts-l';
let S={t:0,a:{}}; try{S=Object.assign(S,JSON.parse(localStorage.getItem(KEY))||{})}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const esc=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;');
const T=window.IL; if(!T[S.t])S.t=0;
let page=0, _=0;
const ans=()=>S.a[S.t]||(S.a[S.t]={});
function render(){
  const marks=ans();
  q('body').innerHTML=T[S.t].map((s,si)=>{
    let n=s.start-1, h=`<section class="passage" data-p="${si}"><h2>Part ${si+1}: ${esc(s.title)}</h2><h3>Questions ${s.start}&ndash;${s.start+9}</h3>`;
    s.items.forEach((it,j)=>{
      const type=it[0], k=++n, v=marks[k]||'', id='q'+k; let c, text;
      if(j===0||s.items[j-1][0]!==type){
        h+='<p>'+(type==='match'?s.minstr:s.instr)+'</p>';
        if(type==='match')h+='<ul class="opts">'+s.options.map((o,i)=>`<li><b>${'ABCDEFG'[i]}</b> ${esc(o)}</li>`).join('')+'</ul>';
      }
      if(type==='gap'){text=''; c=`${esc(it[1])} <input type="text" id="${id}" data-k="${k}" autocomplete="off" spellcheck="false" aria-label="Question ${k}" value="${esc(v).replace(/"/g,'&quot;')}"> ${esc(it[3])}`}
      else if(type==='mc'){text=esc(it[1]); c=it[2].map((o,i)=>{const l='ABC'[i]; return `<label><input type="radio" name="${id}" data-k="${k}" value="${l}" ${v===l?'checked':''}> ${l}. ${esc(o)}</label>`}).join('')}
      else{text=esc(it[1]); c=`<select id="${id}" data-k="${k}" aria-label="Question ${k}"><option value="">&ndash;</option>`+s.options.map((o,i)=>'ABCDEFG'[i]).map(x=>`<option ${v===x?'selected':''}>${x}</option>`).join('')+'</select>'}
      h+=`<div class="qq"><b>${k}.</b> ${text}<div>${c}</div><span class="res" id="m${k}"></span></div>`;
    });
    return h+`<details class="tr" hidden><summary>Show the script</summary><div class="box2">`+s.script.map(l=>`<p><b>${esc(l[0])}:</b> ${esc(l[1])}</p>`).join('')+'</div></details></section>';
  }).join('');
  q('score').textContent=''; show(0); count();
}
function show(i){page=i; document.querySelectorAll('section.passage').forEach((s,n)=>s.hidden=n!==i); q('tabs').innerHTML=[0,1,2,3].map(n=>`<button data-to="${n}" ${n===i?'aria-current="page"':''}>Part ${n+1}</button>`).join(''); const src=`IL${S.t+1}_${i+1}.mp3`; if(q('au').getAttribute('src')!==src)q('au').src=src}
function count(){q('done').textContent=Object.values(ans()).filter(x=>x.trim()).length+' / 40 answered'}
const norm=s=>(s||'').toLowerCase().replace(/[.,;]+$/,'').replace(/’/g,"'").replace(/\s+/g,' ').trim();
/* approximate Listening conversion; real tests vary slightly */
const band=n=>[[39,'9'],[37,'8.5'],[35,'8'],[32,'7.5'],[30,'7'],[26,'6.5'],[23,'6'],[18,'5.5'],[16,'5'],[13,'4.5'],[11,'4']].find(b=>n>=b[0]);
function mark(){
  let got=0; const a=ans();
  T[S.t].forEach(s=>s.items.forEach((it,j)=>{
    const k=s.start+j, right=it[0]==='mc'?it[3]:it[2], ok=right.split('|').some(x=>norm(x)===norm(a[k])); if(ok)got++;
    const m=q('m'+k); m.textContent=ok?'✓ Correct':'✗ Answer: '+right.split('|')[0]; m.className='res '+(ok?'ok':'no');
  }));
  document.querySelectorAll('details.tr').forEach(d=>d.hidden=false);
  const b=band(got); if(window.sb)window.sb.from('results').insert({test:'IELTS Listening '+(S.t+1),score:got,total:40}).then(()=>{},()=>{});
  q('score').textContent=`Score: ${got} / 40. Approximate band: ${b?b[1]:'below 4'}.`;
}
T.forEach((t,i)=>q('rt').add(new Option('Test '+(i+1),i))); q('rt').value=S.t;
q('rt').onchange=()=>{S.t=+q('rt').value; save(); q('au').removeAttribute('src'); render()};
q('tabs').onclick=e=>{const b=e.target.closest('[data-to]'); if(b){show(+b.dataset.to); q('body').scrollIntoView()}};
q('body').oninput=e=>{const k=e.target.dataset.k; if(k){ans()[k]=e.target.value; save(); count()}};
q('submit').onclick=()=>{mark(); q('score').scrollIntoView({block:'center'})};
q('reset').onclick=()=>{delete S.a[S.t]; save(); render()};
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
