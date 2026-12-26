// Only public example choices cross applications. Never pass text or saved decisions.
export const bundleStart = 0.25;
export const trialScopes=Object.freeze({
 present:{date:'2026-10-28',snapshot:'baseline'},historic:{date:'2026-06-30',snapshot:'baseline'},
 revised:{date:'2026-10-28',snapshot:'revised'},before:{date:'2020-01-01',snapshot:'baseline'}
});
export function previewURL(id,choice){
 switch(id){
  case 'taste':return '/tasteroom/?direction='+(['swiss','deconstructed','editorial','bauhaus','japanese','risograph'].includes(choice)?choice:'swiss');
  case 'trust':return '/llm-output-eval/?v=1&sample=e06&dimension=structure'+(['supported','unsupported','needs_context'].includes(choice)?'&viewpoint='+choice:'');
  case 'bundles':{
   const input=typeof choice==='number'?choice:choice?.rate;
   const valid=Number.isFinite(input)&&input>=0&&input<=1;
   const rate=valid?input:bundleStart;
   return '/bundle-lab/simulate/?v=1&sample=cola-rice&adoption='+Number(rate.toFixed(6))+'&discount=0.12'+(valid&&choice?.fee===true?'&fee=1':'');
  }
  case 'rag':{
   const p=Object.hasOwn(trialScopes,choice)?trialScopes[choice]:trialScopes.present;
   return '/rag-lab/?v=1&sample=monitor&role=employee&date='+p.date+'&snapshot='+p.snapshot;
  }
  case 'first-flight':return choice==='scoped'?'/first-flight/?v=1&sample=paper&claim=scoped&crop=clipped&audience=all':'/first-flight/';
  case 'next-screen':{
   const input=typeof choice==='string'&&choice!=='original'
    ? {scenario:'weekend',choice,day:'today'} : choice;
   if(!input||!['weekend','regular'].includes(input.scenario)||
      !['excludeWatch','pauseTopic','muteAuthor','original'].includes(input.choice)||
      !['today','tomorrow'].includes(input.day))return '/next-screen/';
   return '/next-screen/?'+new URLSearchParams({v:'1',scene:input.scenario,choice:input.choice,day:input.day});
  }
  case 'menu':return '/studio/menu/?v=1&sample=wrap&baseline=alias&candidate=wide&expand=1&popular='+(choice===false?'0':'1')+'&extra=0#rule-lab';
  default:throw Error('Unknown exhibit');
 }
}
export const perHundred=value=>(Math.abs(value)*100).toFixed(2);
export function relay(panel,choice){
 const root=panel.closest('#selected'),id=panel.dataset.preview;
 const url=new URL(previewURL(id,choice),location.origin);
 if(document.documentElement.lang==='en'&&id==='menu')url.searchParams.set('lang','en');
 const destination=url.pathname+url.search+url.hash;
 for(const link of [root.querySelector('[data-fast="'+id+'"]'),root.querySelector('[data-selected-id="'+id+'"]'),...panel.querySelectorAll('a[data-selected-demo],a[data-continue],.preview-test-plan a')]){
  if(!link)continue;
  // An evidence check can be carried on request. Neutral links open the sample alone.
  const includeOpinion=id==='trust'&&!!choice;
  if(includeOpinion&&!link.matches('[data-selected-demo],[data-continue]')){
   link.setAttribute('href',previewURL(id));
   continue;
  }
  const initial=id==='first-flight'&&link.hasAttribute('data-continue');
  link.setAttribute('href',initial?previewURL(id):destination);
  if(link.matches('[data-selected-demo],[data-continue]')){
   const label=link.querySelector('span');
   const moved=choice!==null&&choice!==undefined;
   const plain=link.hasAttribute('data-continue');
   const pair=id==='first-flight'&&moved
    ? (initial?['打开初始样例','Open original']:['继续修正','Continue editing'])
    : includeOpinion?['带入试判复核','Take verdict to review']:moved?['带着结果继续','Continue with this']:plain?['直接打开','Open tool']:['打开完整工具','Open full tool'];
   [label.dataset.zh,label.dataset.en]=pair;
   label.textContent=document.documentElement.lang==='en'?pair[1]:pair[0];
  }
 }
 if(id==='first-flight')syncFlightLinks();
}

// Transfer only visual preferences to the proof, its method and the directory.
export function syncFlightLinks(){
 const {lang,dataset}=document.documentElement;
 const query=new URLSearchParams(location.search);
 for(const a of document.querySelectorAll(':is(#selected,#project-first-flight) a[href^="/first-flight/"]')){
  const url=new URL(a.href);
  if(url.pathname!=='/first-flight/')continue;
  url.searchParams.delete('lang');url.searchParams.delete('palette');
  if(lang==='en'||query.has('lang'))url.searchParams.set('lang',lang==='en'?'en':'zh');
  if(['copper','mist','indigo'].includes(dataset.palette)||(dataset.palette==='frost'&&query.has('palette')))url.searchParams.set('palette',dataset.palette);
  a.setAttribute('href',url.pathname+url.search+url.hash);
 }
}
