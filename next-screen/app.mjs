import { rank, readEntry, createSession } from './rank.mjs';
import { sample } from './scenes.mjs';
import { describe } from './copy.mjs';
import { labels } from './labels.mjs';

const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const root = document.documentElement;
const entry = readEntry(location.search);
const session = createSession(entry.state);
const media = matchMedia('(prefers-reduced-motion: reduce)');
const stored = key => { try { return localStorage.getItem(key); } catch { return null; } };
function save(key, value) { try { localStorage.setItem(key, value); } catch { /* Session only. */ } }
const palettes = ['frost','copper','mist','indigo'];
const savedPalette = stored('palette');
root.dataset.palette = entry.palette || (palettes.includes(savedPalette) ? savedPalette : 'frost');
let reduce = stored('portfolio-motion-preference') === 'reduce';
let lang = entry.lang || (stored('portfolio-language') === 'en' ? 'en' : 'zh');
let result, copy, before = false, opener;
const label = pair => pair[lang === 'en' ? 1 : 0];
const t = (zh, en) => label([zh, en]);
const ui = key => label(labels[key]);
const num = id => String(id).padStart(2, '0');
const art = id => 'art/' + num(id) + '.webp';
const drawer = $('#drawer');
const cards = new Map();

function preferences() {
  root.lang = t('zh-CN','en');
  root.dataset.motion = reduce || media.matches ? 'reduce' : 'full';
  $('.back').href = '/works/?lang=' + lang + '&palette=' + root.dataset.palette + '#project-next-screen';
  $('#settings').setAttribute('aria-label', ui('settings'));
  $('#language').textContent = t('EN','中文');
  $('#language').setAttribute('aria-label', t('English','中文'));
  $('#choices').setAttribute('aria-label',t('这次观看的反馈','Feedback on this watch'));
  $('.days').setAttribute('aria-label',t('模拟日期','Simulated day'));
  $('.history-options').setAttribute('aria-label',ui('history'));
  all('[data-text]').forEach(el => el.textContent = ui(el.dataset.text));
  $('#watchedBy').textContent = t('刚刚看完','Just watched') + ' · ' + label(sample.authors[sample.event.author]);
  $('#watchedTitle').textContent = label(sample.event.title);
  $('#notice').hidden = !entry.invalid && !entry.imported;
  $('#notice').textContent = entry.invalid
    ? t('链接中有无效选项，已采用默认值。','Invalid link options were reset to defaults.')
    : t('已载入官网带来的示例。','Opened an example from the portfolio.');
}

function renderCards(ids, animate) {
  const feed = $('.feed');
  const positions = new Map();
  for (const card of feed.children) {
    if (animate) positions.set(card, card.getBoundingClientRect());
    card.getAnimations().forEach(a => a.cancel());
  }
  const survivor = !before && result.state.choice === 'excludeWatch'
    ? result.diff.retained.find(id => result.byId[id].topic === result.topic)
    : null;
  const slots = ids.map(id => {
    const item = result.byId[id];
    if (!cards.has(id)) {
      const card = document.createElement('button');
      card.className = 'frame';
      card.dataset.id = id;
      card.innerHTML = '<span class="photo"><img alt=""><b></b><em></em><span class="clue"></span></span>' +
        '<span class="caption"><strong></strong><span class="meta"><span></span><i></i></span></span>';
      card.querySelector('img').src = art(id);
      card.querySelector('b').textContent = num(id);
      card.onclick = () => openCard(id,card);
      cards.set(id,card);
    }
    const card = cards.get(id);
    const inserted = !before && result.diff.inserted.includes(id);
    card.querySelector('em').hidden = !inserted;
    card.querySelector('em').textContent = t('补入','New');
    const clue = card.querySelector('.clue');
    clue.hidden = survivor !== id;
    clue.textContent = t('为什么还在？','Why is it here?');
    card.querySelector('strong').textContent = label(item.title);
    card.querySelector('.meta span').textContent = label(sample.authors[item.author]);
    card.querySelector('i').textContent = label(sample.topics[item.topic]);
    card.dataset.topic = item.topic;
    card.setAttribute('aria-haspopup','dialog');
    return card;
  });
  while (slots.length < sample.topK) {
    const empty = document.createElement('p');
    empty.className = 'vacant';
    empty.textContent = t('符合条件的内容不足，此位留空。','No eligible post for this slot.');
    slots.push(empty);
  }
  feed.replaceChildren(...slots);
  if (!animate) return;
  for (const card of slots) {
    const from = positions.get(card);
    const to = card.getBoundingClientRect();
    const frames = from ? [
      { transform:'translate(' + (from.left - to.left) + 'px,' + (from.top - to.top) + 'px)' },
      { transform:'translate(0,0)' }
    ] : [{opacity:0},{opacity:1}];
    card.animate(frames,{duration:from ? 240 : 180,easing:'cubic-bezier(.22,.7,.3,1)'});
  }
}

