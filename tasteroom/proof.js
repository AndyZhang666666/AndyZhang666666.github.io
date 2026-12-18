import {t} from './studies.js?v=20261218-4';

// Only generated labels and escaped poster markup belong in the proof surface.
export function sheet(id,title,content){
  const d=document.createElement('dialog');
  d.id=id;d.className='proof';d.dataset.zh='';d.setAttribute('aria-labelledby',id+'Name');
  d.innerHTML='<div class="proof-head"><strong id="'+id+'Name">'+title+'</strong><button type="button" data-dismiss aria-label="'+t('关闭','Close')+'">×</button></div>'+content;
  document.body.append(d);
  d.querySelector('[data-dismiss]').onclick=()=>d.close();
  d.addEventListener('close',()=>d.remove(),{once:true});
  d.showModal();
  return selector=>d.querySelector(selector);
}
