import {scopeName,caption} from './carry.js?v=6.1';
import {showSet} from './materials.js?v=6.1';
import {intents} from './themes.js?v=6.1';
import {pickTheme,checkLayout,moodGuide,secondBrief} from './curator.js?v=6.1';
import {openTransfer} from './transfer.js?v=6.1';
import {openArchive} from './archive.js?v=6.1';
import {openLens} from './lens.js?v=6.1';
import {checkPaint} from './paint.js?v=4';
import {t,translateStudy,mood,valueName,lessonTitle,explain,specimen,studyDetail,profile,setupPractice,setupInk} from './studies.js?v=6.1';
import {hasUnappliedCopy,validateCopy,withBrief,exampleIds} from './studio-state.js?v=5';
import {ARTBOARDS,artworkDefault,normalizeArtwork,packedArtwork,artworkSignature,canvasProvenance,restoreSceneDirection} from './artwork.js?v=6.1';
import {imageFromFile,storeImage,readImage,clearImages} from './image-store.js?v=4';
import {feedbackSuggestions,revokePreference,restorePreferenceSnapshot,memoryTime} from './interaction-helpers.js?v=4';
import {visibleRoom, replacedRules, trialParameter, posterPng, savePreference} from './exports.js?v=6.1';
import {DIRECTIONS,layoutStatus} from './studio-directions.js?v=6.1';
import {compareAuthorizedScenes,namespaceSceneSvg} from './scene-comparison.js?v=6.1';
import {parseBrief,importPreview,applyBrief,validCandidate} from './preferences.js?v=6.1';
import { Room, OPTIONS, parseFeedback, validChoice } from "./engine.js?v=6.1";
import { paintedPair, createComparison, applyComparison, comparisonIsCurrent, briefMarkdown, posterSvg, styleBrief, DIMENSIONS } from './experiments.js?v=6.1';
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const room = new Room();
room.artwork=artworkDefault();
const STORE = "tasteroom-v1";
let timer,
  epoch = 0,
  running = false,
  queue = [],
  storageOK = true;
let mode = "mock";
let lensBackup=null,originalPrint=null;
let comparison=null,comparisonSide=null,memoryUndo=null;
let artworkFingerprint='',editorDetails=null,imageNotice='',imageEpoch=0;
let exportRequest=null,galleryReturn=null,comparisonReturn=null,keyboardInput=false;
document.addEventListener('keydown',()=>{keyboardInput=true;});document.addEventListener('pointerdown',()=>{keyboardInput=false;});
const detailIds=['editWhen','editWhere','editAction'],detailKeys=['when','where','action'];
const copyIds=['editCategory','editTitle','editSubtitle','editFooter'];
let appliedExamples=exampleIds(null,true),editingExamples=null;
const eventPresets=[{when:'周六 19:30',where:'城市放映室',action:'自由入场 · 请提前报名'},{when:'周日 14:00',where:'街角书店',action:'带一本旧书，换一个故事'},{when:'周五 16:00',where:'团队交流室',action:'面向所有好奇产品的人'}];
let explorer=null,activePath="create",candidates=[],importDraft=null;
let feedbackHints=null,lastFeedback=null,editorDraft=null,lastDownloadUrl=null,exportedArt=null,restoredCanvas=false;
// Existing memories survive; a fresh session starts with an editable Swiss canvas.
if(room.round!==2){room.round=2;room.canvas.artDirection='swiss';room.base.artDirection='swiss';}
function displayedRoom(){return visibleRoom(room,comparison,comparisonSide);}
fetch("./mode.json")
  .then((r) => r.json())
  .then((c) => {
    mode = c.mode === "model" ? "model" : "mock";
    if (mode === "model")
      $('.runtime-badge summary').textContent='SERVER MODEL';
    if(mode==='model')$('.runtime-badge p').textContent =
        "服务端模型解析 · 本地执行工具 · 失败自动降级";
  })
  .catch(() => {});
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
try {
  const raw=localStorage.getItem(STORE);room.restore(raw);
  const saved=JSON.parse(raw||"null");room.artwork=normalizeArtwork(saved?.artwork);if(saved?.editorDetails&&detailKeys.every(k=>typeof saved.editorDetails[k]==='string'&&saved.editorDetails[k].length<=100))editorDetails=saved.editorDetails;if(Array.isArray(saved?.editorDraft)&&saved.editorDraft.length===4&&saved.editorDraft.every(s=>typeof s==='string'&&s.length<=180))editorDraft=saved.editorDraft;candidates=Array.isArray(saved?.candidates)?saved.candidates.filter(validCandidate).slice(0,2):[];if(saved?.draftCanvas&&Object.entries(saved.draftCanvas).every(([d,v])=>validChoice(d,v))){room.canvas={...room.canvas,...saved.draftCanvas};room.base={...room.canvas};restoredCanvas=true;}
  appliedExamples=exampleIds(saved?.appliedExamples,!room.draftContent);
  // A draft from an older version may contain user's own contact details.
  editingExamples=editorDraft ? exampleIds(saved?.editingExamples,false) : null;
} catch {
  storageOK = false;
}
const names = {
  artDirection: "设计方向",
  layoutDensity: "留白",
  typography: "字体",
  alignment: "对齐",
  colorMood: "色彩",
  decorElements: "装饰",
};
const ctx = { global: "全局", personal: "个人展览／活动", work: "工作汇报" };
const content = [
  [
    "周末灵感计划",
    "无用之美<br>周末放映室",
    "把日常调慢一格。<br>看一部电影，聊一段生活。",
    "城市漫游 · 自由入场",
  ],
  [
    "春日交换计划",
    "带一本书<br>换一个周末",
    "把读过的故事，递给陌生人。<br>旧书交换与一杯慢咖啡。",
    "街角书店 · 原创样例",
  ],
  [
    "工作分享计划",
    "从想法<br>到下一步",
    "一次关于产品判断的分享。<br>把问题想清楚，把动作做具体。",
    "团队交流 · 虚构活动",
  ],
];
const contentStarters=[{copy:content[0],details:eventPresets[0]},{copy:['一起做点事','创作者招募\n让想法发生','寻找愿意动手的人。\n设计、文字、技术，欢迎带上你的作品。','城市创作小组 · 原创示例'],details:{when:'11月30日前',where:'线上与城市共创空间',action:'附一份作品报名 · 期待认识你'}},{copy:content[2],details:eventPresets[2]}];
function persist() {
  try {
    localStorage.setItem(STORE, JSON.stringify({...JSON.parse(room.save()),draftCanvas:room.canvas,artwork:packedArtwork(room.artwork),candidates:candidates.map(c=>({...c,artwork:packedArtwork(c.artwork)})),editorDraft,editorDetails,appliedExamples,editingExamples}));
  } catch {
    storageOK = false;
  }
}
function stop() {
  epoch++;
  clearTimeout(timer);
  running = false;
  queue = [];
}
function speak(t) {
  $("#reply").textContent = t;
}
function renderChoices() {
  const color = explorer?.round === 1;
  const currentContent=room.draftContent||content[room.content%content.length];
  $("#question").textContent = color
    ? "哪一种颜色，更像你？"
    : "哪一张，让你想多看一眼？";
  $("#round").textContent = color ? "色彩选择 · 2 / 2" : "版式选择 · 1 / 2";
  $("#choices").innerHTML = ["a", "b"].map((side,i)=>{
    const variant={...room.canvas,artDirection:room.canvas.artDirection==='free'?'swiss':room.canvas.artDirection,...(color?{colorMood:i===0?'high_contrast':'monochrome'}:{layoutDensity:i===0?'compact':'airy',typography:i===0?'rational_sans':'editorial_serif'})};
    const label=color?(i===0?'高对比撞色':'克制单色'):(i===0?'紧凑无衬线':'留白书刊');
    return `<button class="choice" data-choice="${side}" aria-label="选择${i===0?'A':'B'}：${label}"><div class="explore-poster">${posterSvg({...room,canvas:variant},currentContent)}</div><span class="choice-label"><span>${label}</span><span>偏爱这张 ↗</span></span></button>`;
  }).join('');

}
function renderMemories() {
  profile(room,OPTIONS,ctx);
  $("#effectiveRules").innerHTML=room.effective().map(m=>`<p><strong>${esc(names[m.dimension])}</strong> ${esc(OPTIONS[m.dimension][m.preference])}<small>${esc(ctx[m.context])} · ${m.type==='explicit'?'已授权 / 生效中':'待验证线索'}<br>${esc(memoryTime(m))}</small><button type="button" data-revoke="${esc(m.id)}" aria-label="撤销${esc(ctx[m.context])}${esc(names[m.dimension])}规则">撤销</button></p>`).join('')||'<p class="empty">还没有保存规则。当前构图和导出都不要求授权记忆。</p>';
  $('#authorizedScenes').innerHTML=['personal','work'].map(scope=>{const rules=room.memories.filter(m=>m.context===scope&&m.status==='active'&&m.type==='explicit'&&!m.id.startsWith('once_'));const latest=rules.slice().sort((a,b)=>(Date.parse(b.updatedAt||b.createdAt||'')||0)-(Date.parse(a.updatedAt||a.createdAt||'')||0))[0];return `<section><strong>${ctx[scope]}</strong><span>${rules.length?'已授权 '+rules.length+' 项':'尚未授权'}</span><small>${latest?esc(memoryTime(latest)):'仅试用不产生场景记忆'}</small><button type="button" data-context="${scope}">查看这个场景</button></section>`;}).join('');
  const relevant = room.memories.filter(
    (m) =>
      m.status === "active" &&
      (m.context === "global" || m.context === room.context),
  );
  for (const type of ["explicit", "implicit"]) {
    const list = relevant.filter((m) => m.type === type);
    $("#" + type + "Count").textContent = list.length;
    $("#" + type + "Memories").innerHTML = list.length
      ? list
          .map(
            (m) =>
              `<article class="memory ${room.focus === m.id ? "focused" : ""}"><div class="memory-title"><b>${esc(OPTIONS[m.dimension][m.preference])}</b><span>${type === "explicit" ? "本人明确规则" : "待验证线索"}</span></div><p>${esc(m.sourceReason)}</p><div class="memory-actions"><select aria-label="${esc(names[m.dimension])}记忆的场景" data-memory-context="${m.id}">${Object.entries(
                ctx,
              )
                .map(
                  ([k, v]) =>
                    `<option value="${k}" ${m.context === k ? "selected" : ""}>${v}</option>`,
                )
                .join(
                  "",
                )}</select>${type === "implicit" ? `<button data-lock="${m.id}">锁定</button>` : ""}<button data-delete="${m.id}">删除</button><button data-evidence="${m.id}" aria-label="查看${esc(names[m.dimension])}依据">依据 ↗</button></div></article>`,
          )
          .join("")
      : `<p class="empty">${type === "explicit" ? "你的明确指令会放在这里。<br>它不会把猜测当成你的命令。" : "做两次直觉选择，看看它猜中了什么。"}</p>`;
  }
  $("#memoryCount").textContent = relevant.filter(m=>m.type==='explicit' && m.status==='active' && !m.id.startsWith('once_')).length;
}
function renderLogs() {
  const labels = {
    upsert_memory: "记录偏好及来源",
    update_canvas: "依照记忆修改画布",
    rollback_canvas: "撤回指定操作，保留其他修改",
    redo_canvas: "恢复已撤回操作",
    ask_conflict_resolution: "发现冲突，暂停并请求仲裁",
    resolve_conflict: "应用你的仲裁",
    manage_memory: "用户直接管理记忆",
    confirm_comparison: "单变量对照后，由本人确认适用范围",
    skip_comparison: "两张都不选，没有推断偏好",
  };
  $("#logCount").textContent = room.logs.length;
  $("#logs").innerHTML =
    [...room.logs]
      .reverse()
      .map((l) => {
        const s = room.history.find((s) => s.id === l.args.step_id);
        return `<div class="log"><code>${esc(l.tool)}(${esc(JSON.stringify(l.args))})</code><p>${esc(labels[l.tool] || l.tool)}</p>${l.tool === "update_canvas" && s?.active ? `<button data-rollback="${s.id}">撤回并纠偏</button> <button data-evidence="${s.memory}">查看依据</button>` : ""}</div>`;
      })
      .join("") ||
    '<p class="empty">还没有调用。每一条记录都来自实际状态变化。</p>';
}
const linkedStyle=new URLSearchParams(location.search);
const linkedDirection=linkedStyle.get('direction');
const badStyle=['v','direction'].some(k=>linkedStyle.getAll(k).length>1) ||
 (linkedStyle.has('v')&&linkedStyle.get('v')!=='1') ||
 (linkedStyle.has('direction')&&!Object.hasOwn(DIRECTIONS,linkedDirection));
