'use strict';
/* Home page is public. Choosing a test asks for sign-in. */
(()=>{
  const c=window.AUTH||{}; if(!c.url||!c.key)return;
  const SEL='[data-goal],[data-pick],[data-mod],[data-mock],[data-go="modules"],[data-go="module"],[data-go="test"],[data-go="grade"],[data-ielts]';
  let sb=null, session=null, ready=false;
  const gate=document.createElement('div'); gate.id='gate'; gate.hidden=true;
  gate.innerHTML='<div class="box"><h2>Sign in or sign up</h2><p id="gMsg">Loading...</p><p><button class="primary" id="gBtn" hidden>Continue with Google</button></p><p class="small">We save your name, email address, test scores and feedback. <a href="privacy.html">Privacy Policy</a></p><p><button id="gClose">Close</button></p></div>';
  document.body.append(gate);
  const el=i=>gate.querySelector('#'+i), msg=t=>el('gMsg').textContent=t;
  const pend=v=>{try{if(v===undefined)return sessionStorage.getItem('pend'); v?sessionStorage.setItem('pend',v):sessionStorage.removeItem('pend')}catch(e){return null}};
  const ask=()=>{gate.hidden=false; if(ready){msg('New here? The same button creates your account.'); el('gBtn').hidden=false}};
  addEventListener('click',e=>{
    if(session)return;
    const b=e.target.closest&&e.target.closest(SEL); if(!b)return;
    e.stopPropagation(); e.preventDefault();
    const a=[...b.attributes].filter(x=>x.name.startsWith('data-')).map(x=>`[${x.name}="${x.value}"]`).join('');
    pend(a); ask();
  },true);
  el('gClose').onclick=()=>{gate.hidden=true; pend(null)};
  const apply=s=>{
    session=s;
    let out=document.getElementById('signout');
    if(s){
      gate.hidden=true;
      if(!out){out=document.createElement('button'); out.id='signout'; out.textContent='Sign out'; out.onclick=()=>sb.auth.signOut(); document.querySelector('main').append(out)}
      const p=pend(); if(p){pend(null); const b=document.querySelector(p); if(b)b.click()}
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
