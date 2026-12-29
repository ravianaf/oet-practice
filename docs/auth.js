'use strict';
(()=>{
  const c=window.AUTH||{}; if(!c.url||!c.key)return;
  const gate=document.createElement('div'); gate.id='gate';
  gate.innerHTML='<div class="box"><h2>Sign in to practise</h2><p id="gMsg">Checking...</p><p><button class="primary" id="gBtn" hidden>Continue with Google</button></p><p class="small">We receive your name and email address to manage access. Your answers stay on this device.</p></div>';
  document.body.append(gate); document.body.classList.add('gated');
  const msg=t=>gate.querySelector('#gMsg').textContent=t, btn=gate.querySelector('#gBtn');
  const s=document.createElement('script'); s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
  s.onerror=()=>msg('Sign-in could not load. Check your connection and refresh.');
  s.onload=async()=>{
    const sb=window.supabase.createClient(c.url,c.key);
    const apply=session=>{
      document.body.classList.toggle('gated',!session); gate.hidden=!!session;
      msg('Sign in with your Google account to open the tests.'); btn.hidden=!!session;
      let out=document.getElementById('signout');
      if(session&&!out){out=document.createElement('button'); out.id='signout'; out.textContent='Sign out'; out.onclick=()=>sb.auth.signOut(); document.querySelector('main').append(out)}
      if(!session&&out)out.remove();
    };
    btn.onclick=async()=>{const {error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}}); if(error)msg('Sign-in failed. Please try again.')};
    sb.auth.onAuthStateChange((_,session)=>apply(session));
    apply((await sb.auth.getSession()).data.session);
  };
  document.head.append(s);
})();