const publicStyles=new Set(['swiss']);
let lastStyle=null,wasComparing=false;
const styleNames={...Object.fromEntries(Object.entries(DIRECTIONS).map(([k,v])=>[k,v.en])),swiss:'Swiss',deconstructed:'Deconstructivist',editorial:'Editorial',bauhaus:'Bauhaus',japanese:'Japanese minimal',risograph:'Two-ink print',free:'Custom'};
function syncStyle(direction){
  $('#directionPreview').dataset.style=direction;
  if(comparison){wasComparing=true;return;}
  if(!wasComparing&&lastStyle===direction)return;
  lastStyle=direction;wasComparing=false;
  // Only styles explicitly tried in this tab can enter a share URL.
  const url=new URL(location.href);
  if(publicStyles.has(direction)&&Object.hasOwn(DIRECTIONS,direction)){
    url.searchParams.set('v','1');url.searchParams.set('direction',direction);
  }else{
    url.searchParams.delete('v');url.searchParams.delete('direction');
  }
  if(location.protocol!=='file:'&&url.href!==location.href)history.replaceState(history.state,'',url);
  document.dispatchEvent(new CustomEvent('demo-insight',{detail:[
    '当前画布 · '+(DIRECTIONS[direction]?.name||'自由参数')+'。切换构图不改变授权。',
    'Canvas · '+styleNames[direction]+'. Changing layouts does not grant permission.'
  ]}));
}
function render() {
  $('#appliedNote').hidden=true;
  if(comparison&&!comparisonIsCurrent(room,comparison)){comparison=null;comparisonSide=null;}
  const ready = !explorer;
  if(!running)$('#exportPng').textContent=t('导出 PNG ↗','Export PNG ↗');
  const shown=displayedRoom();


  $('#storageNotice').hidden=storageOK;$('#storageNotice').textContent='本机存储不可用；仍可编辑、比较和导出，刷新会结束本次草稿。';
  $("#probe").hidden = ready;
  $("#experiment").hidden = !ready;
  if (!ready) renderChoices();
  const p = $("#poster");
  Object.entries({
    density: "layoutDensity",
    typography: "typography",
    alignment: "alignment",
    color: "colorMood",
    decor: "decorElements",
  }).forEach(([k, v]) => (p.dataset[k] = shown.canvas[v]));
  const c = room.draftContent || content[room.content % content.length];
  $("#posterCategory").textContent = c[0];
  $("#posterHeading").innerHTML = c[1].split(/<br\s*\/?\s*>|\n/i).map(esc).join('<br>');
  $("#posterSub").innerHTML = c[2].split(/<br\s*\/?\s*>|\n/i).map(esc).join('<br>');
  $("#posterFooter").textContent = c[3];
  const direction=shown.canvas.artDirection||'free',visual=$('#directionPreview');
  syncStyle(direction);
  $('#tryInk').hidden=direction!=='risograph';
  $('#canvasTitle').textContent=valueName(direction,OPTIONS.artDirection[direction]);
  visual.hidden=false;p.hidden=true;
  const stamp=JSON.stringify([shown.canvas,room.posterSettings,c,artworkSignature(room.artwork),!!room.artwork.image?.dataUrl]);
  if(exportedArt)showExportState(stamp);
  if(stamp!==artworkFingerprint){artworkFingerprint=stamp;visual.innerHTML=posterSvg(shown,c);const object=visual;object.getAnimations().forEach(a=>a.cancel());if(!keyboardInput&&!matchMedia('(prefers-reduced-motion:reduce)').matches)object.animate([{opacity:.65,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:240,easing:'cubic-bezier(.16,1,.3,1)'});}
  $$('[data-direction]').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.direction===direction));b.disabled=!!room.pending});
  const directionRule=room.effective().find(m=>m.dimension==='artDirection'&&m.preference===direction&&m.type==='explicit');
  $('#rememberDirection').hidden=!ready||direction==='free'||!!comparison;$('#rememberDirection').disabled=!!room.pending||running||directionRule?.context===room.context;
  $('#rememberDirection').textContent=directionRule?.context===room.context?'✓ 当前场景已记住该方向':'记住当前场景的设计方向';
  $('#directionStatus').textContent=ready?(directionRule?`「${OPTIONS.artDirection[direction]}」已按你授权的${ctx[directionRule.context]}规则应用。`:`正在试用「${OPTIONS.artDirection[direction]}」；这次试用不会新增长期记忆。`):'也可以先完成两次直觉选择，再拆开验证偏爱。';
  $('#updateContent').disabled=!!room.pending||running;syncEditStatus();
  const layout=layoutStatus(shown,c);$('#overflowActions').hidden=layout.ok;$('#layoutWarning').hidden=layout.ok;$('#layoutWarning').textContent=layout.issues.join('；')+'。内容保留，调整后才能导出。';
  const provenance=canvasProvenance(room,shown),a=room.artwork,board=ARTBOARDS[a.format];
  $('#provenanceDirection').textContent=`当前构图：${OPTIONS.artDirection[provenance.direction]} · ${provenance.remembered?'✓ 当前场景已记住':provenance.inherited?'沿用已授权全局方向':'临时试用未记入记忆'}`;
  $('#provenanceTrial').textContent=provenance.temporary?'含临时试用改动 · 不改变已授权规则':'作品内容与长期偏好分别保存';
  $('#restoreSceneDirection').hidden=!provenance.canRestore;$('#restoreSceneDirection').disabled=!!room.pending||running;
  $('#canvasCaption').textContent=board.width+' × '+board.height+'   /   '+t(board.name,{portrait:'Portrait',square:'Square',landscape:'Landscape'}[a.format]);
  $('#artboardFormat').value=a.format;$('#imageAdjustments').hidden=!a.image;$('#imageFit').value=a.imageFit;$('#imageX').value=a.imageX;$('#imageY').value=a.imageY;
  $('#imageStatus').textContent=imageNotice||(a.image?(a.image.dataUrl?'当前主图仅在本机使用；切换构图和尺寸可重新检查裁切。':'主图未恢复，请重新选择或移除；其余作品和偏好保留。'):'JPG / PNG / WebP，最大5MB，只在本机处理。');
  const design=DIRECTIONS[direction];$('#directionCapacity').textContent=design?mood(direction):t('自由调整这张海报','Fine-tune this poster');
  $('#titleScale').value=String(Math.round((room.posterSettings?.titleScale||1)*100));$('#titleScaleValue').textContent=$('#titleScale').value+'%';$('#lineBreaks').value=room.posterSettings?.lineBreaks||'auto';$('#densityControl').value=shown.canvas.layoutDensity;
  $('#openDirections').disabled=!!room.pending;$('#quickDirections').disabled=!!room.pending;$('#pinCandidate').disabled=!!room.pending||running||candidates.length>=2;$('#pinCandidate').textContent=candidates.length>=2?'已满，移除后再留':'留作候选';
  renderDirections(c);renderCandidates();
  $$("[data-context]").forEach((b) => {
    b.setAttribute("aria-pressed", b.dataset.context === room.context);
    b.disabled = !!room.pending;
  });
  $("#contextNote").textContent =
    ctx[room.context] +
    "：明确规则优先，继承全局偏好。" +
    (!storageOK ? " 浏览器禁用存储，本次仅保存在内存。" : "");
  renderMemories();
  renderLogs();
  document.body.classList.toggle("has-conflict", !!room.pending);
  $("#conflict").hidden = !room.pending;
  $("#feedback").hidden = !!room.pending;
  if (room.pending) {
    const p = room.pending;
    $("#conflictText").textContent =
      `原记忆「${OPTIONS[p.dimension][p.old.preference]}」（${ctx[p.old.context]}）与新要求「${OPTIONS[p.dimension][p.value]}」冲突。你希望记住到什么范围？`;
    showBrain(false);
  }
  $("#pause").textContent = running ? "暂停整理" : "按记忆重新整理";
  $("#runState").textContent = room.pending
    ? "等待你的仲裁"
    : running
      ? "逐步整理中…"
      : "可随时纠偏";
  $("#redo").disabled = !room.history.some((s) => !s.active) || !!room.pending;
  $("#newContent").disabled = !!room.pending;
  $("#pause").disabled = !!room.pending;
  $('#startComparison').disabled=!!room.pending;
  $('#exportBrief').disabled=!ready||!!room.pending||running;
  $('#exportPoster').disabled=!ready||!!room.pending||running||!layout.ok;
  $('#exportPng').disabled=!ready||!!room.pending||running||!layout.ok;
  $('#crossSceneCompare').disabled=!ready||!!room.pending||running||!!comparison;
  $('#exportBriefJson').disabled=!ready||!!room.pending||running;
  $('#importBrief').disabled=!!room.pending||running;
  $('#undoMemory').disabled=!memoryUndo||!!room.pending||running;
  $$(".phases li").forEach((el,i)=>el.classList.toggle('current',i===(comparisonSide?2:comparison?1:0)));
  $('#openLens').hidden=!!comparison||!ready||!!room.pending||running;
  $('#editionTools').hidden=$('#openLens').hidden;
  $('#auxTools').hidden=$('#openLens').hidden;
  $('#returnPrint').hidden=!originalPrint||$('#openLens').hidden;
  $('#cleanPrint').hidden=$('#openLens').hidden;
  const clean=room.artwork.clean===true;
  $('#cleanPrint').setAttribute('aria-pressed',String(clean));
  $('#cleanPrint').textContent=clean?t('✓ 净版','✓ Clean'):t('去装饰字','Clean print');
  $('#cleanPrint').title=clean?t('恢复装饰字与编号','Restore edition lettering'):t('隐藏装饰字与编号，保留你的文案','Hide decorative type and numbers. Keep your copy.');
  if(lensBackup && lensBackup.stamp!==stamp)lensBackup=null;
  $('#restoreLens').hidden=!lensBackup||!!comparison||!!room.pending;
  const step=[...room.history].reverse().find(s=>s.active);
  const undoTrial=!$('#restoreLens').hidden;
  const label=undoTrial?t('撤销试排','Undo layout'):step?t('撤回'+DIMENSIONS[step.dimension],'Undo '+({artDirection:'style',typography:'type',alignment:'alignment',decorElements:'decor',layoutDensity:'spacing',colorMood:'ink'}[step.dimension])):t('撤回','Undo');
  $('#undo').disabled=(!step&&!undoTrial)||!!room.pending||!!comparison;
  $('#undo').title=label;$('#undo').setAttribute('aria-label',label);$('#undo span').textContent=label;
  $('#secondPrint').hidden=!ready||running||!!room.pending||!!comparison||!layout.ok;
  $('#openArchive').hidden=!ready||!!room.pending||running;
  renderComparison();
  $('#feedbackHints').hidden=!feedbackHints;
  renderFeedbackProofs(c);
  $('#rememberFeedback').hidden=!lastFeedback||room.canvas[lastFeedback.dimension]!==lastFeedback.value||!!room.pending;
  persist();
  $('#storageNotice').hidden=storageOK;
}
function frameStudy(target){
  document.body.classList.remove('mobile-editing');
  $('#mobileEdit').setAttribute('aria-pressed','false');
  $('#mobileCanvas').setAttribute('aria-pressed','true');
  target.tabIndex=-1;target.focus({preventScroll:true});
  target.scrollIntoView({block:'start',behavior:'instant'});
}