function renderChanges() {
  const { diff, original, state, before: baseline } = result;
  const comparison = state.choice !== 'original';
  const n = original.topicCount;
  $('#context').textContent = t(
    '你刚看完林间三点的露营短片。下一屏，' + baseline.length + ' 条里有 ' + n + ' 条露营。',
    'You finished a camping clip by Three in the Woods. Now ' + n + ' of the next ' + baseline.length + ' posts are about camping.'
  );
  $('#choices').classList.toggle('untried', !comparison);
  $('#prompt').textContent = comparison
    ? t('换个理由，从同一屏重新比较。','Each reason starts from the same feed.')
    : t('选一个理由，看看下一屏怎么变。','Pick a reason to change the next six.');
  $('#boardTitle').textContent = before ? t('原来的推荐','Original feed') : comparison ? t('同屏对比','Same feed') : t('接下来','Up next');
  $('#compare').hidden = !comparison;
  $('#compare').textContent = before ? t('看结果','After') : t('看原来','Before');
  $('#compare').setAttribute('aria-pressed', String(before));
  $('#undo').hidden = !session.canUndo;
  $('#reset').hidden = !comparison && state.day === 'today';
  $('#change').textContent = t('露营 ','Camping ') + n + (comparison ? ' → ' + diff.topicCount : ' / ' + baseline.length) +
    t('　·　作者 ','  ·  Creators ') + original.authorCount + (comparison ? ' → ' + diff.authorCount : '');
  $('#message').textContent = before ? t('正在看原屏，选择已保留。','Viewing the original. Your choice is still active.')
    : comparison ? copy.headline : t('点任意一张图，看看它为什么排在这里。','Open any picture to see why it ranks here.');
  const removed = $('#removed');
  removed.replaceChildren();
  if (comparison && !before && diff.removed.length) {
    removed.append(t('移出','Out'));
    for (const id of diff.removed) {
      const button = document.createElement('button');
      const item = result.byId[id];
      button.dataset.id = id;
      button.setAttribute('aria-label',t('为什么移出 ','Why was this removed? ') + num(id) + ' ' + label(item.title));
      if (item.filter !== 'muteAuthor') {
        const img = document.createElement('img');
        img.src = art(id);
        img.alt = '';
        button.append(img);
      }
      button.append(num(id));
      button.onclick = () => openCard(id,button);
      removed.append(button);
    }
  }
  $('#start').hidden = comparison;
  $('#export').hidden = !comparison;
  $('#summary').textContent = comparison ? copy.receipt() : '';
  $('#copyStatus').textContent = '';
}

function render(animate = false) {
  const focus = document.activeElement;
  result = rank(sample.items,sample.event,session.state);
  copy = describe(result,lang);
  for (const [key,value] of Object.entries(session.state)) {
    const attr = key === 'scenario' ? 'scene' : key;
    for (const el of all('[data-' + attr + ']')) el.setAttribute('aria-pressed',String(el.dataset[attr] === value));
  }
  renderChanges();
  renderCards(before ? result.before : result.top, animate && root.dataset.motion !== 'reduce');
  if (focus !== document.body && !focus.getClientRects().length) {
    $('[data-day="' + session.state.day + '"]').focus({preventScroll:true});
  }
}

function change(action) {
  if (!action() && !before) return;
  before = false;
  render(true);
}
for (const b of all('[data-choice]')) b.onclick = () => change(() => session.applyChoice(b.dataset.choice));
for (const b of all('[data-day]')) b.onclick = () => change(() => session.update({day:b.dataset.day}));
for (const b of all('[data-scene]')) b.onclick = () => change(() => session.update({scenario:b.dataset.scene}));
$('#undo').onclick = () => change(session.undo);
$('#reset').onclick = () => change(session.reset);
$('#compare').onclick = () => { before = !before; render(true); };
$('#language').onclick = () => {
  lang = t('en','zh');
  save('portfolio-language',lang);
  preferences();
  render();
};
document.querySelectorAll('img').forEach(img => { if (img.complete && !img.naturalWidth) img.hidden = true; });
document.addEventListener('error', ev => {
  if (ev.target instanceof HTMLImageElement) ev.target.hidden = true;
}, true);
media.addEventListener('change', preferences);

