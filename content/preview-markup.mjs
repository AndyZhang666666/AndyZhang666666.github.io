import {nextTrial,number,photograph} from '../assets/next-screen-try.mjs';
import {centCheck} from '../assets/demo-preview/cent-check.mjs';
import {previewURL,perHundred,bundleStart} from '../assets/preview-entry.mjs';
import {flightTrial} from '../assets/flight-try.mjs';
import {sample as paper} from '../first-flight/sample.mjs';
import {menuTrial} from '../assets/menu-try.mjs';
import fs from 'node:fs';
import {escapeHtml as e} from '../assets/project-cards.mjs';
import {directionSvg,DIRECTIONS} from '../tasteroom/directions.js';
import {createTastePreview,posterContent} from '../assets/demo-preview/taste-session.mjs';
import {createSession,submit} from '../suibianju/engine.mjs';
import {previewConditions} from '../suibianju/product.mjs';
import {simulateOne,breakEvenAdoption} from '../assets/demo-preview/bundle-model.mjs';
import {execution,rag} from './new-work-previews.mjs';
const text=(tag,cls,zh,en)=>`<${tag} class="${cls}" data-zh="${e(zh)}" data-en="${e(en)}">${e(zh)}</${tag}>`;
const button=(attrs,zh,en)=>`<button type="button" ${attrs} disabled>${text('span','',zh,en)}</button>`;
const fixture=(id,value)=>`<script type="application/json" id="${id}">${JSON.stringify(value).replace(/</g,'\\u003c')}</script>`;
const path=steps=>`<ol class="preview-path">${steps.map(([zh,en])=>`<li>${text('span','',zh,en)}</li>`).join('')}</ol>`;
const money=n=>(n<0?'−':'+')+'¥'+perHundred(n);
export const bundleFixture=JSON.parse(fs.readFileSync(new URL('../assets/demo-preview/bundle-candidate.json',import.meta.url),'utf8'));
export function sharedFixture(){const session=createSession(0);submit(session,'a',{...session.members[0].conditions,noSpicy:true},0);submit(session,'c',{...session.members[2].conditions,budget:40},0);return session;}