const proofCache=new WeakMap();
function renderComparison(){
  const panel=$('#comparisonPanel'),copy=room.draftContent||content[room.content%content.length];
  const desk=$('.print-desk');
  desk.classList.toggle('paired',!!comparison&&!comparisonSide);
  desk.classList.toggle('chosen',!!comparisonSide&&!!comparison);
  panel.hidden=!comparison;
  $('#lesson').hidden=!!comparison;
  $('.artboard').hidden=!!comparison&&!comparisonSide;
  if(!comparison){
    $('#comparisonVariants').replaceChildren();
    specimen($('#typeSpecimen'),copy,[room.canvas,{...room.canvas,typography:room.canvas.typography==='rational_sans'?'editorial_serif':'rational_sans'}]);
    return;
  }
  const {dimension:d,variants}=comparison;
  $('#comparisonDimension').value=d;
  $('#directionPair').hidden=d!=='artDirection';
  $('#comparisonTitle').textContent=lessonTitle(d);
  $('#comparisonScopeNote').textContent=d==='artDirection'?t('看整体感觉，不单独判断字体或配色。','Compare the whole design, without inferring a font or colour preference.'):
    t('只换'+DIMENSIONS[d]+'，其他设置不动。','Only '+({typography:'type',layoutDensity:'spacing',colorMood:'colour',alignment:'alignment',decorElements:'decoration'}[d])+' changes.');
  const container=$('#comparisonVariants');
  container.replaceChildren();container.hidden=!!comparisonSide;
  $('#skipComparison').hidden=!!comparisonSide;
  $('#comparisonDecision').hidden=!comparisonSide;
  if(!comparisonSide)$('#saveForLater').open=false;
  if(!comparisonSide){
    const current=comparison;
    let proof=proofCache.get(current);
    if(!proof){
      proof={state:'checking'};
      proofCache.set(current,proof);
      checkPaint(paintedPair(room,current,copy)).then(state=>{
        proof.state=state;
        if(current===comparison&&!comparisonSide)renderComparison();
      });
    }
    if(proof.state!=='different'){
      $('#lookCloser').replaceChildren();
      const note=document.createElement('p');
      note.setAttribute('role','status');
      note.textContent=proof.state==='checking'?t('正在核对画面…','Checking the artwork…'):
        proof.state==='unknown'?t('未能核对画面，暂不记录。','Could not check the artwork. No choice recorded.'):
        t('两张海报看起来一样，这次不记录偏好。','These posters look alike. No preference will be recorded.');
      container.append(note);
      if(proof.state!=='checking'){
        const next=document.createElement('button');
        next.type='button';next.id='nextVisible';
        next.textContent=d==='typography'?t('改比留白 →','Compare spacing →'):t('改比字体 →','Compare type →');
        next.onclick=()=>beginComparison(d==='typography'?'layoutDensity':'typography');
        container.append(next);
      }
      return;
    }
    studyDetail(comparison,copy);
    variants.forEach((variant,i)=>{
      const side=i?'B':'A';
      const button=document.createElement('button');
      button.type='button';button.dataset.comparisonSide=side.toLowerCase();
      button.className='comparison-variant';
      const poster=document.createElement('span');poster.className='direction-preview';
      poster.innerHTML=posterSvg({...room,canvas:variant},copy);
      poster.setAttribute('aria-hidden','true');
      if(d==='layoutDensity'||d==='alignment'){
        const layout=layoutStatus({...room,canvas:variant},copy);
        const guide=document.createElement('i');
        guide.className='trim-guide';
        const x=layout.titleX+(variant.alignment==='centered'?layout.usable/2:layout.asym);
        guide.style.left=(100*x/layout.w)+'%';
        poster.append(guide);
      }
      const label=document.createElement('span');
      label.textContent=t('试用 '+side,'Try '+side)+'  →';
      button.append(poster,label);container.append(button);
    });
    return;
  }
  const v=variants[comparisonSide==='a'?0:1][d];
  const name=valueName(v,OPTIONS[d][v]);
  $('#canvasTitle').textContent=t('试用 ','Trying ')+comparisonSide.toUpperCase();
  $('#selectedPlate').textContent=t('正在试用','PROOF')+'  /  '+comparisonSide.toUpperCase();
  $('#comparisonChoice').textContent=name;
  $('#lessonReason').textContent=explain(d,v);
  const sceneName=key=>t(ctx[key],{personal:'Personal',work:'Work',global:'All scenes'}[key]);
  const current=$('[data-comparison-scope="current"]');
  current.hidden=room.context==='global';
  $('#sceneSave').textContent=t('仅用于','Only for ')+sceneName(room.context);
  current.querySelector('small').textContent=t('保留其他场景的选择','Other scenes stay unchanged');
  const replaced=scope=>replacedRules(room,d,scope).map(m=>sceneName(m.context)+' · '+valueName(m.preference,OPTIONS[d][m.preference])).join(' / ');
  const all=replaced('global'),local=replaced('current');
  $('#replacementSummary').textContent=t('只保存'+DIMENSIONS[d]+'。','Only this attribute will be saved. ')+
    (local&&room.context!=='global'?t('本场景会替换 ','This scene replaces ')+local+'。 ':'')+
    (all?t('所有场景会替换 ','All scenes replaces ')+all:t('目前没有旧选择需要替换。','No existing choice will be replaced.'));
}

