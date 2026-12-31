'use strict';
/* Home page is public. Choosing a test asks for sign-in. */
(()=>{
  const c=window.AUTH||{}; if(!c.url||!c.key)return;
  const SEL='[data-goal],[data-pick],[data-mod],[data-mock],[data-go="modules"],[data-go="module"],[data-go="test"],[data-go="grade"],[data-ielts]';
  let sb=null, session=null, ready=false;
  const gate=document.createElement('div'); gate.id='gate'; gate.hidden=true;
  gate.innerHTML='<div class="box"><h2>Sign in or sign up</h2><p id="gMsg">Loading...</p><p><button class="primary" id="gBtn" hidden>Continue with Google</button></p><p class="small">We save your name, email address, chosen exam, test scores and feedback. <a href="privacy.html">Privacy Policy</a></p><p><button id="gClose">Close</button></p></div>';
  document.body.append(gate);
  const el=i=>gate.querySelector('#'+i), msg=t=>el('gMsg').textContent=t;

  /* Welcome page, shown until the account has chosen its one exam */
  const MAIL='doctorwordsmith2014@gmail.com';
  const EXAMS={'oet-med':'OET Medicine','oet-nur':'OET Nursing','oet-pha':'OET Pharmacy','oet-den':'OET Dentistry','oet-phy':'OET Physiotherapy','oet-die':'OET Dietetics','oet-occ':'OET Occupational Therapy','oet-spe':'OET Speech Pathology','oet-pod':'OET Podiatry','oet-opt':'OET Optometry','oet-rad':'OET Radiography','oet-vet':'OET Veterinary Science','ielts-academic':'IELTS Academic','ielts-general':'IELTS General Training'};
  let exam='';
  const wel=document.createElement('div'); wel.id='welcome'; wel.hidden=true;
  wel.innerHTML=`<div class="box"><h2>Welcome. Choose your exam</h2>
  <table><tr><th>What you get</th><th>Price</th></tr><tr><td>All practice and timed mock tests for your exam</td><td><b>Free</b></td></tr><tr><td>Essay marking and correction<br><span class="small">Not open yet</span></td><td><b>USD 1.25</b> per essay</td></tr></table>
  <p class="small">Nothing to pay today. We do not ask for card details and nothing renews automatically.</p>
  <div id="wPick"><p><label for="wExam"><b>Your exam</b></label> <select id="wExam"><option value="">Select one</option>${Object.entries(EXAMS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></p>
  <p class="small">Your account opens this one exam only. To change it later, email <a href="mailto:${MAIL}">${MAIL}</a>.</p><p><button class="primary" id="wNext" disabled>Continue</button></p></div>
  <div id="wSure" hidden><p>Open <b id="wName"></b> only? You cannot change this yourself.</p><p><button class="primary" id="wYes">Yes, open my exam</button> <button id="wBack">Go back</button></p></div>
  <p id="wMsg" role="alert"></p><p><a href="privacy.html">Privacy Policy</a> &middot; <button id="wOut">Sign out</button></p></div>`;
  document.body.append(wel);
  const w=i=>wel.querySelector('#'+i), step=sure=>{w('wPick').hidden=sure; w('wSure').hidden=!sure; w('wMsg').textContent=''};
  w('wExam').onchange=()=>{w('wNext').disabled=!w('wExam').value};
  w('wNext').onclick=()=>{w('wName').textContent=EXAMS[w('wExam').value]; step(true)};
  w('wBack').onclick=()=>step(false);
  w('wOut').onclick=()=>sb.auth.signOut();
  w('wYes').onclick=async()=>{
    w('wYes').disabled=true;
    const {error}=await sb.auth.updateUser({data:{exam:w('wExam').value}});
    w('wYes').disabled=false;
    if(error)w('wMsg').textContent='Could not save your choice. Please try again.';
  };

  /* Which exam a button belongs to; 'ielts' means either IELTS version */
  const examOf=b=>{
    const d=b.dataset;
    if(d.goal)return d.goal;
    if(d.pick)return 'oet-'+(d.p||'med');
    if(d.ielts)return d.ielts==='listening'?'ielts':'ielts-'+d.ielts.replace('-r','');
    return 'oet';
  };
  const allowed=b=>{const x=examOf(b); return x===exam||exam.startsWith(x+'-')};
  /* Show only the chosen exam on the home page and in the menu; show everything when signed out */
  const restrict=()=>{
    document.querySelectorAll('#home .card[data-goal],#home .card[data-ielts]').forEach(b=>b.hidden=!!exam&&!allowed(b));
    document.querySelectorAll('#menu details').forEach(m=>{
      const b=m.querySelector('[data-pick],[data-ielts="academic"],[data-ielts="general"]');
      m.hidden=!!exam&&!allowed(b); if(exam&&!m.hidden)m.open=true;
    });
    let note=document.getElementById('myexam');
    if(!note){note=document.createElement('p'); note.id='myexam'; note.className='box'; document.querySelector('#home .cards').before(note)}
    note.hidden=!exam;
    note.innerHTML=exam?`Your exam: <b>${EXAMS[exam]}</b>. To change it, email <a href="mailto:${MAIL}">${MAIL}</a>.`:'';
    if(exam.startsWith('oet-'))setProf(exam.slice(4));
  };
  const pend=v=>{try{if(v===undefined)return sessionStorage.getItem('pend'); v?sessionStorage.setItem('pend',v):sessionStorage.removeItem('pend')}catch(e){return null}};
  const ask=()=>{gate.hidden=false; if(ready){msg('New here? The same button creates your account.'); el('gBtn').hidden=false}};
  addEventListener('click',e=>{
    const b=e.target.closest&&e.target.closest(SEL); if(!b)return;
    if(session){if(!exam||!allowed(b)){e.stopPropagation(); e.preventDefault()} return}
    e.stopPropagation(); e.preventDefault();
    const a=[...b.attributes].filter(x=>x.name.startsWith('data-')).map(x=>`[${x.name}="${x.value}"]`).join('');
    pend(a); ask();
  },true);
  el('gClose').onclick=()=>{gate.hidden=true; pend(null)};
  const apply=s=>{
    session=s;
    let out=document.getElementById('signout');
    exam=((s&&s.user&&s.user.user_metadata)||{}).exam||''; if(!EXAMS[exam])exam='';
    restrict();
    wel.hidden=!s||!!exam; if(!s){step(false); w('wExam').value=''; w('wNext').disabled=true}
    if(s){
      gate.hidden=true;
      if(!out){out=document.createElement('button'); out.id='signout'; out.textContent='Sign out'; out.onclick=()=>sb.auth.signOut(); document.querySelector('main').append(out)}
      const p=pend(); if(p){pend(null); const b=exam&&document.querySelector(p); if(b&&allowed(b))b.click()}
    }else{
      if(out)out.remove();
      if(!['home','guide','feedback'].includes(viewing))show('home');
    }
  };
  const js=document.createElement('script'); js.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
  js.onerror=()=>{msg('Sign-in could not load. Check your connection and refresh.')};
  js.onload=async()=>{
    sb=window.supabase.createClient(c.url,c.key); window.sb=sb; ready=true;
    el('gBtn').onclick=async()=>{const {error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}}); if(error)msg('Sign-in failed. Please try again.')};
    sb.auth.onAuthStateChange((_,s)=>apply(s));
    apply((await sb.auth.getSession()).data.session);
    if(!gate.hidden)ask();
  };
  document.head.append(js);
})();