function evaluation(){
 const s=JSON.parse(fs.readFileSync(new URL('../assets/demo-preview/eval-sample.json',import.meta.url),'utf8')),quote=s.dimension.evidence[0];
 return `${path([['看原始评分','Read the score'],['回到具体证据','Find the evidence'],['留下独立判断','Make your judgement']])}
 <div class="feature-first-action">${button('class="preview-quote" data-eval-locate aria-controls="eval-source" aria-pressed="false"','定位原文','Locate quote')}</div>
 <div class="preview-eval" data-ui><svg class="proof-connector" aria-hidden="true"><path></path></svg>
  <section class="preview-judge"><div class="preview-source-head">${text('h4','','原始裁判 · 结构维度','Original judge · Structure')}<span>e06</span></div>
   <div class="preview-score">${text('span','','历史评分','Saved score')}<strong>${s.dimension.score}<small> / 5</small></strong></div>
   ${text('p','preview-comment','评语释义：这段只有开篇悬念，并在句中截断，缺少完整的起承转合。','The judge sees an opening hook ending mid-sentence rather than a complete story arc.')}
   <button type="button" class="eval-citation" data-eval-citation disabled aria-pressed="false"><span aria-hidden="true">↳ </span>「${e(quote)}」</button><details class="preview-original-comment"><summary>${text('span','','查看原始英文评语','Read the original comment')}</summary><p lang="en">${e(s.dimension.comment)}</p></details>
   <p class="preview-record">${e(s.model)} · ${e(s.recordedAt.slice(0,10))}</p></section>
  <section class="preview-source" tabindex="-1" aria-labelledby="eval-source-heading"><div class="preview-source-head"><h4 id="eval-source-heading" data-zh="原文 · 病历悬念" data-en="Source · Hospital records">原文 · 病历悬念</h4></div>
   <p class="preview-prior" lang="zh-CN">${e(s.text.slice(0,s.quoteOffset).trim().split('\n').slice(-2).join('\n'))}</p>
   <blockquote class="preview-evidence" id="eval-source" data-eval-source-quote>${e(quote)}</blockquote>
   <details class="preview-full-source"><summary>${text('span','','展开完整原文','Expand the full source')}</summary><p class="preview-source-text">${e(s.text.slice(0,s.quoteOffset))}<span data-eval-full-quote>${e(quote)}</span></p></details>
   ${text('p','preview-evidence-boundary','引句存在 ≠ 评语成立','A quote exists ≠ the judgement is justified')}</section>
 </div>
 <div class="preview-human-review" data-ui><div><h4 data-zh="你的复核判断" data-en="Your independent review">你的复核判断</h4>${text('p','','试选一个结论；原始 2 分不会被改写。','Try a verdict. The original score stays at 2.')}</div>
  <div class="preview-segment" role="group" aria-label="人工复核">${[['supported','支持判断','Supported'],['unsupported','评语存疑','Questionable'],['needs_context','需更多上下文','More context']].map(([id,zh,en])=>button(`data-eval-review="${id}" aria-pressed="false"`,zh,en)).join('')}</div>
  <p class="preview-review-record"><span class="eval-open-count" data-eval-open data-zh="1 项待定" data-en="1 open">1 项待定</span>${text('span','','本页试用记录','Preview review')}<strong data-eval-verdict data-zh="尚未复核" data-en="Unreviewed">尚未复核</strong>${button('class="preview-reset" data-eval-clear','清除判断','Clear review')}</p></div>
 <p class="preview-outcome" data-eval-status role="status">${text('span','','先定位引用，再判断它是否支持这条评语。','Locate the quotation, then judge whether it supports the comment.')}</p>
 <a class="diary-case" href="/llm-output-eval/?sample=e06&amp;dimension=structure#diary-judge" target="_blank" rel="noopener">${text('span','','同一篇日记，为何打出 4、1、4 分？','Judge the judge. Why did one diary score 4, 1 and 4?')} ↗</a>`;
}
function shared(){
 const session=sharedFixture(),initial=previewConditions(session,'c',session.members[2].conditions);
 return `${path([['条件没有交集','No shared option'],['本人先预演','Preview a change'],['再确认同一版本','Confirm the same version']])}
 <div class="preview-shared" data-ui><div class="preview-shared-columns"><section class="preview-confirmed"><h4 data-zh="已确认的条件" data-en="Confirmed conditions">已确认的条件</h4><ul class="preview-members">${[['林','小林','不能吃辣','No spicy food'],['禾','阿禾','排除烤肉','No barbecue'],['满','小满','中山路 · 预算 ¥40','Zhongshan Road · Budget ¥40']].map(([initial,name,zh,en])=>`<li><span class="preview-avatar" aria-hidden="true">${initial}</span><div><strong>${name}</strong>${text('span','',zh,en)}</div></li>`).join('')}</ul><p class="preview-confirmed-budget">${text('span','','小满确认的预算','Xiaoman confirmed')}<strong>¥40</strong></p></section>
 <section class="preview-draft"><div class="preview-source-head"><h4 data-zh="假设小满愿意调整" data-en="If Xiaoman chose to change">假设小满愿意调整</h4>${text('span','','草稿','Draft')}</div>${text('p','','试一个预算，看看能多出什么选择。','Try a budget to see which options become possible.')}<div class="preview-segment" role="group" aria-label="预算预演">${[40,85,110].map(n=>button(`data-shared-budget="${n}" aria-pressed="${n===40}"`,`¥${n}`,`¥${n}`)).join('')}</div><div class="preview-draft-budget">${text('span','','正在预演','Previewing')}<strong data-shared-draft>¥40</strong>${text('span','','未应用','Not applied')}</div></section></div>
 <div class="preview-shared-result"><p class="preview-shared-count"><strong data-shared-count>${initial.after.length}</strong>${text('span','','个满足已知硬条件的选项','options meet known hard constraints')}</p><ul class="preview-candidates">${session.candidates.slice(0,2).map(r=>`<li data-candidate="${r.id}" data-feasible="false"><div><strong>${e(r.name)}</strong><span>¥${r.min}–${r.max} / ${text('span','','人','person')}</span></div><span data-candidate-status data-zh="超出预演预算" data-en="Over the preview budget">超出预演预算</span></li>`).join('')}</ul></div>
 <div class="preview-consent-chain">${text('span','','待小满本人确认','Xiaoman must confirm')}<span aria-hidden="true">→</span>${text('span','','待全员接受同一版本','Everyone must accept the same version')}${text('strong','','尚未形成决定','No decision yet')}</div></div>
 <p class="preview-outcome" data-shared-status role="status">${text('span','','没有共同选项。预算预演不改变已确认条件，也不产生投票。','No shared option. A preview changes neither confirmed conditions nor votes.')}</p>${fixture('sharedPreviewInput',session)}`;
}
function bundle(){
 const c=bundleFixture.candidate,r=simulateOne({...c,adoption:bundleStart}),scale=simulateOne({...c,adoption:1}).addedMargin,breakEven=breakEvenAdoption(c);
 return `${path([['从订单找候选','Discover a candidate'],['算清新增与让利','Account for gains and discounts'],['提出验证计划','Plan a test']])}
 <div class="preview-bundle" data-ui>
 <div class="preview-budget"><label class="bundle-dial"><span>${text('span','','拖动采纳率','Adjust adoption')} <output data-bundle-rate>${bundleStart*100}%</output></span><input type="range" min="0" max="100" step="0.1" value="${bundleStart*100}" data-bundle-slider disabled></label>${text('span','','假设原来没买齐的人里，有多少会改买套餐？','Adoption among previous partial buyers (assumption)')}<div class="preview-segment" role="group" aria-label="新增采纳率">${button('data-bundle-adoption="0.05" aria-pressed="false"','5%','5%')}${button('data-bundle-adoption="0.25" aria-pressed="true"','25%','25%')}${button('data-bundle-adoption="0.5" aria-pressed="false"','50%','50%')}</div></div>${text('p','preview-unit','每 100 个覆盖订单 · 元。净额按原值计算，分项四舍五入可能相差 1 分。','CNY per 100 covered orders. Net uses unrounded values. Rounded lines may differ by ¥0.01.')}
 <dl class="preview-ledger"><div class="preview-ledger-row"><dt>${text('span','','新增毛利贡献','New gross margin')}<span class="preview-ledger-track"><span data-bundle-bar style="transform:scaleX(${r.addedMargin/scale})"></span></span></dt><dd data-bundle-added>${money(r.addedMargin)}</dd></div><div class="preview-ledger-row"><dt>${text('span','','既有顾客让利','Existing buyer discounts')}<span class="preview-ledger-track is-loss"><span data-bundle-loss-bar style="transform:scaleX(${r.existingLoss/scale})"></span></span></dt><dd data-bundle-loss>−¥${perHundred(r.existingLoss)}</dd></div><div class="preview-ledger-total" data-bundle-sign="positive"><dt>${text('span','','净增贡献','Net contribution change')} <strong data-bundle-verdict data-zh="开始多赚" data-en="Earning more">开始多赚</strong></dt><dd data-bundle-net>${money(r.marginLift)}</dd></div></dl>
 <details class="cent-proof"><summary>${text('span','','每单多花 1 分钱，算进去试试','Test an extra ¥0.01 per order')}</summary>
 <div><div>${text('span','','每百单处理费','Handling per 100')}<b>−¥1.00</b></div>
 <div>${text('span','','扣费后每百单增量','Change after fees per 100')}<output data-cent-after>${money(centCheck({net:r}).after)}</output></div></div>
 ${text('p','','由盈转亏。先查实际处理费，再决定要不要扩大试验。','The gain flips to a loss. Check the actual cost before expanding the test.').replace('<p ','<p data-cent-note ')}</details>
 <p class="preview-break-even">${text('span','','在这些价格与成本下，达到平衡至少需要','Break-even adoption under these prices and costs')} <strong data-bundle-break-even>${breakEven.rate==null?'不可达':(breakEven.rate*100).toFixed(1)+'%'}</strong>${text('span','','的未买全者补齐；不是对真实采纳的预测。',' of previous partial buyers to complete the set; not a demand forecast.')}</p>
 <details class="preview-discovery"><summary><span>${text('span','','合成订单里的一个候选','One candidate from synthetic orders')}<strong>${e(c.items.join(' + '))}</strong></span>${text('span','','查看发现依据','Inspect the evidence')}</summary><div class="preview-discovery-facts">${[['全部合成订单','Synthetic orders',bundleFixture.orderCount],['原本已买全','Already bought both',c.hitCount],['含至少一件的订单','Orders containing either',c.matchedCount]].map(([zh,en,n])=>`<p>${text('span','',zh,en)}<strong>${n.toLocaleString('en-US')}</strong></p>`).join('')}</div>${text('p','','选这个常见组合演示让利风险；它不是收益最高的候选。共购说明相关，不证明打折会带来新增。','A familiar pair chosen to show discount leakage, not the highest-return candidate. Co-purchase is association, not proof of new demand.')}</details>
 <details class="preview-assumptions"><summary>${text('span','','查看价格、人群与成本假设','Prices, populations and cost assumptions')}</summary><p>${text('span','',`原价 ¥${c.listPrice.toFixed(2)}，套餐 ¥${c.bundleP.toFixed(2)}；覆盖订单原平均支出 ¥${c.partialSpend.toFixed(2)}，其中 ${(c.hitRate*100).toFixed(1)}% 原本买全；成本率 ${(c.costRatio*100).toFixed(0)}%，既有整套顾客全部领折扣。`,`List ¥${c.listPrice.toFixed(2)}, bundle ¥${c.bundleP.toFixed(2)}; previous spend ¥${c.partialSpend.toFixed(2)} per covered order, ${(c.hitRate*100).toFixed(1)}% already bought both; ${(c.costRatio*100).toFixed(0)}% cost ratio, all previous full buyers redeem.`)}</p></details>
 <details class="preview-test-plan" data-bundle-plan><summary>${text('span','','下一步：怎样验证这个候选？','Next: how should this candidate be tested?')}</summary><div><p data-bundle-plan-result>${text('span','',`当前假设净增 ${money(r.marginLift)} / 100 个覆盖订单。先核对口径，不能据此宣布上线。`,`The scenario gives ${money(r.marginLift)} per 100 covered orders. Verify definitions before considering rollout.`)}</p><ol><li data-zh="先核对份量、覆盖人群与商品成本。" data-en="Verify portions, covered populations and costs.">先核对份量、覆盖人群与商品成本。</li><li data-zh="用小流量对照，区分新增购买与老顾客领折扣。" data-en="Use a small controlled test to separate new purchases from existing-buyer discounts.">用小流量对照，区分新增购买与老顾客领折扣。</li><li data-zh="预先约定贡献毛利、退款与复购的判断条件。" data-en="Predefine contribution, refund and repeat-purchase criteria.">预先约定贡献毛利、退款与复购的判断条件。</li></ol><a href="${e(previewURL('bundles'))}" target="_blank" rel="noopener" data-zh="进入完整验证计划 ↗" data-en="Open full validation plan ↗">进入完整验证计划 ↗</a></div></details></div>
 <p class="preview-outcome" data-bundle-status role="status">${text('span','',`未计处理费，每 100 个覆盖订单多赚 ¥${perHundred(r.marginLift)}。`,`¥${perHundred(r.marginLift)} more per 100 covered orders under these assumptions.`)}</p>${fixture('bundlePreviewInput',c)}`;
}
function posterWorkshop(){
 const {room}=createTastePreview();
 return `${path([['同一份文案','The same words'],['试不同构图','Try compositions'],['作品先带走','Export before memory']])}
 <div class="preview-composition" data-ui><div class="preview-composition-controls"><h4 data-zh="先试 6 种 · 完整版 12 种" data-en="Preview 6 of 12 layouts">先试 6 种 · 完整版 12 种</h4><div class="preview-segment" role="group" aria-label="构图方向">${Object.entries(DIRECTIONS).map(([id,d])=>button(`data-taste-direction="${id}" aria-pressed="${id==='swiss'}"`,d.name,({swiss:'Swiss modernism',deconstructed:'Deconstructivism',editorial:'Editorial',bauhaus:'Bauhaus geometry',japanese:'Japanese whitespace',risograph:'Two-ink print'})[id])).join('')}</div>${text('p','','内容相同，只切换设计方向。这里没有记录你的偏好。','The copy stays the same. Changing direction here does not save a preference.')}<dl class="preview-poster-steps"><div>${text('dt','','完整工具里','In the full tool')}${text('dd','','6 种感受推荐、24 个主题和排版诊断','6 moods, 24 themes and layout diagnostics')}</div><div>${text('dt','','带走作品','Take your work')}${text('dd','','PNG / SVG · 竖版 / 方形 / 横版','PNG / SVG · Portrait / square / landscape')}</div><div>${text('dt','','记住什么','What to remember')}${text('dd','','单独确认范围，可导入旧说明书再用','Confirm scope separately; import a brief to reuse it')}</div></dl></div><div class="preview-composition-sheet" data-taste-canvas>${directionSvg(room,posterContent)}</div></div>
 <p class="preview-outcome" data-taste-status role="status">${text('span','','正在试瑞士构图。导出作品不要求保存长期偏好。','Trying the Swiss composition. Exporting does not require a lasting preference.')}</p>`;
}
function commute(){
 const f=JSON.parse(fs.readFileSync(new URL('../assets/demo-preview/commute-example.json',import.meta.url),'utf8')),d=f.tradeoff;
 return `${path([['输入自己的路线','Enter your routes'],['核对时间与费用','Compare time and fare'],['校准并保存选择','Calibrate, then choose']])}
 <div class="preview-commute" data-ui><div class="preview-commute-focus"><span data-zh="先关心什么？" data-en="What matters first?">先关心什么？</span><div class="preview-segment" role="group" aria-label="比较关注点">${button('data-commute-focus="cheapest" aria-pressed="true"','费用','Cost')}${button('data-commute-focus="fastest" aria-pressed="false"','时间','Time')}${button('data-commute-focus="steadiest" aria-pressed="false"','波动','Variation')}</div></div>
 <div class="preview-commute-routes">${f.routes.map(r=>`<section data-commute-route="${e(r.id)}" data-focused="${f.focus.cheapest.includes(r.id)}"><h4>${e(r.name)}</h4><p class="preview-commute-month"><strong>¥${r.monthly.cost.toFixed(0)}</strong>${text('span','',' / 月往返',' / month, round trips')}</p><dl><div>${text('dt','','月中位耗时','Monthly median')}<dd>${r.monthly.hoursP50.toFixed(1)} h</dd></div><div>${text('dt','','单程 P10–P90','One-way P10–P90')}<dd>${r.daily.p10.toFixed(0)}–${r.daily.p90.toFixed(0)} ${text('span','','分钟','min')}</dd></div><div>${text('dt','','建议出门','Suggested departure')}<dd>${e(r.departure)}</dd></div></dl><span class="preview-commute-estimate" data-zh="演示估计 · 非实测" data-en="Illustrative estimate · Not observed">演示估计 · 非实测</span></section>`).join('')}</div>
 <div class="preview-commute-exchange"><div>${text('span','','打车每月多花','Taxi monthly premium')}<strong>¥${d.extraCost.toFixed(0)}</strong></div><div>${text('span','','月中位时间节省','Monthly median time saved')}<strong>${d.savedHours.toFixed(1)} h</strong></div><div>${text('span','','每省一小时多付','Cost per hour saved')}<strong>${d.pricePerHour==null?'—':'¥'+d.pricePerHour.toFixed(1)}</strong></div></div>
 ${text('p','preview-unit',`每月 ${f.settings.daysPerMonth} 天往返；模型内时间范围，不是未来准点率。`,`Round trips over ${f.settings.daysPerMonth} days. Modelled ranges are not a punctuality guarantee.`)}</div>
 <p class="preview-outcome" data-commute-status role="status">${text('span','','先看费用；切换关注点只改变强调，不替你决定或保存选择。','Cost is highlighted first. Switching priorities changes emphasis, not your choice or saved state.')}</p>${fixture('commutePreviewInput',f)}`;
}
function menu(){
 const m=menuTrial();
 return `<div class="menu-try" data-ui>
 <div class="menu-query"><small>${text('span','','原始搜索词','Search query')}</small><blockquote lang="en">${m.query}</blockquote>
 <div class="preview-segment" role="group" aria-label="排序 / Ranking">${button('data-menu-try="popular" aria-pressed="true"','销量优先','Sales first')}${button('data-menu-try="intent" aria-pressed="false"','菜名匹配优先','Name match first')}</div></div>
 <dl data-menu-metrics data-match="false"><div><dt>${text('span','','首位菜品','Top dish')}</dt><dd data-trial-first data-zh="${e(m.zh)}" data-en="${e(m.en)}">${e(m.zh)}</dd></div>
 <div><dt>${text('span','','找回目标菜','Intended dish found')}</dt><dd data-menu-found>${m.hit} / ${m.total}</dd></div>
 <div><dt>${text('span','','目标菜排第一','Intended dish first')}</dt><dd data-menu-top>${m.top} / ${m.total}</dd></div></dl></div>
 <p class="preview-outcome" data-menu-summary role="status">${text('span','','鸡肉卷已经被找到，却排在鹰嘴豆饼之后。试试优先匹配菜名。','The chicken wrap was found, but falafel ranks first. Try ranking by name.')}</p>`;
}
function flight(){
 const trial=flightTrial();
 const y=value=>value/paper.sourceSize[1]*100+'%';
 return `<div class="flight-try" data-ui>
  <div class="flight-ad" style="--terms:${y(paper.crops.clipped[1])};--overlay:${y(paper.safeRect[3])}">
   <strong data-flight-claim data-zh="${e(trial.headline[0])}" data-en="${e(trial.headline[1])}">${e(trial.headline[0])}</strong>
   <img src="/first-flight/art/hillside.jpg" alt="" loading="lazy" width="180" height="180">
   <span aria-hidden="true" class="flight-terms">${text('span','',...paper.qualifier)}</span>
   ${text('span','flight-overlay','平台操作层','Platform controls')}
  </div>
  <div class="flight-check">
   ${text('span','',...paper.product)}
   ${text('strong','',...paper.landing.headline)}
   <div>${text('span','','老客结账','Returning customer pays')} <b>${trial.price}</b></div>
  </div>
  <div class="flight-review"><div role="status" aria-atomic="true">
   <strong data-flight-count>${text('span','',...trial.count)}</strong>
   <p class="preview-outcome" data-flight-status>${text('span','',...trial.remaining)}</p></div>
   ${button('data-flight-edit aria-pressed="false"','改掉人人','Remove “everyone”')}
  </div>
 </div>`;
}
function nextScreen(){
 const {frames,count,topic,message,histories}=nextTrial();
 const strip=frames.map(item=>`<li data-camping="${item.topic==='camping'}" data-next-id="${item.id}"><img loading="lazy" src="${photograph(item.id)}" alt=""><b>${number(item.id)}</b>${text('small','',...item.subject)}${text('span','showcase-sr',...item.title)}</li>`).join('');
 return `<div class="next-try" data-ui>
  <ol data-next-grid>${strip}</ol>
  <div class="next-choices">
   <div>${text('span','',...topic)} <strong data-next-count>${count}</strong>${button('data-next-undo','撤销','Undo')}</div>
   ${button('data-next-choice="excludeWatch" aria-pressed="false"','替朋友查的','For a friend')}
   ${button('data-next-choice="pauseTopic" aria-pressed="false"','今天看够了','Not today')}
   ${button('data-next-choice="muteAuthor" aria-pressed="false"','隐藏作者','Hide creator')}
   <div class="next-histories">${histories.map(row=>`<button type="button" disabled data-next-scene="${row.key}" aria-pressed="${row.key==='weekend'}">${row.key==='regular'?text('span','','常看露营','Often'):text('span','','偶尔看露营','Sometimes')}<b>${row.before} / ${row.positions.length}</b></button>`).join('')}</div>
   <p class="preview-outcome" data-next-status role="status">${text('span','',...message)}</p>
  </div>
 </div>`;
}
export const previewRenderers={'first-flight':flight,'next-screen':nextScreen,menu,trust:evaluation,taste:posterWorkshop,'shared-choice':shared,bundles:bundle,commute,execution,rag};