// A native read-only dialog keeps the editor, context, undo history and memory untouched.
const sceneDialog=$('#sceneComparisonDialog');
const sceneOrigin={personal:'个人授权',work:'工作授权',global:'全局继承',default:'默认值'};
$('#crossSceneCompare').onclick=()=>{
 if($('#crossSceneCompare').disabled||room.pending||running||comparison||document.querySelector('dialog[open]'))return;
 const applied=room.draftContent||content[room.content%content.length];
 const model=compareAuthorizedScenes(room,applied);
 const posters=$('#sceneComparisonPosters');posters.replaceChildren();
 for(const view of model.scenes){
  const article=document.createElement('article');article.className='scene-poster';
  const heading=document.createElement('h3');heading.textContent=view.context==='personal'?'个人场景':'工作场景';
  const scope=document.createElement('p');scope.className='scene-scope';
  scope.textContent=view.sceneRuleCount?`${view.sceneRuleCount}项场景授权 · ${view.inheritedRuleCount}项全局继承`:`暂无场景授权 · ${view.inheritedRuleCount?'继承'+view.inheritedRuleCount+'项全局规则':'使用默认值'}`;
  const image=document.createElement('div');image.className='scene-poster-image';
  image.innerHTML=namespaceSceneSvg(posterSvg(view,view.content),'scene-'+view.context);
  article.append(heading,scope,image);
  const layout=layoutStatus(view,view.content);
  if(!layout.ok){const warning=document.createElement('p');warning.className='scene-capacity-warning';warning.textContent='这套规则下文案超出建议容量。请关闭对照，调整文案或方向后再检查。';article.append(warning);}
  posters.append(article);
 }
 const differences=$('#sceneComparisonDifferences');differences.replaceChildren();
 $('#sceneComparisonSummary').textContent=model.differences.length?`有${model.differences.length}项参数不同；差异来自各场景的授权及其全局继承。`:'两侧参数相同。尚未分别授权时会使用相同默认值；相同构图也可能来自不同的授权范围。';
 for(const difference of model.differences){
  const row=document.createElement('li'),title=document.createElement('strong');title.textContent=names[difference.dimension];row.append(title);
  for(const context of ['personal','work']){const value=difference[context],cell=document.createElement('span');cell.textContent=`${context==='personal'?'个人':'工作'}：${OPTIONS[difference.dimension][value.value]} · ${sceneOrigin[value.origin]}`;row.append(cell);}
  differences.append(row);
 }
 $('#crossSceneCompare').setAttribute('aria-expanded','true');sceneDialog.showModal();
};
$('#closeSceneComparison').onclick=()=>sceneDialog.close();
sceneDialog.addEventListener('close',()=>{
 $('#crossSceneCompare').setAttribute('aria-expanded','false');
 $('#sceneComparisonPosters').replaceChildren();$('#sceneComparisonDifferences').replaceChildren();
 $('#crossSceneCompare').focus({preventScroll:true});
});
function organize() {
  stop();
  comparison=null;comparisonSide=null;
  if (room.pending) return;
  room.base = { ...room.base };
  queue = room
    .effective()
    .filter((m) => room.canvas[m.dimension] !== m.preference);
  if (!queue.length) {
    speak("当前画布已经符合此场景的记忆。换一套内容，验证它是否还记得。");
    render();
    return;
  }
  running = true;
  const token = epoch;
  function next() {
    if (token !== epoch) return;
    const m = queue.shift();
    if (!m) {
      running = false;
      speak("整理完成。它猜得对吗？点一句反馈，教它区分审美和场景。");
      render();
      return;
    }
    room.update(m.dimension, m.preference, m.id);
    speak(
      `调整${names[m.dimension]}为「${OPTIONS[m.dimension][m.preference]}」，依据 ${m.id}。你可以撤回这一步。`,
    );
    render();
    timer = setTimeout(next, 650);
  }
  render();
  timer = setTimeout(next, 650);
}
function focusProof(){
  document.body.classList.remove('mobile-editing');
  $('#mobileEdit').setAttribute('aria-pressed','false');
  $('#mobileCanvas').setAttribute('aria-pressed','true');
  const stage=$('.print-desk');
  stage.tabIndex=-1;stage.focus({preventScroll:true});
  stage.scrollIntoView({block:'center',behavior:'instant'});
}
function renderFeedbackProofs(copy) {
  const list=$('#feedbackHintChoices');
  list.replaceChildren();
  if(!feedbackHints)return;
  const en=document.documentElement.lang==='en';
  $('#feedbackHintNote').textContent=en&&feedbackHints.en?feedbackHints.en:feedbackHints.note;
  list.classList.toggle('proofs',!!feedbackHints.proofs);
  feedbackHints.choices.forEach((choice,index)=>{
    const button=document.createElement('button');
    button.type='button';button.dataset.intentIndex=index;
    if(feedbackHints.proofs)button.innerHTML=posterSvg({...room,canvas:{...room.canvas,artDirection:choice.value}},copy);
    button.append(en&&choice.en?choice.en:choice.label);list.append(button);
  });
}
async function submitFeedback(text) {
  stop();
  comparison=null;comparisonSide=null;feedbackHints=null;lastFeedback=null;
  const requestEpoch = epoch;
  let parsed;
  let parserLabel = mode === "model" ? "模型解析" : "本地规则";
  try {
    // Real mode is available only on the optional same-origin Node server. Pages has no endpoint.
    if (mode === "model") {
      speak("正在通过服务端解析；超时将回到本地规则。");
      const resp = await fetch("./api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
        signal: AbortSignal.timeout(5500),
      });
      if (!resp.ok) throw Error("模型不可用");
      parsed = await resp.json();
      speak("真实模型已解析；由本地状态机校验和执行。");
    } else parsed = parseFeedback(text);
  } catch {
    parsed = parseFeedback(text);
    parserLabel = "模型失败，已降级本地规则";
  }
  if (requestEpoch !== epoch) return;
  const hasExclusion=/别|不要|不想|不喜欢|不像|避免|拒绝|\b(?:avoid|not|without)\b/i.test(text);
  const explicitInverse=/^(?:不要留白|不要装饰|(?:别|不要)(?:用|把字体改成)?衬线体?(?:，工作要利落)?)$/.test(text);
  if ((hasExclusion&&!explicitInverse) || !parsed || !validChoice(parsed.dimension, parsed.value)) {
    speak(
      "还没理解整句话。下面给出几个手动起点，选择只试用本张作品；不会取半句擅自写入记忆。",
    );
    feedbackHints=feedbackSuggestions(text);
    if(feedbackHints.proofs)speak(t('先看看两种可能，点选后只改这一张。','Try a proof. This affects one poster only.'));
    render();
    requestAnimationFrame(()=>{const hints=$('#feedbackHints');hints.focus({preventScroll:true});hints.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});});
    return;
  }
  if($('#input').value.trim()===text)$('#input').value='';
  trialParameter(room,parsed.dimension,parsed.value);lastFeedback={dimension:parsed.dimension,value:parsed.value};
  speak(parserLabel+'：只试用这项调整，没有新增长期偏好。满意后可明确选择记住的场景。');
  render();
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if(b.dataset.direction){previewDirection(b.dataset.direction);return;}
  if (b.dataset.choice && explorer) {
    explorer.choose(b.dataset.choice);
    if(explorer.round===2){const priorDirection=room.canvas.artDirection==='free'?'swiss':room.canvas.artDirection;explorer.reconcile();for(const [d,v] of Object.entries(explorer.canvas))if(d!=='artDirection')trialParameter(room,d,v);trialParameter(room,'artDirection',priorDirection);explorer=null;speak('两次选择只生成临时画布；没有新增规则。现在可以任意比较两种构图，再决定是否记住。');beginComparison('artDirection');return;}
    render();return;

  }
  if (b.dataset.feedback) submitFeedback(b.dataset.feedback);
  if (b.dataset.resolve) {
    stop();
    comparison=null;memoryUndo=null;
    room.resolve(b.dataset.resolve);
    speak(
      b.dataset.resolve === "once"
        ? "这次破例；换内容或切场景时恢复长期记忆。"
        : b.dataset.resolve === "branch"
          ? "工作规则单独记下了。切回日常审美，看看区别。"
          : "全局已更新为明确规则；旧猜测已被覆盖。",
    );
    render();
  }
  if (b.dataset.context) {
    stop();
    comparison=null;comparisonSide=null;
    room.switchContext(b.dataset.context);
    speak("已调用「" + ctx[room.context] + "」的有效记忆重新排版。");
    render();
  }
  if (b.dataset.rollback) {
    stop();
    room.rollback(b.dataset.rollback);
    speak("已撤回指定修改，其他维度保留。告诉它哪里不合适，再决定是否改记忆。");
    render();
    $("#input").focus();
  }
  for (const [key, action] of [
    ["lock", "lock"],
    ["delete", "delete"],
  ])
    if (b.dataset[key]) {
      stop();
      comparison=null;memoryUndo=JSON.stringify(room);
      room.manage(b.dataset[key], action);
      speak("记忆已更新，画布按剩余有效规则重新生成。");
      render();
    }
  if (b.dataset.evidence) {
    room.focus = b.dataset.evidence;
    render();
    speak("已高亮这一步引用的记忆。绿色条目说明了它为什么改。");
    if (innerWidth <= 650) showBrain(true);
  }
});
document.addEventListener("change", (e) => {
  const id = e.target.dataset.memoryContext;
  if (id) {
    stop();
    comparison=null;memoryUndo=JSON.stringify(room);
    room.manage(id, "context", e.target.value);
    speak("记忆已迁移，当前画布只使用此场景内有效规则。");
    render();
  }
});
$('#input').addEventListener('input',()=>{feedbackHints=null;$('#feedbackHints').hidden=true;});
$("#feedbackForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const t = $("#input").value.trim();
  if (t) {

    submitFeedback(t);
  }
});
$("#pause").onclick = () => {
  if (running) {
    stop();
    speak("已暂停，后续操作取消。你可以继续整理或直接纠偏。");
    render();
  } else organize();
};
$("#undo").onclick = () => {
  if(lensBackup&&!$('#restoreLens').hidden){$('#restoreLens').click();return;}
  stop();
  const s = [...room.history].reverse().find((s) => s.active);
  if (s) room.rollback(s.id);
  speak("已撤回上一步。重做只恢复画布，不改长期记忆。");
  render();
};
$("#redo").onclick = () => {
  stop();
  room.redo();
  render();
};
$("#newContent").onclick = () => {
  if(!confirmReplaceEditor(true))return;
  stop();
  comparison=null;comparisonSide=null;
  room.content++;appliedExamples=exampleIds(null,true);
  room.draftContent=null;room.artwork={...room.artwork,details:{...eventPresets[room.content%content.length]}};editorDetails=null;imageNotice='';
  room.reconcile();
  speak("换了新内容，已按当前场景记忆重新整理；尺寸、主图和字号设置保留，请检查本张效果。");
  render();
  syncContentEditor();
};
$("#cancelConflict").onclick = () => {
  room.pending = null;
  speak("已取消这次纠偏，保留原画布和记忆。");
  render();
  syncContentEditor();
};
$("#reset").onclick = () => {
  if(!window.confirm('清空当前作品草稿、候选和已保存偏好？这会删除本机数据，请先导出需要保留的作品和说明书。'))return;
  stop();
  comparison=null;comparisonSide=null;memoryUndo=null;
  originalPrint=null;room.reset();appliedExamples=exampleIds(null,true);editingExamples=null;room.artwork=artworkDefault();clearImages().catch(()=>{});editorDetails=null;imageNotice='';imageEpoch++;room.round=2;room.canvas.artDirection='swiss';room.base.artDirection='swiss';explorer=null;candidates=[];editorDraft=null;lastFeedback=null;feedbackHints=null;
  try {
    localStorage.removeItem(STORE);
  } catch {}
  showBrain(false);
  render();
  syncContentEditor();
};
function showBrain(on) {
  document.body.classList.toggle("brain-open", on);
  $("#showCanvas").setAttribute("aria-pressed", !on);
  $("#showBrain").setAttribute("aria-pressed", on);
  $("#showBrain").setAttribute("aria-expanded", String(on));
}
$("#showCanvas").onclick = () => showBrain(false);
$("#showBrain").onclick = () => showBrain(true);


