'use strict';
/* Home page is public. Choosing a test asks for sign-in. */
(()=>{
  const c=window.AUTH||{}; if(!c.url||!c.key)return;
  const SEL='[data-goal],[data-pick],[data-mod],[data-mock],[data-go="modules"],[data-go="module"],[data-go="test"],[data-go="grade"],[data-go="guide"],[data-go="feedback"],#menuBtn,[data-ielts]';
  let sb=null, session=null, ready=false;
  let resume=viewing==='test'; if(resume)show('home');
  const gate=document.createElement('div'); gate.id='gate'; gate.hidden=true;
  gate.innerHTML='<div class="box"><h2>Sign in or sign up</h2><p id="gMsg">Loading...</p><p><button class="primary" id="gBtn" hidden>Continue with Google</button></p><p class="small">We save your name, email address, chosen exam, test scores and feedback. <a href="privacy.html">Privacy Policy</a></p><p><button id="gClose">Close</button></p></div>';
  document.body.append(gate);
  const el=i=>gate.querySelector('#'+i), msg=t=>el('gMsg').textContent=t;

  /* Welcome page, shown until the account has chosen its one exam */
  const MAIL='doctorwordsmith2014@gmail.com';
  const EXAMS={'oet-med':'OET Medicine','oet-nur':'OET Nursing','oet-pha':'OET Pharmacy','oet-den':'OET Dentistry','oet-phy':'OET Physiotherapy','oet-die':'OET Dietetics','oet-occ':'OET Occupational Therapy','oet-spe':'OET Speech Pathology','oet-pod':'OET Podiatry','oet-opt':'OET Optometry','oet-rad':'OET Radiography','oet-vet':'OET Veterinary Science','ielts-academic':'IELTS Academic','ielts-general':'IELTS General Training'};
  let exam='', tester=false;
  const wel=document.createElement('div'); wel.id='welcome'; wel.hidden=true;
  wel.innerHTML=`<div class="box"><h2>Welcome. Choose your exam</h2>
  <table><tr><th>Plan</th><th>Price</th></tr><tr><td><b>Your first week</b><br>All modules of your exam, in return for your feedback</td><td><s>USD 5</s><br><b>Free</b></td></tr><tr><td><b>Weekly package, after week one</b><br>All modules and 4 essay reviews</td><td><b>USD 5</b> per week</td></tr><tr><td><b>Single essay review</b></td><td><b>USD 1.25</b></td></tr></table>
  <p class="small">Essay reviews are not open yet. Nothing to pay today, no card details, and nothing renews automatically.</p>
  <div id="wPick"><p><label for="wExam"><b>Your exam</b></label> <select id="wExam"><option value="">Select one</option>${Object.entries(EXAMS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></p>
  <p class="small">Your account opens this one exam only. To change it later, email <a href="mailto:${MAIL}">${MAIL}</a>.</p><p><label><input type="checkbox" id="wAgree" style="width:18px;height:18px;vertical-align:-3px;margin-right:8px">I will give feedback during my free week.</label></p><p><button class="primary" id="wNext" disabled>Continue</button></p></div>
  <div id="wSure" hidden><p>Open <b id="wName"></b> only? You cannot change this yourself.</p><p><button class="primary" id="wYes">Yes, open my exam</button> <button id="wBack">Go back</button></p></div>
  <p id="wMsg" role="alert"></p><p><a href="privacy.html">Privacy Policy</a> &middot; <button id="wOut">Sign out</button></p></div>`;
  document.body.append(wel);
  const w=i=>wel.querySelector('#'+i), step=sure=>{w('wPick').hidden=sure; w('wSure').hidden=!sure; w('wMsg').textContent=''};
  w('wExam').onchange=w('wAgree').onchange=()=>{w('wNext').disabled=!(w('wExam').value&&w('wAgree').checked)};
  w('wNext').onclick=()=>{w('wName').textContent=EXAMS[w('wExam').value]; step(true)};
  w('wBack').onclick=()=>step(false);
  w('wOut').onclick=()=>sb.auth.signOut();
  w('wYes').onclick=async()=>{
    w('wYes').disabled=true;
    const {error}=await sb.auth.updateUser({data:{exam:w('wExam').value,feedback_agreed:true}});
    w('wYes').disabled=false;
    if(error)w('wMsg').textContent='Could not save your choice. Please try again.';
  };

  /* Renewal page, shown when the free or paid week has ended */
  const end=document.createElement('div'); end.id='renew'; end.hidden=true;
  end.innerHTML=`<div class="box"><h2>Your week has ended</h2>
  <table><tr><th>Plan</th><th>Price</th></tr><tr><td><b>Weekly package</b><br>All modules of your exam and 4 essay reviews</td><td><b>USD 5</b></td></tr><tr><td><b>Single essay review</b></td><td><b>USD 1.25</b></td></tr></table>
  <p class="small">Essay reviews are not open yet. Nothing renews automatically.</p>
  <p><a id="rMail"><button class="primary">Renew my membership</button></a></p>
  <p class="small">This opens an email to <a href="mailto:${MAIL}">${MAIL}</a>. We will reply with what happens next. Please do not send money before that.</p>
  <p><a href="privacy.html">Privacy Policy</a> &middot; <button id="rOut">Sign out</button></p></div>`;
  document.body.append(end);
  end.querySelector('#rOut').onclick=()=>sb.auth.signOut();
  let until=0;
  const expired=()=>Date.now()>until;

  /* Which exam a button belongs to; 'ielts' means either IELTS version */
  const examOf=b=>{
    const d=b.dataset;
    if(d.goal)return d.goal;
    if(d.pick)return 'oet-'+(d.p||'med');
    if(d.ielts)return d.ielts==='listening'?'ielts':'ielts-'+d.ielts.replace('-r','');
    return 'oet';
  };
  const allowed=b=>{if(tester)return true; const x=examOf(b); return x===exam||exam.startsWith(x+'-')};
  /* Show only the chosen exam on the home page and in the menu; show everything when signed out */
  const restrict=()=>{
    document.querySelectorAll('#home .card[data-goal],#home .card[data-ielts]').forEach(b=>b.hidden=!!exam&&!allowed(b));
    document.querySelectorAll('#menu details').forEach(m=>{
      const b=m.querySelector('[data-pick],[data-ielts="academic"],[data-ielts="general"]');
      m.hidden=!!exam&&!allowed(b); if(exam&&!m.hidden)m.open=true;
    });
    document.body.classList.toggle('signed',!!exam);
    const st=document.getElementById('start'); st.hidden=!exam;
    const btn=(attr,name,sub,cls='')=>`<button class="card ${cls}" ${attr}><b>${name}</b><span>${sub}</span></button>`;
    const p=exam.slice(4), v=exam.slice(6);
    st.innerHTML=!exam?'':`<h1>${EXAMS[exam]}</h1><p>What would you like to practise?</p><div class="grid">`+(exam.startsWith('oet-')
      ?btn(`data-pick="L" data-p="${p}"`,'Listening','42 questions')+btn(`data-pick="R" data-p="${p}"`,'Reading','60 minutes')+btn(`data-pick="W" data-p="${p}"`,'Writing','One letter')+btn(`data-pick="S" data-p="${p}"`,'Speaking','Two role plays')+btn(`data-pick="F" data-p="${p}"`,'Full mock test','Timed, about 2 hours 45 minutes','feature wide')
      :btn('data-ielts="listening"','Listening','5 tests')+btn(`data-ielts="${v}-r"`,'Reading','5 tests')+btn(`data-ielts="${v}"`,'Writing and Speaking','5 sets','wide'))+'</div>';
    const guide=document.querySelector('#home > p > [data-go="guide"]'); if(guide)guide.hidden=exam.startsWith('ielts-');
    let note=document.getElementById('myexam');
    if(!note){note=document.createElement('p'); note.id='myexam'; note.className='box small'; st.after(note)}
    note.hidden=!exam;
    note.innerHTML=exam?`Free or paid access until <b>${new Date(until).toLocaleDateString('en-GB',{day:'numeric',month:'long'})}</b>. To change your exam, email <a href="mailto:${MAIL}">${MAIL}</a>.<br>You agreed to give feedback. <button data-go="feedback">Give feedback</button>`:'';
    if(exam.startsWith('oet-'))setProf(exam.slice(4));
  };
  const pend=v=>{try{if(v===undefined)return sessionStorage.getItem('pend'); v?sessionStorage.setItem('pend',v):sessionStorage.removeItem('pend')}catch(e){return null}};
  const ask=()=>{gate.hidden=false; if(ready){msg('New here? The same button creates your account.'); el('gBtn').hidden=false}};
  addEventListener('click',e=>{
    const b=e.target.closest&&e.target.closest(SEL); if(!b)return;
    if(session){if(b.matches('#menuBtn,[data-go="feedback"]'))return; if(!tester&&(!exam||!allowed(b)||expired())){e.stopPropagation(); e.preventDefault(); if(exam&&expired())end.hidden=false} return}
    e.stopPropagation(); e.preventDefault();
    const a=[...b.attributes].filter(x=>x.name.startsWith('data-')).map(x=>`[${x.name}="${x.value}"]`).join('');
    pend(a); ask();
  },true);
  const si=document.getElementById('signin'); si.onclick=ask;
  el('gClose').onclick=()=>{gate.hidden=true; pend(null)};
  const apply=s=>{
    session=s; si.hidden=!!s;
    let out=document.getElementById('signout');
    tester=((s&&s.user&&s.user.app_metadata)||{}).tester===true; document.body.classList.toggle('tester',tester);
    exam=tester?'':((s&&s.user&&s.user.user_metadata)||{}).exam||''; if(!EXAMS[exam])exam='';
    until=s?window.accessUntil(s):0;
    restrict();
    end.hidden=!(s&&exam&&expired()); if(s)end.querySelector('#rMail').href=`mailto:${MAIL}?subject=Renew my membership&body=My sign-in email is ${encodeURIComponent(s.user.email||'')}`;
    wel.hidden=!s||!!exam||tester; if(!s){step(false); w('wExam').value=''; w('wAgree').checked=false; w('wNext').disabled=true}
    if(s){
      gate.hidden=true;
      if(resume&&(tester||!expired()&&exam==='oet-'+D.prof)){resume=false; show('test')}
      if(!out){out=document.createElement('button'); out.id='signout'; out.textContent='Sign out'; out.onclick=()=>sb.auth.signOut(); document.querySelector('main').append(out)}
      const p=pend(); if(p){pend(null); const b=(tester||exam&&!expired())&&document.querySelector(p); if(b&&allowed(b))b.click()}
    }else{
      if(out)out.remove();
      if(viewing!=='home')show('home');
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
