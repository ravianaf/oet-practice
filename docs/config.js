/* Google sign-in. Leave both empty to keep the site open to everyone.
   Use only the Project URL and the publishable (anon) key. Never a secret or service_role key. */
/* grade: set true only after supabase/setup.sql and the grade function are in place. */
window.AUTH={url:'https://bsczojhtsgefvuviugmu.supabase.co',key:'sb_publishable_JXNyVCtDPKurKuXoVevyBg_RaKrDgq2',grade:false};

/* One exam per account. guard() keeps the IELTS pages to the exam chosen on the welcome page. */
window.guard=session=>{
  const exam=((session.user||{}).user_metadata||{}).exam||'';
  const ok=h=>{
    if(!exam.startsWith('ielts-'))return false;
    if(h.startsWith('ielts-listening'))return true;
    const gt=h.startsWith('ielts-reading')?/v=general/.test(h):/#general/.test(h);
    return exam===(gt?'ielts-general':'ielts-academic');
  };
  const here=()=>location.pathname.split('/').pop()+location.search+location.hash;
  if(!ok(here())){location.replace('./'); return false}
  document.querySelectorAll('a[href^="ielts"]').forEach(a=>{
    const h=a.getAttribute('href');
    if(h.startsWith('ielts.html'))a.setAttribute('href','ielts.html#'+exam.slice(6));
    else if(!ok(h))a.hidden=true;
  });
  document.querySelectorAll('a[href="#academic"],a[href="#general"]').forEach(a=>{if(a.getAttribute('href')!=='#'+exam.slice(6))a.hidden=true});
  addEventListener('hashchange',()=>{if(!ok(here()))location.replace('./')});
  return true;
};