$('#startIntuition').onclick=()=>{$('.studio-options').open=false;stop();comparison=null;comparisonSide=null;activePath='explore';explorer=new Room();render();$('#probe').scrollIntoView({block:'nearest'});};
$('#backToComparison').onclick=()=>{comparisonSide=null;render();frameStudy($('#comparisonPanel'));};
function beginComparison(dimension){
  if(!comparison)comparisonReturn={element:document.activeElement,scroll:scrollY};
  stop();explorer=null;comparisonSide=null;
  try{
    const pair=dimension==='artDirection'?[$('#compareA').value,$('#compareB').value]:null;
    comparison=createComparison(room,dimension,pair);
    const fields={typography:'typeface',layoutDensity:'spacing',colorMood:'colour',alignment:'alignment',decorElements:'decoration'};
    const notice=dimension==='artDirection'
      ? ['比较两种整体构图。此处无法把偏好归因到单一参数。','Comparing complete compositions. A choice cannot be attributed to a single parameter.']
      : [`只改变${names[dimension]}，其余画布设置锁定。选择方案可先试用，再决定是否授权。`,`Only ${fields[dimension]} changes. All other canvas settings are held constant. Try a variant before saving a rule.`];
    document.dispatchEvent(new CustomEvent('demo-insight',{detail:notice}));render();frameStudy($('#comparisonPanel'));speak(dimension==='artDirection'?'同一内容，两套整体构图；选择不推断其他参数。':'只比较这一项；选择不会立即写入记忆。');
  }catch(e){speak(e.message)}
}
function startFlexibleComparison(){const current=Object.hasOwn(DIRECTIONS,room.canvas.artDirection)?room.canvas.artDirection:'swiss';$('#compareA').value=current;$('#compareB').value=Object.keys(DIRECTIONS).find(d=>d!==current);syncPairOptions();beginComparison('artDirection');}
$('#startComparison').onclick=()=>beginComparison('typography');
$('#comparisonDimension').onchange=()=>beginComparison($('#comparisonDimension').value);
function syncPairOptions(){for(const [a,b] of [['compareA','compareB'],['compareB','compareA']])for(const option of $('#'+a).options)option.disabled=option.value===$('#'+b).value;}
for(const id of ['compareA','compareB']){$('#'+id).innerHTML=Object.entries(DIRECTIONS).map(([key,d])=>`<option value="${key}">${valueName(key,d.name)}</option>`).join('');$('#'+id).onchange=()=>{syncPairOptions();beginComparison('artDirection')};}
$('#compareA').value='swiss';$('#compareB').value='deconstructed';syncPairOptions();
$('#refreshComparison').onclick=()=>beginComparison('artDirection');
$('#closeComparison').onclick=()=>{comparison=null;comparisonSide=null;render();if(comparisonReturn){scrollTo({top:comparisonReturn.scroll,behavior:'instant'});comparisonReturn.element?.focus({preventScroll:true});}speak('已关闭对照；尚未确认的选择不会被记住。');};
$('#skipComparison').onclick=()=>{try{applyComparison(room,comparison,'skip');comparison=null;comparisonSide=null;render();frameStudy($('.print-desk'));speak('两张都不选，没有新增或修改任何偏好。');}catch(e){speak(e.message);}};
document.addEventListener('click',e=>{
  const side=e.target.closest('[data-comparison-side]');if(side&&proofCache.get(comparison)?.state==='different'){comparisonSide=side.dataset.comparisonSide;render();frameStudy($('.print-desk'));return;}
  const scope=e.target.closest('[data-comparison-scope]');if(scope&&proofCache.get(comparison)?.state==='different'){try{stop();if(scope.dataset.comparisonScope!=='once')memoryUndo=JSON.stringify(room);applyComparison(room,comparison,comparisonSide,scope.dataset.comparisonScope,room.draftContent||content[room.content%content.length]);comparison=null;comparisonSide=null;render();
    const message=scope.dataset.comparisonScope==='once'?t('已用在这张海报上，未保存到我的审美。','Used on this poster only. No preference saved.'):t('已按你的选择记住。可在「我的审美」里撤回。','Saved. Undo in My taste.');
    $('#appliedNote').textContent=message;$('#appliedNote').hidden=false;
    const next=document.createElement('button');
    next.type='button';next.id='trialNextBrief';
    next.textContent=t('在另一份作品上试试 →','Test on another brief →');
    next.onclick=()=>$('#secondPrint').click();
    $('#appliedNote').append(next);
    speak(message);frameStudy($('#appliedNote'));}catch(err){speak(err.message);}}
});
$('#directDimension').innerHTML=Object.entries(DIMENSIONS).map(([d,label])=>`<option value="${d}">${label}</option>`).join('');
function directValues(){const d=$('#directDimension').value;$('#directValue').innerHTML=Object.entries(OPTIONS[d]).map(([v,label])=>`<option value="${v}">${label}</option>`).join('');$('#directValue').value=room.canvas[d];}
$('#directDimension').onchange=directValues;directValues();
$('#applyDirect').onclick=()=>{stop();comparison=null;comparisonSide=null;trialParameter(room,$('#directDimension').value,$('#directValue').value);render();speak('只试用当前参数；导出使用当前画布，没有新增长期规则。');};
$('#saveDirect').onclick=()=>openRule($('#directDimension').value,$('#directValue').value);
$('#undoMemory').onclick=()=>{if(!memoryUndo)return;stop();const snapshot=memoryUndo;memoryUndo=null;restorePreferenceSnapshot(room,snapshot);comparison=null;comparisonSide=null;render();speak('上次记忆操作已撤回。当前作品、文案和临时参数保持，不会被授权撤销删除。');};
function showExportState(stamp){
  const en=document.documentElement.lang==='en';
  const file=exportedArt;
  const name=en?styleNames[file.direction]:(DIRECTIONS[file.direction]?.name||'自由参数');
  $('#exportStamp').textContent=(en?'Last export · ':'上次导出 · ')+name+' · '+file.size+
    (stamp===file.stamp?(en?' · matches canvas ':' · 与当前画布一致 '):(en?' · earlier canvas ':' · 画布已更改 '));
}
function download(name,type,text,art=null){
 exportedArt=art;
 if(art)showExportState(artworkFingerprint);else $('#exportStamp').textContent='';
 if(lastDownloadUrl)URL.revokeObjectURL(lastDownloadUrl);lastDownloadUrl=URL.createObjectURL(text instanceof Blob?text:new Blob([text],{type}));const link=$('#latestDownloadLink');link.href=lastDownloadUrl;link.download=name;link.textContent='重新保存 '+(name.endsWith('.png')?'PNG':name.endsWith('.svg')?'SVG':'文件');$('#latestExport').hidden=false;link.click();}
