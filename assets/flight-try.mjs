import {sample} from '../first-flight/sample.mjs';
import {preflight} from '../first-flight/rules.mjs';

// Only the headline can change here. The full proof owns review and consent.
export function flightTrial(choice){
  const plan={...sample.initial,claim:choice==='scoped'?'scoped':'everyone'};
  const {blocked,warnings}=preflight(plan),n=blocked.length;
  const price='¥'+sample.landing.priceFen/100;
  const remaining=blocked.some(issue=>issue.code==='PROMISE')
    ? ['广告承诺人人八折，老客却要付 '+price+'。新客条件也被挡住了。','The ad promises everyone 20% off, yet returning customers pay '+price+'. The terms are hidden too.']
    : ['主句已改。成片底部仍挡住了「'+sample.qualifier[0]+'」。','Headline fixed. The bottom bar still hides “'+sample.qualifier[1]+'”.'];
  return {blocked,warnings,price,headline:sample.promises[plan.claim],remaining,
    count:[n+' 处须修复 · '+warnings.length+' 项提醒',n+(n===1?' fix':' fixes')+' required · '+warnings.length+' warning']};
}

export function initFlight(panel,{words,feedback,relay}){
  const button=panel.querySelector('[data-flight-edit]');
  const status=panel.querySelector('[data-flight-status]');
  button.disabled=false;
  button.addEventListener('click',()=>{
    const edit=button.getAttribute('aria-pressed')!=='true';
    const choice=edit?'scoped':null;
    const trial=flightTrial(choice);
    button.setAttribute('aria-pressed',String(edit));
    words(button.querySelector('span'),...(edit?['撤销修改','Undo edit']:['改掉人人','Remove “everyone”']));
    words(panel.querySelector('[data-flight-claim]'),...trial.headline);
    words(panel.querySelector('[data-flight-count]'),...trial.count);
    words(status,...trial.remaining);
    relay(panel,choice);
    feedback(status);
  });
}
