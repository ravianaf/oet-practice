/* Google sign-in. Leave both empty to keep the site open to everyone.
   Use only the Project URL and the publishable (anon) key. Never a secret or service_role key. */
/* grade: set true only after supabase/setup.sql and the grade function are in place. */
window.AUTH={url:'https://bsczojhtsgefvuviugmu.supabase.co',key:'sb_publishable_JXNyVCtDPKurKuXoVevyBg_RaKrDgq2',grade:false};

/* First week free, counted from the first sign-in (not earlier than launch day). A paid week is set by the owner
   in app_metadata.paid_until, which a signed-in user cannot edit. */
window.accessUntil=session=>{
  const u=session.user||{};
  const free=Math.max(Date.parse(u.created_at)||Date.now(),Date.parse('2026-12-31T00:00:00+05:00'))+7*864e5;
  return Math.max(free,Date.parse((u.app_metadata||{}).paid_until)||0);
};

/* One exam per account. guard() keeps the IELTS pages to the exam chosen on the welcome page. */
window.guard=session=>{
  if(((session.user||{}).app_metadata||{}).tester===true)return true;
  const exam=((session.user||{}).user_metadata||{}).exam||'';
  const ok=h=>{
    if(!exam.startsWith('ielts-'))return false;
    if(h.startsWith('ielts-listening'))return true;
    const gt=h.startsWith('ielts-reading')?/v=general/.test(h):/#general/.test(h);
    return exam===(gt?'ielts-general':'ielts-academic');
  };
  const here=()=>location.pathname.split('/').pop()+location.search+location.hash;
  if(Date.now()>window.accessUntil(session)||!ok(here())){location.replace('./'); return false}
  document.querySelectorAll('a[href^="ielts"]').forEach(a=>{
    const h=a.getAttribute('href');
    if(h.startsWith('ielts.html'))a.setAttribute('href','ielts.html#'+exam.slice(6));
    else if(!ok(h))a.hidden=true;
  });
  document.querySelectorAll('a[href="#academic"],a[href="#general"]').forEach(a=>{if(a.getAttribute('href')!=='#'+exam.slice(6))a.hidden=true});
  addEventListener('hashchange',()=>{if(!ok(here()))location.replace('./')});
  return true;
};