$('#exportBrief').onclick=()=>{if(room.pending||running)return;download('偏爱实验室-偏好说明书.md','text/markdown;charset=utf-8',briefMarkdown(room));speak('说明书已导出，线索和明确规则分开列出；其中可能包含你输入的反馈，请自行保管。');};
async function exportArtwork(format){if(room.pending||running||!layoutStatus(displayedRoom(),room.draftContent||content[room.content%content.length]).ok)return;const current=room.draftContent||content[room.content%content.length];const board=ARTBOARDS[room.artwork.format],art={stamp:artworkFingerprint,direction:displayedRoom().canvas.artDirection||'free',size:board.width+'×'+board.height};if(format==='svg'){download('偏爱实验室-风格海报.svg','image/svg+xml;charset=utf-8',posterSvg(displayedRoom(),current),art);speak('已生成当前画布的 SVG；保留可编辑文字，不含私人反馈或记忆。');return;}const button=$('#exportPng'),exportSize=ARTBOARDS[room.artwork.format];button.disabled=true;button.textContent='正在生成…';try{const blob=await posterPng(displayedRoom(),current);download('偏爱实验室-海报.png','image/png',blob,art);speak(`已生成 ${exportSize.width} × ${exportSize.height} PNG；图片不含私人反馈或记忆。`);}catch(e){speak(e.message);}finally{button.textContent='导出 PNG ↗';render();}}
function copyDirty(){return hasUnappliedCopy(room.draftContent||content[room.content%content.length],room.artwork.details,editorDraft,editorDetails);}
function syncEditStatus(){const dirty=copyDirty();$('.canvas-update-bar').classList.toggle('is-dirty',dirty);$('#mobileDirty').hidden=!dirty;$('#canvasEditStatus').textContent=dirty?'有未应用编辑':'当前画布';$('#canvasEditNote').textContent=dirty?'输入已留在本机；更新后才进入作品。':'文案已应用，可以导出。';}
function requestExport(format){if(copyDirty()){exportRequest=format;$('#unappliedExportError').textContent='';$('#unappliedExportDialog').showModal();}else exportArtwork(format);$('.format-menu').open=false;}
$('#exportPoster').onclick=()=>requestExport('svg');$('#exportPng').onclick=()=>requestExport('png');
$('#exportCurrentCanvas').onclick=()=>{const format=exportRequest;exportRequest=null;$('#unappliedExportDialog').close();if(format)exportArtwork(format);};
$('#applyThenExport').onclick=()=>{if(!applyContent()){ $('#unappliedExportError').textContent=$('#contentStatus').textContent;return;}const format=exportRequest;exportRequest=null;$('#unappliedExportDialog').close();if(format)exportArtwork(format);};
$('#cancelUnappliedExport').onclick=()=>{exportRequest=null;$('#unappliedExportDialog').close();};
$('#unappliedExportDialog').addEventListener('cancel',()=>{exportRequest=null;});
let ruleDraft=null;
function showRuleReplacement(){const scope=$('#saveRuleScope').value,rules=replacedRules(room,ruleDraft.dimension,scope);const previous=rules.map(m=>scopeName(m.context)+' · '+caption(m.dimension,m.preference)).join(' / ');
 $('#saveRuleReplaced').textContent=(scope==='global'?t('所有场景。','Every scene. '):t('仅用于','Only for ')+scopeName(room.context)+t('场景。','. '))+
  (previous?t('将替换 ','Replaces ')+previous+'。':t('无旧规则需要替换。','No existing rule to replace. '))+
  t('其余维度不变。可在「我的审美」撤回。','Other settings stay intact. Undo in My taste.');}