function show(title, trigger) {
  opener = trigger;
  $('#dialogTitle').textContent = title;
  $('#close').setAttribute('aria-label',t('关闭','Close'));
  drawer.showModal();
  drawer.scrollTop = 0;
}
$('#close').onclick = () => drawer.close();
drawer.onclose = () => {
  $('#pane').replaceChildren();
  opener?.focus({preventScroll:true});
};
drawer.onclick = event => {
  if (event.target === drawer) {
  const rect = drawer.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) drawer.close();
  }
};

const formula = () => t(
  '示例历史分加上同题材完播加分（+' + sample.eventBonus + '）。先排除不符合条件的内容，再按总分从高到低取前 ' + sample.topK + ' 条，同分按编号从小到大。',
  'A matching watch adds ' + sample.eventBonus + ' to the sample history score. Filter first, then take the top ' + sample.topK + ' scores. Lower IDs win ties.'
);

function openCard(id, trigger) {
  const row = result.byId[id];
  const { rank, originalRank, filter, base, originalBonus, bonus, score, originalScore } = row;
  const pane = $('#pane');
  pane.innerHTML = '<img class="detailArt" alt=""><p class="credit"></p><strong class="position"></strong><p class="why"></p>' +
    '<details><summary></summary><pre></pre><p></p></details>';
  if (!before && filter === 'muteAuthor') pane.querySelector('img').remove();
  else pane.querySelector('img').src = art(id);
  pane.querySelector('.credit').textContent = label(sample.authors[row.author]) + ' · ' + label(sample.topics[row.topic]);
  const filtered = t('规则排除','Filtered out');
  pane.querySelector('.position').textContent = t('位次 ','Rank ') + originalRank +
    (result.state.choice === 'original' ? '' : ' → ' + (rank || filtered));
  pane.querySelector('.why').textContent = copy.explain(id);
  pane.querySelector('summary').textContent = t('查看排序依据','View ranking details');
  pane.querySelector('pre').textContent = t('历史分 + 完播加分','History + watch bonus') +
    '\n' + t('原屏  ','Before  ') + base + ' + ' + originalBonus + ' = ' + originalScore +
    '\n' + t('当前  ','After   ') + (filter ? filtered : base + ' + ' + bonus + ' = ' + score);
  pane.querySelector('details p').textContent = formula();
  show(num(id) + '　' + label(row.title), trigger);
}

$('#help').onclick = event => {
  for (const text of [ui('how'),ui('play'),formula(),ui('limit')]) {
    const p = document.createElement('p');
    p.textContent = text;
    $('#pane').append(p);
  }
  show(ui('help'), event.currentTarget);
};
$('#settings').onclick = event => {
  const pane = $('#pane');
  for (const name of palettes) {
    const button = document.createElement('button');
    button.textContent = ui(name);
    button.className = 'swatch';
    button.dataset.palette = name;
    button.setAttribute('aria-pressed',String(root.dataset.palette === name));
    button.onclick = () => {
      root.dataset.palette = name;
      save('palette',name);
      preferences();
      for (const b of all('.swatch')) b.setAttribute('aria-pressed',String(b === button));
    };
    pane.append(button);
  }
  const toggle = document.createElement('label');
  toggle.innerHTML = '<input type="checkbox">';
  toggle.append(ui('motion'));
  const check = toggle.querySelector('input');
  check.checked = reduce || media.matches;
  check.disabled = media.matches;
  check.onchange = () => {
    reduce = check.checked;
    save('portfolio-motion-preference',reduce ? 'reduce' : 'system');
    preferences();
  };
  pane.append(toggle);
  show(ui('settings'), event.currentTarget);
};

$('#start').onclick = () => $('[data-choice]').focus();
$('#copy').onclick = async () => {
  const text = copy.receipt();
  try {
    await navigator.clipboard.writeText(text);
    if ($('#summary').textContent === text) $('#copyStatus').textContent = t('已复制。','Copied.');
  } catch {
    if ($('#summary').textContent !== text) return;
    const range = document.createRange();
    range.selectNodeContents($('#summary'));
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    $('#copyStatus').textContent = t('已选中说明，请手动复制。','Text selected. Copy it manually.');
  }
};
$('#save').onclick = () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([copy.receipt()],{type:'text/markdown;charset=utf-8'}));
  link.download = 'next-six-' + lang + '.md';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
function visitMethod() {
  if (location.hash !== '#method') return;
  $('#method').open = true;
  $('#method').scrollIntoView();
}
window.addEventListener('hashchange',visitMethod);
preferences();
render();
$('main').hidden = false;
visitMethod();
