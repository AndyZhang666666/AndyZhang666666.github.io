(() => {
  // Old links also arrive from case pages, shared bookmarks and the browser's back stack.
  function oldLink(){
    if(location.hash==='#projects'||/^#project-[\w-]+$/.test(location.hash)){
      const dest=new URL('/works/',location.origin);dest.search=location.search;
      if(location.hash!=='#projects')dest.hash=location.hash;
      location.replace(dest.href);
    }
  }
  oldLink();addEventListener('hashchange',oldLink);
  function syncLanguage(){
    let lang=null;try{lang=new URLSearchParams(location.search).get('lang') || localStorage.getItem('portfolio-language');}catch{}
    if((lang==='en'||lang==='zh') && document.documentElement.lang.startsWith('en')!==(lang==='en'))document.getElementById('langToggle')?.click();
  }
  document.addEventListener('portfolio:ready',syncLanguage,{once:true});

  // The first native jump may use the shorter, pre-rendered page. Only correct
  // a missed destination on entry. History restoration and later jumps stay native.
  const entryTargets={
    '#contact':'#contact a[href^="mailto:"]',
    '#jd':'#jdInput',
    '#work':'#work h2',
    '#resumes':'#resumes a'
  };
  const entry=location.hash;
  const historyVisit=performance.getEntriesByType?.('navigation')[0]?.type==='back_forward';
  if(entryTargets[entry] && !historyVisit){
    const navigation=new AbortController();
    const signal=navigation.signal;
    const cancel=()=>navigation.abort();
    for(const event of ['wheel','touchstart','pointerdown','keydown','hashchange','pagehide']){
      window.addEventListener(event,cancel,{signal,passive:true});
    }
    document.addEventListener('portfolio:ready',async()=>{
      await document.fonts?.ready;
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        if(signal.aborted)return;
        cancel();
        if(location.hash!==entry)return;
        const section=document.getElementById(entry.slice(1));
        const goal=document.querySelector(entryTargets[entry]);
        if(!section || !goal)return;
        const top=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0;
        const bounds=goal.getBoundingClientRect();
        if(bounds.top>=top && bounds.bottom<=innerHeight)return;
        const fits=bounds.bottom-section.getBoundingClientRect().top+top<=innerHeight;
        (fits ? section : goal).scrollIntoView({block:fits?'start':'center',behavior:'instant'});
      }));
    },{signal,once:true});
  }
  window.addEventListener('pageshow',e=>{
    if(!e.persisted)return;
    syncLanguage();
    let saved;try{saved=localStorage.getItem('palette');}catch{}
    const button=[...document.querySelectorAll('#paletteSwitch .ps-btn')].find(b=>b.dataset.palette===saved);
    if(button && saved!==document.documentElement.dataset.palette)button.click();
  });
  document.addEventListener('click',e=>{if(!e.target.closest('#langToggle'))return;try{localStorage.setItem('portfolio-language',document.documentElement.lang.startsWith('en')?'en':'zh');}catch{}});
})();
