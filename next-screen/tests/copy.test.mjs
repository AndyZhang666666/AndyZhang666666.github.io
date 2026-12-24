import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sample } from '../scenes.mjs';
import { rank } from '../rank.mjs';
import { describe } from '../copy.mjs';

const feed = (choice, day = 'today', scenario = 'weekend') =>
  rank(sample.items, sample.event, { scenario, choice, day });

test('the watch, prior interest and eligibility have distinct explanations', () => {
  const result = feed('excludeWatch');
  const zh = describe(result);
  assert.match(zh.headline, /忽略这次完播.*1 条露营/);
  assert.match(zh.explain(1), /以往兴趣.*第 3/);
  assert.match(zh.explain(2), /第 8.*仍在候选/);
  assert.match(zh.explain(7), /02.*05.*腾出.*第 7.*第 5/);
  assert.match(zh.receipt(), /露营 3 → 1 · 作者 5 → 6/);
  assert.match(zh.receipt(), /原屏 · 01 02 03 04 05 06/);
  assert.match(zh.receipt(), /当前 · 03 04 01 06 07 08/);
  const en = describe(result, 'en');
  assert.match(en.explain(1), /past interest.*#3/);
  assert.match(en.explain(2), /#8.*eligible/);
  assert.match(en.explain(7), /02 and 05.*#7 to #5/);
  assert.match(en.receipt(), /I looked this up for a friend/);
  assert.match(en.receipt(), /Before · 01 02 03 04 05 06/);
  assert.match(en.receipt(), /After · 03 04 01 06 07 08/);
});

test('the prior history changes both the headline and the receipt baseline', () => {
  const result = feed('excludeWatch', 'tomorrow', 'regular');
  const zh = describe(result);
  assert.match(zh.headline, /明天仍忽略.*3 条露营/);
  assert.match(zh.receipt(), /平时就常看露营 · 明天 · 替朋友查的/);
  assert.match(zh.receipt(), /原屏 · 01 02 05 03 04 06/);
  assert.match(zh.receipt(), /当前 · 01 02 03 05 04 06/);
  assert.match(zh.receipt(), /换位 · 03 05/);
  assert.match(zh.receipt(), /移出 · 无/);
  assert.match(zh.receipt(), /补入 · 无/);
  assert.match(describe(result, 'en').headline, /Tomorrow.*3 camping posts/);
});

test('only a pause expires, and the creator rule extends to photography', () => {
  const paused = describe(feed('pauseTopic'));
  assert.match(paused.explain(2), /今天暂停.*明天恢复/);
  assert.match(paused.receipt(), /露营 3 → 0/);
  const back = describe(feed('pauseTopic', 'tomorrow'));
  assert.match(back.headline, /到期.*3 条露营/);
  assert.match(back.explain(2), /暂停已到期/);
  assert.match(back.receipt(), /露营 3 → 3/);
  const muted = describe(feed('muteAuthor', 'tomorrow'));
  assert.match(muted.headline, /明天仍隐藏.*林间三点.*2 条.*1 条摄影/);
  assert.match(muted.explain(4), /隐藏.*摄影.*观看记录仍保留/);
  assert.match(muted.explain(1), /另一位作者.*完播/);
  assert.match(muted.receipt(), /移出 · 02 04/);
});

test('changed or empty pools do not leave stale counts or made-up examples', () => {
  const shorter = sample.items.filter(item => item.id !== 4);
  const muted = describe(rank(shorter, sample.event, { choice: 'muteAuthor' }));
  assert.match(muted.headline, /1 条/);
  assert.doesNotMatch(muted.headline, /摄影/);
  const empty = describe(rank([], sample.event, { choice: 'excludeWatch' }));
  assert.match(empty.receipt(), /露营 0 → 0/);
  assert.doesNotMatch(empty.receipt(), /01|undefined/);
  assert.match(describe(rank()).receipt(), /未选择反馈/);
});

test('every scenario, reason and date has a complete bilingual receipt and card copy', () => {
  for (const scenario of ['weekend', 'regular']) {
    for (const choice of ['original', 'pauseTopic', 'excludeWatch', 'muteAuthor']) {
      for (const day of ['today', 'tomorrow']) {
        const result = feed(choice, day, scenario);
        for (const lang of ['zh', 'en']) {
          const { receipt, headline, term, tradeoff, explain } = describe(result, lang);
          const text = receipt();
          assert.match(text, lang === 'zh' ? /模拟示例/ : /Simulation/);
          for (const fragment of [headline, term, tradeoff]) assert.ok(fragment && text.includes(fragment));
          for (const fragment of [text, ...sample.items.map(item => explain(item.id))]) {
            assert.ok(fragment);
            assert.doesNotMatch(fragment, /undefined|null|NaN/);
            if (lang === 'en') assert.doesNotMatch(fragment, /\p{Script=Han}/u);
          }
        }
      }
    }
  }
});