function openRule(dimension,value){stop();comparison=null;comparisonSide=null;ruleDraft={dimension,value};$('#saveRuleDescription').textContent=t('只保存'+names[dimension]+'「'+OPTIONS[dimension][value]+'」。当前场景为'+ctx[room.context]+'，无需保存即可导出。','Save only '+caption(dimension,value)+' for the selected scope. Current scene · '+scopeName(room.context)+'. Export works without saving.');$('#saveRuleScope [value="current"]').disabled=room.context==='global';$('#saveRuleScope').value=room.context==='global'?'global':'current';showRuleReplacement();$('#saveRuleDialog').showModal();}
$('#saveRuleScope').onchange=showRuleReplacement;
$('#confirmRule').onclick=()=>{if(!ruleDraft)return;memoryUndo=JSON.stringify(room);savePreference(room,ruleDraft.dimension,ruleDraft.value,$('#saveRuleScope').value);ruleDraft=null;render();speak('已按确认范围保存这一项规则，可以撤回上次记忆操作。');};
$('#rememberDirection').onclick=()=>openRule('artDirection',room.canvas.artDirection);
function confirmReplaceEditor(includeCurrent=false,kind='content'){
 if(!editorDraft&&!editorDetails&&!(includeCurrent&&(room.draftContent||room.artwork.image||detailKeys.some(k=>room.artwork.details[k]))))return true;
 const question={
   candidate:t('采用候选将替换当前文案、活动信息、尺寸、构图、参数与主图。候选和已授权偏好保留，是否继续？','Use the saved snapshot in place of your current work? Your snapshots and preferences will stay intact.'),
   content:t('替换当前文案及活动信息？未保存的编辑会被替换，主图、尺寸、候选与已授权偏好保留。','Replace copy, event details and unapplied edits? Your image, format, snapshots and preferences will stay intact.'),
   variation:t('将选中的排版、文案和活动信息放入画布？未应用的编辑会被替换，主图、尺寸和已授权偏好保留。','Use the selected style, copy and event details? This replaces unapplied edits. Your image, format and preferences stay intact.')
 };
 if(!window.confirm(question[kind]))return false;
 editorDraft=null;editorDetails=null;editingExamples=null;
 return true;
}
function syncContentEditor(){
 const c=editorDraft||room.draftContent||content[room.content%content.length];
 copyIds.forEach((id,i)=>$('#'+id).value=c[i].replace(/<br\s*\/?\s*>/gi,'\n'));
 detailIds.forEach((id,i)=>$('#'+id).value=(editorDetails||room.artwork.details)[detailKeys[i]]);
 updateSampleNote();
}
function updateSampleNote(){
 const remaining=(editingExamples??appliedExamples).filter(id=>$('#'+id).value.trim());
 $('#sampleNote').hidden=!remaining.length;
 $('#sampleHint').textContent=t('含 '+remaining.length+' 项示例信息','Sample fields: '+remaining.length);
 $('#clearExample').textContent=t('清除示例','Clear samples');
}
function recordEdit(id){
 editingExamples=(editingExamples??appliedExamples).filter(key=>key!==id);
 const replaceSample=id==='clearExample'||id==='editTitle'||id==='editSubtitle';
 const removed=replaceSample&&editingExamples.some(key=>$('#'+key).value);
 if(replaceSample){
   for(const key of editingExamples)$('#'+key).value='';
   editingExamples=[];
 }
 editorDetails=Object.fromEntries(detailIds.map((key,i)=>[detailKeys[i],$('#'+key).value]));
 editorDraft=copyIds.map(key=>$('#'+key).value);
 persist();syncEditStatus();updateSampleNote();
 $('#contentStatus').textContent=(removed?t('已清除未编辑的示例信息。','Unused sample details removed. '):'')+
     t('更新画布后，对照和导出将使用这份文案。','Update the canvas to compare or export your changes.');
}
$('#posterContentForm').addEventListener('input',e=>{
 if([...copyIds,...detailIds].includes(e.target.id))recordEdit(e.target.id);
});
$('#clearExample').onclick=()=>{recordEdit('clearExample');$('.event-details summary').focus({preventScroll:true});};
function applyContent(){
 if(room.pending||running)return false;
 const values=copyIds.map(id=>$('#'+id).value.trim());
 const error=validateCopy(values);
 if(error){$('#contentStatus').textContent=error;return false;}
 stop();comparison=null;comparisonSide=null;
 room.draftContent=values;
 room.artwork.details=Object.fromEntries(detailIds.map((id,i)=>[detailKeys[i],$('#'+id).value.trim()]));
 appliedExamples=editingExamples??appliedExamples;editingExamples=null;
 editorDraft=null;editorDetails=null;
 room.log('edit_poster_content',{fields:['category','title','subtitle','footer'],preference_inferred:false});
 render();syncContentEditor();$('#contentPreset').value='custom';
 $('#contentStatus').textContent=t('已更新画布。导出使用当前文案，偏好不变。','Canvas updated. Your preferences are unchanged.');
 return true;
}
$('#posterContentForm').onsubmit=e=>{e.preventDefault();if(applyContent())frameStudy($('.print-desk'));};
function setMobileMode(editing){document.body.classList.toggle('mobile-editing',editing);$('#mobileCanvas').setAttribute('aria-pressed',String(!editing));$('#mobileEdit').setAttribute('aria-pressed',String(editing));const target=editing?$('.poster-content-editor'):$('.print-desk');target.scrollIntoView({block:'start',behavior:'instant'});if(!editing)$('#mobileCanvas').focus({preventScroll:true});}
$('#mobileEdit').onclick=()=>setMobileMode(true);$('#mobileCanvas').onclick=()=>setMobileMode(false);$('#mobileBackCanvas').onclick=()=>setMobileMode(false);
function previewDirection(value){
  if(!validChoice('artDirection',value)||room.pending)return;
  stop();comparison=null;comparisonSide=null;room.round=2;explorer=null;
  trialParameter(room,'artDirection',value);room.log('preview_direction',{direction:value,persisted:false});
  publicStyles.add(value);
  $('#styleOffer').hidden=true;
  closeDirectionLibrary();
  render();syncContentEditor();frameStudy($('.print-desk'));speak('只切换本张构图；其他参数和长期记忆不变。可继续编辑、比较或导出。');
}
function renderDirections(c){
  if($('#directionGallery').hidden)return;
  const el=$('#intentFilter'),selected=el.value;
  el.innerHTML='<option value="">'+t('看全部 12 种','All 12 layouts')+'</option>'+intents.map(([zh,en],i)=>'<option value="'+i+'">'+t(zh,en)+'</option>').join('');
  el.value=selected;
  const ids=intents[selected]?.[2]||Object.keys(DIRECTIONS);
  const guided=!$('#moodPicker').hidden;
  $('#directionLibrary').classList.toggle('byMood',guided);
  if(guided){
    $$('#moodChoices button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.intent===selected)));
    $$('#moodPicker [data-intent-goal]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.intentGoal===selected)));
    $('#moodStory').textContent=moodGuide(selected);
  }
  const gallery=$('#directionGallery');
  gallery.innerHTML=ids.map(id=>[id,DIRECTIONS[id]]).map(([id,d])=>`<button type="button" class="direction-card" data-direction="${id}" aria-pressed="${displayedRoom().canvas.artDirection===id}"><span class="direction-thumbnail">${posterSvg({...room,canvas:{...room.canvas,artDirection:id}},c)}</span><strong>${valueName(id,d.name)}</strong><span>${mood(id)}</span><small>${t(d.use+" · "+d.capacity,d.hint||["2–3 lines · Talks","Short title · Music","2–4 lines · Reading","Short title · Workshops","2–3 lines · Slow walks","2–3 lines · Screenings"][Object.keys(DIRECTIONS).indexOf(id)])}</small></button>`).join('')+`<button type="button" class="free-direction" data-direction="free">高级：自由参数<span>使用下方参数调整，不作为一种艺术风格</span></button>`;
  if(guided)gallery.querySelector('.free-direction').remove();
}
$('#intentFilter').onchange=()=>renderDirections(currentCopy());
$('.reading-goal').onclick=e=>{
 const choice=e.target.closest('[data-intent-goal]');
 if(choice)$('#moodChoices [data-intent="'+choice.dataset.intentGoal+'"]').click();
};
$('#moodChoices').onclick=e=>{
 const b=e.target.closest('button[data-intent]');
 if(!b)return;
 $('#intentFilter').value=b.dataset.intent;
 renderDirections(currentCopy());
};
function closeDirectionLibrary(){
 $('#pickMood').setAttribute('aria-expanded','false');
 $('#intentFilter').value='';const dialog=$('#directionLibrary');$('#directionGallery').hidden=true;$('#openDirections').setAttribute('aria-expanded','false');$('#quickDirections').setAttribute('aria-expanded','false');if(dialog.open)dialog.close();galleryReturn?.focus({preventScroll:true});}
function showDirections(guided){
 const dialog=$('#directionLibrary');
 galleryReturn=guided?$('#pickMood'):$('#quickDirections');
 $('#moodPicker').hidden=!guided;
 dialog.querySelector('.chooser').hidden=guided;
 const heading=$('#directionLibraryTitle');
 heading.textContent=guided?t('想给人什么感觉？','How should it feel?'):t('同一份文案，十二种构图','One brief, twelve layouts');
 dialog.querySelector('.gallery-heading p:last-child').textContent=copyDirty()
   ?t('正在预览上一次更新的画布，未应用的编辑会保留。','Using the last applied canvas. Your draft is safe.')
   :t('点一张试用，原文和偏好不变。','Try a layout without changing your text or saved taste.');
 $('#moodChoices').innerHTML=intents.map(([zh,en],i)=>'<button type="button" data-intent="'+i+'">'+t(zh,en)+'</button>').join('');
 $('#directionGallery').hidden=false;
 $('#openDirections').setAttribute('aria-expanded','true');
 galleryReturn.setAttribute('aria-expanded','true');
 if(guided)$('#intentFilter').innerHTML='<option value="0"></option>';
 renderDirections(currentCopy());
 dialog.showModal();dialog.scrollTop=0;
 if(guided)$('#moodChoices button').focus({preventScroll:true});
}
$('#openDirections').onclick=()=>showDirections(false);
$('#pickMood').onclick=()=>showDirections(true);
$('#quickDirections').onclick=()=>$('#openDirections').click();$('#closeDirectionLibrary').onclick=closeDirectionLibrary;$('#directionLibrary').addEventListener('cancel',e=>{e.preventDefault();closeDirectionLibrary();});
function renderCandidates(){
  $('#candidateList').innerHTML=candidates.length?candidates.map((candidate,i)=>`<article><div class="candidate-image">${posterSvg({...room,canvas:candidate.canvas,posterSettings:candidate.posterSettings,artwork:normalizeArtwork(candidate.artwork),draftContent:null},candidate.content)}</div><div><strong>${esc(OPTIONS.artDirection[candidate.canvas.artDirection])}</strong><span>${esc(candidate.content[1].replace(/\n/g,' '))}</span><button type="button" data-candidate="${i}">用这个继续</button><button type="button" data-remove-candidate="${i}" aria-label="移除候选 ${i+1}">移除</button></div></article>`).join(''):'<p class="empty">还没有候选。换方向前先留一张，最多两张，可随时移除。</p>';
}
$('#pinCandidate').onclick=()=>{if(candidates.length>=2||room.pending)return;const shown=displayedRoom();candidates.push(JSON.parse(JSON.stringify({canvas:shown.canvas,content:room.draftContent||content[room.content%content.length],posterSettings:room.posterSettings,artwork:room.artwork,appliedExamples})));render();speak('已留下作品快照；没有保存审美规则。');};
document.addEventListener('click',e=>{
 const load=e.target.closest('[data-candidate]'),remove=e.target.closest('[data-remove-candidate]');
 if(load){if(room.pending||!confirmReplaceEditor(true,'candidate'))return;const candidate=candidates[Number(load.dataset.candidate)];if(!validCandidate(candidate))return;stop();comparison=null;comparisonSide=null;explorer=null;activePath='create';for(const [d,v] of Object.entries(candidate.canvas))trialParameter(room,d,v);appliedExamples=exampleIds(candidate.appliedExamples,false);room.draftContent=[...candidate.content];room.posterSettings={...candidate.posterSettings};room.artwork=normalizeArtwork(candidate.artwork);imageNotice='';render();syncContentEditor();speak('按候选继续编辑；原有偏好规则未改变。');}
 if(remove){candidates.splice(Number(remove.dataset.removeCandidate),1);render();}
});
$('#autoWrap').onclick=()=>{if(room.pending)return;const current=room.draftContent||content[room.content%content.length];stop();comparison=null;comparisonSide=null;room.draftContent=current.map((v,i)=>i===1||i===2?v.replace(/<br\s*\/?\s*>|\n/gi,''):v);room.posterSettings.lineBreaks='auto';render();syncContentEditor();speak('重新平衡了换行，文字全部保留；若仍过密，请减少文字或更换构图。');};
$('#reduceTitle').onclick=()=>{if(room.pending)return;stop();comparison=null;comparisonSide=null;room.posterSettings.titleScale=Math.max(.65,(room.posterSettings.titleScale||1)-.1);render();};
$('#titleScale').oninput=()=>{if(room.pending)return;stop();comparison=null;comparisonSide=null;room.posterSettings.titleScale=Number($('#titleScale').value)/100;render();};
$('#lineBreaks').onchange=()=>{if(room.pending)return;comparison=null;comparisonSide=null;room.posterSettings.lineBreaks=$('#lineBreaks').value;render();};
$('#densityControl').onchange=()=>{if(room.pending)return;comparison=null;comparisonSide=null;trialParameter(room,'layoutDensity',$('#densityControl').value);render();};
// Keep the prior document in memory only. Undoing a brief must not roll back
// the user's later rule grants, deletions, candidates or disclosure decisions.
const snapshotFields=['draftContent','content','artwork','canvas','posterSettings','context','focus','base','history'];
function captureDocument(){
 return structuredClone({
  document:Object.fromEntries(snapshotFields.map(key=>[key,room[key]])),
  appliedExamples,editingExamples,editorDetails,editorDraft
 });
}
$('#returnPrint').onclick=()=>{
 if(!originalPrint||room.pending||running||comparison)return;
 if(!window.confirm(t('换回上份作品和当时的编辑？将替换当前作品及未应用编辑，已授权规则和候选保留。','Restore the previous artwork and its draft? This replaces current edits. Saved preferences and snapshots stay intact.')))return;
 stop();imageEpoch++;
 Object.assign(room,originalPrint.document);
 ({appliedExamples,editingExamples,editorDetails,editorDraft}=originalPrint);
 originalPrint=null;imageNotice='';lastFeedback=null;feedbackHints=null;lensBackup=null;
 render();syncContentEditor();frameStudy($('.print-desk'));
 speak(t('上份作品已恢复，偏好未变。','Original restored. Preferences unchanged.'));
};
$('#cleanPrint').onclick=()=>{
 if(comparison||room.pending||running)return;
 if(room.artwork.clean===true)delete room.artwork.clean;
 else room.artwork.clean=true;
 render();
 speak(room.artwork.clean?t('装饰字和编号已隐藏。预览、PNG 和 SVG 同步更新。','Edition marks hidden in the preview, PNG and SVG.'):t('已恢复装饰字与编号。','Edition marks restored.'));
};
function adoptBrief(starter,axis,value,proof){
 const before=proof?captureDocument():null;
 if(room.pending||!confirmReplaceEditor(true,axis&&room.canvas[axis]!==value?'variation':'content'))return false;
 stop();comparison=null;comparisonSide=null;
 if(proof){
   originalPrint=before;
   imageEpoch++;
   const {canvas,context,posterSettings}=proof.view;
   room.context=context;
   room.canvas={...canvas};
   room.base={...canvas};
   room.history=[];room.focus=null;
   room.posterSettings={...posterSettings};
   lastFeedback=null;feedbackHints=null;lensBackup=null;
 }
 if(axis&&room.canvas[axis]!==value)trialParameter(room,axis,value);
 const next=withBrief(room,starter);
 room.draftContent=next.draftContent;room.artwork=next.artwork;appliedExamples=exampleIds(null,true);
 render();syncContentEditor();$('#contentPreset').value='custom';
 const note=$('#appliedNote');
 note.hidden=false;
 note.textContent=t('新稿已放入画布，偏好未变。','New copy applied. Preferences unchanged.');
 if(proof){
   note.textContent=scopeName(room.context)+t('稿已采用，未改动授权。',' version applied. Saved preferences unchanged.');
   document.body.classList.remove('mobile-editing');
   $('#mobileEdit').setAttribute('aria-pressed','false');
   $('#mobileCanvas').setAttribute('aria-pressed','true');
 }
 if(axis){
   const remember=document.createElement('button');
   remember.type='button';remember.id='rememberBrief';
   remember.textContent=t('另存'+DIMENSIONS[axis]+'偏好…','Save this '+({typography:'typeface',colorMood:'palette',layoutDensity:'spacing'}[axis])+'…');
   remember.onclick=()=>openRule(axis,value);
   note.append(remember);
 }
 speak(note.textContent);
 return true;
}
$('#contentPreset').onchange=e=>{
 if(e.target.value!=='custom')adoptBrief(contentStarters[Number(e.target.value)]);
 e.target.value='custom';
};
$('#pickTheme').onclick=()=>pickTheme(room,adoptBrief);
const currentCopy=()=>room.draftContent||content[room.content%content.length];
$('#secondPrint').onclick=()=>secondBrief(room,currentCopy(),adoptBrief,copyDirty());
$('#makeSet').onclick=()=>showSet(room,currentCopy(),copyDirty());
$('#checkLayout').onclick=()=>{
 const stamp=artworkFingerprint;
 checkLayout(room,currentCopy(),next=>{
  if(stamp!==artworkFingerprint||room.pending)return;
  const previous=room.posterSettings,fit=room.artwork.imageFit;
  room.posterSettings=next.posterSettings;room.artwork.imageFit=next.artwork.imageFit;
  render();lensBackup={previous,fit,origin:"#checkLayout",stamp:artworkFingerprint};render();
  $('#appliedNote').hidden=false;
  $('#appliedNote').textContent=t('试排已用于当前画布，偏好未改变。','Layout applied to this canvas only. Preferences unchanged.');
 },copyDirty());
};
$('#exportBriefJson').onclick=()=>{if(room.pending||running)return;download('偏爱实验室-偏好说明书.json','application/json;charset=utf-8',JSON.stringify(styleBrief(room),null,2));speak('已导出可重新导入的说明书；其中包含私人反馈依据，请自行保管。');};
$('#importBrief').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;try{if(file.size>262144)throw Error('说明书最大 256 KB。');importDraft=parseBrief(await file.text());const preview=importPreview(room,importDraft);$('#importSummary').innerHTML=preview.map(rule=>`<p><strong>${esc(names[rule.dimension])}：${esc(OPTIONS[rule.dimension][rule.value])}</strong><span>${esc(ctx[rule.scope])} · ${esc(rule.status)}</span><small>替换：${rule.replaces.length?rule.replaces.map(old=>esc(OPTIONS[old.dimension][old.value])).join('、'):'无同场景旧规则'}</small></p>`).join('');$('#importDialog').showModal();}catch(error){importDraft=null;speak(error.message)}finally{e.target.value='';}};
$('#cancelImport').onclick=()=>{importDraft=null;$('#importDialog').close();};
$('#confirmImport').onclick=()=>{if(!importDraft)return;try{stop();memoryUndo=JSON.stringify(room);const count=applyBrief(room,importDraft);comparison=null;comparisonSide=null;importDraft=null;$('#importDialog').close();render();speak(`已导入 ${count} 条规则，按当前场景应用；文案没有变化，可撤回本次导入。`);}catch(error){speak(error.message);$('#importDialog').close();}};
// Opening a public link must never replace a saved artwork.
if(!badStyle && linkedDirection && (!restoredCanvas||room.canvas.artDirection===linkedDirection))publicStyles.add(linkedDirection);
if(!restoredCanvas&&!badStyle&&linkedDirection&&room.canvas.artDirection!==linkedDirection){
  trialParameter(room,'artDirection',linkedDirection);
}
const offer=$('#styleOffer');
if(badStyle||(restoredCanvas&&linkedDirection&&linkedDirection!==room.canvas.artDirection)){
  offer.hidden=false;
  const updateOffer=()=>{
    const en=document.documentElement.lang==='en';
    offer.querySelector('span').textContent=badStyle
      ?(en?'Invalid layout link. Your canvas is unchanged.':'构图链接无效，已保留当前画布。')
      :(en?'Restored the local canvas. Try '+styleNames[linkedDirection]+'?':'已恢复本机画布。试用链接中的「'+DIRECTIONS[linkedDirection].name+'」？');
    $('#applyLink').hidden=badStyle;
    $('#applyLink').textContent=en?'Try layout':'试用构图';
    $('#keepCanvas').textContent=en?'Keep canvas':'保留当前';
  };
  document.addEventListener('demo-language',updateOffer);
  updateOffer();
  $('#applyLink').onclick=()=>previewDirection(linkedDirection);
  $('#keepCanvas').onclick=()=>{offer.hidden=true;$('#quickDirections').focus({preventScroll:true});};
}
function editRules(change){
  stop();
  memoryUndo=JSON.stringify({memories:room.memories,seq:room.seq});
  change();
  comparison=null;comparisonSide=null;
  render();
}
$('#tryContexts').onclick=()=>{
  if(!comparisonSide||room.pending||proofCache.get(comparison)?.state!=='different')return;
  openTransfer(room,comparison,comparisonSide,change=>{
    editRules(change);
    $('#appliedNote').hidden=false;
    $('#appliedNote').textContent=t('已保存场景规则，原海报保持不变。可在「我的审美」中撤回。','Scene rules saved. Poster unchanged. Undo in My taste.');
  });
};
$('#openArchive').onclick=()=>openArchive(room,
  id=>editRules(()=>revokePreference(room,id)),
  ()=>$('#undoMemory').click(),()=>!!memoryUndo);
$('#openLens').onclick=()=>{
  if(comparison||room.pending||running)return;
  const stamp=artworkFingerprint;
  openLens(room,room.draftContent||content[room.content%content.length],settings=>{
    if(stamp!==artworkFingerprint||room.pending)return;
    const previous=room.posterSettings;
    room.posterSettings=settings;
    render();
    lensBackup={previous,stamp:artworkFingerprint};render();
    $('#appliedNote').hidden=false;
    $('#appliedNote').textContent=t('已调整这张作品，没有改动你的偏好。','Poster adjusted. Your saved taste is unchanged.');
  });
};
$('#restoreLens').onclick=()=>{
  if(!lensBackup||lensBackup.stamp!==artworkFingerprint)return;
  const trigger=lensBackup.origin||'#openLens';
  room.posterSettings=lensBackup.previous;if(lensBackup.fit)room.artwork.imageFit=lensBackup.fit;lensBackup=null;render();$(trigger).focus();
};
setupPractice();
setupInk();
translateStudy();
document.addEventListener('demo-language',()=>{translateStudy();updateSampleNote();render();});
render();
syncContentEditor();

$('#rememberFeedback').onclick=()=>{if(lastFeedback)openRule(lastFeedback.dimension,lastFeedback.value);};
document.addEventListener('click',e=>{
 const intent=e.target.closest('[data-intent-index]');
 if(intent&&feedbackHints){const choice=feedbackHints.choices[Number(intent.dataset.intentIndex)];if(!choice)return;stop();comparison=null;comparisonSide=null;
  if(choice.compare){feedbackHints=null;beginComparison(choice.compare);return;}
  if(choice.setting==='titleScale'){room.posterSettings={...room.posterSettings,titleScale:Math.min(1.3,Math.max(.65,(room.posterSettings?.titleScale||1)+choice.delta))};lastFeedback=null;}
  else{trialParameter(room,choice.dimension,choice.value);lastFeedback={dimension:choice.dimension,value:choice.value};}
  feedbackHints=null;render();focusProof();speak('按你点击的选项临时试用；未理解或执行整句要求，也未保存偏好。可检查画布后再决定。');
 }
 const revoke=e.target.closest('[data-revoke]');if(revoke){stop();memoryUndo=JSON.stringify(room);if(revokePreference(room,revoke.dataset.revoke)){comparison=null;comparisonSide=null;render();speak('已撤销这条场景规则。当前作品保留，今后不再按它整理；也可撤回上次记忆操作。');}}
});

$('#restoreSceneDirection').onclick=()=>{if(room.pending||running)return;stop();comparison=null;comparisonSide=null;if(restoreSceneDirection(room)){render();speak('已恢复本场景授权方向；其他临时参数、文案和记忆库保持。');}};
$('#artboardFormat').onchange=()=>{if(room.pending)return;stop();comparison=null;comparisonSide=null;room.artwork.format=$('#artboardFormat').value;render();speak('尺寸已切换并重新排版；不是拉伸原图。请检查文字与裁切后导出。');};
$('#posterImage').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;const token=++imageEpoch;try{const image=await imageFromFile(file);if(token!==imageEpoch)return;try{await storeImage(image);imageNotice='主图已保存在本机；不会上传，也不写入偏好。';}catch(err){imageNotice=err.message;}if(token!==imageEpoch)return;stop();comparison=null;comparisonSide=null;room.artwork.image=image;room.artwork.imageX=50;room.artwork.imageY=50;render();}catch(err){imageNotice=err.message;render();}finally{e.target.value='';}};
for(const id of ['imageFit','imageX','imageY'])$('#'+id).oninput=()=>{if(room.pending)return;comparison=null;comparisonSide=null;room.artwork[id]=id==='imageFit'?$('#'+id).value:Number($('#'+id).value);render();};
$('#removeImage').onclick=()=>{if(room.pending)return;imageEpoch++;comparison=null;comparisonSide=null;room.artwork.image=null;imageNotice='已移除本张主图；候选中的图片保留。';render();};
async function restoreArtworkImages(){for(const a of [room.artwork,...candidates.map(c=>c.artwork)].filter(Boolean)){if(a.image&&!a.image.dataUrl){try{const saved=await readImage(a.image.id);if(saved?.id===a.image.id)a.image=saved;}catch(err){imageNotice=err.message;}}}artworkFingerprint='';render();}
restoreArtworkImages();

$('#closeMemory').onclick=()=>{showBrain(false);$('#showBrain').focus({preventScroll:true});};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('brain-open')&&!document.querySelector('dialog[open]')){$('#closeMemory').click();}});
