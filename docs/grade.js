'use strict';
/* Essay grading page. Off until AUTH.grade is true (see supabase/ for the server part). */
(()=>{
  if(!(window.AUTH&&AUTH.url&&AUTH.key&&AUTH.grade))return;
  const q=i=>document.getElementById(i);
  document.querySelectorAll('button[disabled]').forEach(b=>{
    if(!/essay/i.test(b.textContent))return;
    b.hidden=false; b.disabled=false; b.dataset.go='grade';
    b.innerHTML=b.classList.contains('card')?'<b>Essay grading &amp; correction</b><span>Get your essay evaluated &middot; 1 credit</span>':'Get your essay evaluated';
  });
  const tasks=[...document.querySelectorAll('.wtask')], sel=q('gtask');
  const nth={}; 
  tasks.forEach((t,i)=>{
    const p=t.dataset.p||'med', n=+t.dataset.t||0; nth[p]=(nth[p]||0)+1;
    const titles=(p==='med'?['Referral to a gastroenterologist','Referral to a dietitian','Discharge letter to a GP']:[]).concat(SETS.W[p].map(w=>w.title));
    sel.add(new Option(({med:'Medicine',nur:'Nursing'}[p]||SETS.P[p][0])+': '+titles[n],i));
  });
  sel.add(new Option('My own task (paste it)','own'));
  sel.onchange=()=>q('gownBox').hidden=sel.value!=='own';
  const balance=async()=>{
    if(!window.sb)return;
    const {data,error}=await window.sb.from('credits').select('balance').maybeSingle();
    q('gbal').textContent=error?'':'Your credits: '+(data?data.balance:0);
  };
  addEventListener('click',e=>{if(e.target.closest('[data-go="grade"]'))balance()});
  const shrink=async f=>{
    const bmp=await createImageBitmap(f), k=Math.min(1,1568/Math.max(bmp.width,bmp.height));
    const c=document.createElement('canvas'); c.width=bmp.width*k; c.height=bmp.height*k; c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
    return c.toDataURL('image/jpeg',0.8).split(',')[1];
  };
  const add=(parent,tag,text)=>{const el=document.createElement(tag); if(text!==undefined)el.textContent=text; parent.append(el); return el};
  const show_=r=>{
    const out=q('gout'); out.textContent='';
    const rows=[['Purpose',r.purpose,3],['Content',r.content,7],['Conciseness and clarity',r.conciseness,7],['Genre and style',r.genre,7],['Organisation and layout',r.organisation,7],['Language',r.language,7]];
    add(out,'h3','Practice estimate: '+rows.reduce((s,x)=>s+x[1].score,0)+' / 38');
    rows.forEach(([name,c,max])=>{add(out,'h4',name+': '+c.score+' / '+max); add(out,'p',c.comment)});
    const ul=(title,items)=>{if(!items.length)return; add(out,'h3',title); const u=add(out,'ul'); items.forEach(t=>add(u,'li',t))};
    ul('Corrections',r.corrections.map(c=>'"'+c.original+'" → "'+c.corrected+'": '+c.reason));
    ul('Missing information',r.missing); ul('Leave out',r.unnecessary); ul('Work on these first',r.priorities);
    if(r.transcript){add(out,'h3','What was read from your photos'); add(out,'p',r.transcript).style.whiteSpace='pre-wrap'}
    add(out,'h3','Your letter, corrected'); add(out,'p',r.corrected_letter).style.whiteSpace='pre-wrap';
  };
  q('gsend').onclick=async()=>{
    const out=q('gout'), btn=q('gsend'), say=t=>out.textContent=t;
    if(!window.sb)return say('Please sign in first.');
    const task=sel.value==='own'?q('gown').value:tasks[+sel.value].innerHTML.replace(/<\/(p|li|ul)>|<br>/g,'\n').replace(/<[^>]+>/g,'').replace(/&amp;/g,'&');
    const files=[...q('gpics').files], letter=q('gtext').value.trim();
    if(files.length>3)return say('Add up to 3 photos.');
    if(!letter&&!files.length)return say('Type your letter or add photos of it.');
    btn.disabled=true; say('Marking your letter. This can take a minute or two...');
    try{
      const images=await Promise.all(files.map(shrink));
      const {data,error}=await window.sb.functions.invoke('grade',{body:{task:task.trim(),letter,images}});
      if(error){let m='Marking failed. Please try again.'; try{m=(await error.context.json()).error||m}catch(x){} say(m)}
      else show_(data.result);
    }catch(x){say('Could not send. Check your connection; for photos use JPG or PNG.')}
    btn.disabled=false; balance();
  };
})();
