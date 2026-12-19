import {tables,issue,invitation,parseInvitation,respond,inspectReceipt,receive,agreed,restoreTable} from './receipts.mjs?v=1220';

const key='suibianju-pair-v1',root=document.getElementById('pair');
const guest=location.hash.startsWith('#seat=')?location.hash.slice(6):'';
const t=(a,b)=>document.documentElement.lang==='en'?b:a;
const find=s=>root.querySelector(s);
const name=id=>t(tables.find(r=>r.id===id)?.name,id==='r1'?'Bowl Bistro':'Steam Kitchen');
const label=k=>({yes:t('接受','Accept'),no:t('不接受','Decline'),withdraw:t('撤回','Withdraw')})[k]||t('待回复','Pending');
let lastReply='',table=null,alert='',pending='',picked='r1',price='85',opened=!!guest,checked='',volatile=false;
try{
 const raw=localStorage.getItem(key);
 if(raw)table=restoreTable(raw);
}catch{alert=t('上次邀请已到期或无法读取。可发起新提议。','The previous offer expired or could not load.');}
function save(next){
 table=next;
 try{if(table)localStorage.setItem(key,JSON.stringify(table));else localStorage.removeItem(key);}
 catch{volatile=true;}
}
function plan(row){
 return t('周五晚餐','Friday dinner')+' · '+name(row.dish)+' · '+t('人均上限','Up to')+' ¥'+row.ceiling+' · V'+row.version;
}
function problem(code){
 const messages={
   expired:t('邀请失效。请索取最新版本。','Offer expired. Request the latest version.'),
   price:t('请输入 1–10000 的整数。','Enter a whole number between 1 and 10000.'),
   stale:t('回执对应另一份提议或旧价格。请按当前版本重新确认。','Wrong offer or earlier price. Ask for a fresh reply.'),
   older:t('该位置已有相同或更新的回复，保留当前表态。','An equal or newer response already exists.'),
   invalid:t('无法读取回执，请复制完整内容。','Copy the full reply code and try again.')
 };
 return messages[code]||messages.invalid;
}
async function copy(field){
 try{await navigator.clipboard.writeText(field.value);report(t('已复制，请私下发送给对方。','Copied. Send it privately.'));}
 catch{field.focus();field.select();report(t('已选中，请手动复制。','Selected. Copy manually.'));}
}
function report(note){alert=note;const n=find('[role=status]');if(n)n.textContent=note;}
function guestView(){
 root.open=true;
 try{
  const {offer,seat}=parseInvitation(guest);
  find('.pair-content').innerHTML=`<h3>${plan(offer)}</h3>
    <p>${t('你是','Seat')} ${seat} · ${t('选一个答复，把下方回执发给发起人。想改主意可生成新回执，需对方收到并导入。','Send the reply code to the host. Changes only apply after import.')}</p>
    <div class="pair-actions">${['yes','no','withdraw'].map(v=>`<button data-reply="${v}">${label(v)}</button>`).join('')}</div>
    <div id="outgoing" hidden><label>${t('仅含提议、位置、答复和时间','Offer, seat, answer and time only')}<textarea readonly rows="3"></textarea></label><button id="copy-vote">${t('复制回执','Copy reply')}</button></div>`;
  find('.pair-content').onclick=e=>{
    const v=e.target.closest('[data-reply]')?.dataset.reply;if(!v)return;
    try{
      const field=find('textarea');lastReply=respond(guest,v);field.value=lastReply;find('#outgoing').hidden=false;
      for(const b of root.querySelectorAll('[data-reply]'))b.setAttribute('aria-pressed',String(b.dataset.reply===v));
      report(t('已生成，尚未发出。','Ready, not sent.'));
    }catch(e){find('#outgoing').hidden=true;report(problem(e.message));}
  };
  if(lastReply){find('textarea').value=lastReply;find('#outgoing').hidden=false;}
  find('#copy-vote').onclick=()=>copy(find('textarea'));
 }catch(e){report(problem(e.message));}
}
function render(){
 const oldFocus=document.activeElement?.id;
 root.innerHTML=`<summary>${guest?t('回复双人提议','Reply to a dinner offer'):t('两个人分别确认一份提议','Get two independent answers')}${!guest&&table?' · '+Object.values(table.votes).filter(v=>v.choice==='yes').length+' / 2':''}</summary>
   <div class="pair-content"></div><p role="status"></p>
   <p class="pair-help">${t('独立于四人模拟。只分享示例餐厅、周五晚餐、人均上限和邀请编号。24 小时有效。回执靠双方手动传递，无法核验本人或同步未送达的撤回。','Separate from the four-person example. Only the example offer, budget cap and invitation ID are shared for 24 hours. Manual exchange, no identity checks or automatic updates.')}</p>`;
 root.open=opened;
 root.ontoggle=()=>{opened=root.open;};
 report(alert);
 if(guest)return guestView();
 const view=find('.pair-content');
 view.innerHTML=`<p>${t('选一个提议，把 A、B 两个链接分别发给两个人。每人可接受、拒绝或撤回。','Send each person their own A or B link. Either can accept, decline or withdraw.')}</p>
 <div class="pair-setup">
 <label>${t('周五晚餐','Friday dinner')}<select id="pair-dish">${tables.map(r=>`<option value="${r.id}">${name(r.id)}</option>`).join('')}</select></label>
 <label>${t('人均上限（元）','Cap per person (¥)')}<input id="pair-price" inputmode="numeric" maxlength="5"></label>
 <button id="pair-create">${table?t('换提议，重新确认','Replace offer'):t('生成两份邀请','Create invitations')}</button></div>`;
 const dish=find('#pair-dish'),cap=find('#pair-price');
 dish.value=picked;cap.value=price;
 function update(){picked=dish.value;price=cap.value;
   if(table)report(t('现在改的是草稿。下方仍按原提议判断，换提议后旧回执全部失效。','This is a draft. Replacing the active offer will void both replies.'));}
 dish.onchange=update;cap.oninput=update;
 find('#pair-create').onclick=()=>{
   try{
     const next=issue(dish.value,cap.value,table);
     if(table&&!confirm(t('更新后 A、B 都要重新回复。继续？','Both seats must reply again. Replace the offer?')))return;
     save(next);pending='';checked='';opened=true;alert=t('新邀请已生成。旧回执无法用于本次提议。','New offer. Prior replies do not carry over.');render();
   }catch(e){report(problem(e.message));cap.focus();}
 };
 if(!table)return;
 let links;
 try{links=['A','B'].map(seat=>location.origin+location.pathname+'#seat='+invitation(table,seat));}
 catch{report(problem('expired'));return;}
 const ok=agreed(table);
 view.insertAdjacentHTML('beforeend',`<h3 class="pair-current">${plan(table)}</h3>
 <div class="pair-links">${['A','B'].map((seat,i)=>`<div><label>${seat} · ${label(table.votes[seat]?.choice)}<input id="link-${seat}" readonly></label>
   <button data-copy="${seat}">${t('复制链接','Copy link')} ${seat}</button></div>`).join('')}</div>
 <label>${t('粘贴对方发回的回执','Paste a reply code')}<input id="pair-in" maxlength="160" autocomplete="off"></label>
 <div class="pair-actions"><button id="pair-check">${t('先核对回执','Inspect reply')}</button><button id="pair-accept" hidden>${t('确认导入','Apply reply')}</button></div>
 <p id="pair-preview" aria-live="polite"></p>
 <strong class="pair-result" data-ready="${ok}">${ok?t('两人已接受当前提议','Both accepted this version'):t('还未达成一致','No agreement yet')}</strong>
 ${ok?`<button id="pair-export">${t('复制决定单','Copy decision')}</button>`:''}
 <button id="pair-remove">${t('清除此提议','Clear offer')}</button>`);
 ['A','B'].forEach((s,i)=>{const input=find('#link-'+s);input.value=links[i];find('[data-copy="'+s+'"]').onclick=()=>copy(input);});
 const box=find('#pair-in'),apply=find('#pair-accept'),preview=find('#pair-preview');
 box.value=pending;box.oninput=()=>{pending=box.value;checked='';apply.hidden=true;preview.textContent='';report('');};
 find('#pair-check').onclick=()=>{
    try{
      const vote=inspectReceipt(table,box.value);
      checked=box.value;apply.hidden=false;preview.textContent=vote.seat+' · '+label(table.votes[vote.seat]?.choice)+' → '+label(vote.choice)+' · V'+table.version;report('');
    }catch(e){checked='';apply.hidden=true;preview.textContent='';report(problem(e.message));}
 };
 apply.onclick=()=>{
   if(!checked||checked!==box.value)return;
   try{
    if(!volatile){
      let fresh=null;try{fresh=localStorage.getItem(key);}catch{volatile=true;}
      if(!volatile&&(!fresh||JSON.stringify(restoreTable(fresh))!==JSON.stringify(restoreTable(JSON.stringify(table)))))return report(t('另一标签页已更新，刷新后再核对回执。','Table changed in another tab. Reload before applying.'));
    }
    save(receive(table,checked));pending='';checked='';alert=t('已更新这份提议的答复。','Reply updated.');render();
    find('#pair-in')?.focus({preventScroll:true});
   }catch(e){apply.hidden=true;report(problem(e.message));}
 };
 find('#pair-remove').onclick=()=>{if(confirm(t('清除提议和已收回执？','Clear this offer and its replies?'))){save(null);alert='';checked='';pending='';render();}};
 if(ok)find('#pair-export').onclick=()=>{
    if(!agreed(table))return report(problem('expired'));
    const field=document.createElement('textarea');
    field.readOnly=true;field.value=plan(table)+' · '+t('A、B 已分别接受（依据收到的回执，未订位）','A and B accepted via reply codes. Not a booking.');
    find('#pair-export').after(field);find('#pair-export').remove();copy(field);
 };
 if(volatile)report(t('浏览器未保存。刷新前请复制链接或决定单。','Session only. Copy the links or decision before reloading.'));
 if(oldFocus==='pair-create')find('#pair-create').focus({preventScroll:true});
}
if(table){picked=table.dish;price=String(table.ceiling);}
if(guest)document.body.classList.add('seat-view');
render();
document.addEventListener('demo-language',render);
window.addEventListener('storage',e=>{
 if(guest||e.key!==key)return;
 try{table=e.newValue?restoreTable(e.newValue):null;}catch{table=null;}
 checked='';alert=t('其他标签页更新了提议，请重新核对。','Changed in another tab. Check the latest offer.');render();
});
setInterval(()=>{
 if((table&&!guest&&Date.now()>=table.time+86400000)){save(null);alert=problem('expired');render();}
},15000);
