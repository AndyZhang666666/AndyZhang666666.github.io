import {compareHistories} from './rank.mjs?v=2';
import { sample } from './scenes.mjs';

const number = id => String(id).padStart(2, '0');
const ids = list => list.map(number).join(' ');
const posts = n => n === 1 ? 'post' : 'posts';

export function describe(result, lang = 'zh') {
  const { state, topic, top, before, byId, diff, original } = result;
  const { choice, day, scenario } = state;
  const tomorrow = day === 'tomorrow';
  const en = lang === 'en';
  const say = (zh, english) => en ? english : zh;
  const label = pair => pair[en ? 1 : 0];
  const history = label(sample.scenarios.find(scene => scene.key === scenario).name);
  const subject = label(sample.topics[topic]);
  const creator = label(sample.authors[sample.event.author]);
  const n = diff.topicCount;
  const hidden = diff.removed.filter(id => byId[id].filter === 'muteAuthor').length;
  const photos = diff.removed.filter(id => byId[id].topic === 'photo').length;
  const ignored = tomorrow
    ? say('明天仍忽略这次完播。', 'Tomorrow, this watch still won’t count.')
    : say('已忽略这次完播。', 'This watch no longer counts.');

  const rules = {
    original: {
      name: say('未选择反馈', 'No feedback selected'),
      headline: say('选一个理由，看同一屏怎么变。', 'Choose a reason to see this feed change.'),
      term: say('两天都计入这次完播，沿用同一份示例历史。',
        'Both days use this watch and the same sample history.'),
      tradeoff: say('一次代查也会让同类内容排得更靠前。',
        'A search for a friend can move similar posts up the feed.')
    },
    excludeWatch: {
      name: say('替朋友查的', 'I looked this up for a friend'),
      headline: ignored + (n
        ? say(`靠原有兴趣，还有 ${n} 条${subject}。`,
          ` Past interest keeps ${n} camping ${posts(n)} in the feed.`)
        : say(`仅凭原有兴趣，没有${subject}内容入选。`,
          ' No camping posts make the cut on past interest alone.')),
      term: say('今天和明天都只忽略这次完播。其他浏览记录和作者都保留。',
        'Ignore just this watch on both days. Keep all other viewing history and all creators.'),
      tradeoff: say('如果你也对露营动了心，推荐会错过这条线索。',
        'If this watch sparked a real interest, the feed will miss that clue.')
    },
    pauseTopic: {
      name: say('今天看够了', 'Enough camping for today'),
      headline: tomorrow
        ? say(`暂停已到期。明天恢复推荐，${n} 条${subject}入选。`,
          `The pause has ended. Tomorrow’s feed includes ${n} camping ${posts(n)}.`)
        : say(`今天先不推${subject}。明天会恢复。`, 'No camping today. It returns tomorrow.'),
      term: say(`只在今天暂停${subject}，明天恢复。保留观看记录，同一作者的其他题材仍可入选。`,
        'Pause camping for today only. Keep the watch history and allow other topics by the same creators.'),
      tradeoff: say('今天也会错过原本就喜欢的露营内容。',
        'Today’s pause can also hide camping posts that fit past interests.')
    },
    muteAuthor: {
      name: say('不想看这个作者', 'Hide this creator'),
      headline: say(
        `${tomorrow ? '明天仍' : '已'}隐藏「${creator}」的 ${hidden} 条${photos ? `，包括 ${photos} 条摄影` : ''}。`,
        `${tomorrow ? 'Still hiding' : 'Hidden'} ${hidden} ${posts(hidden)} by ${creator}${photos ? `, including ${photos} on photography` : ''}.`),
      term: say(`今天和明天都隐藏「${creator}」的全部题材。完播记录和其他作者的露营内容都保留。`,
        `Hide every topic by ${creator} on both days. Keep this watch and allow camping posts from other creators.`),
      tradeoff: say('也会错过这位作者在其他题材上的作品。',
        'You may miss this creator’s work on other topics too.')
    }
  };
  const { name, headline, term, tradeoff } = rules[choice];

  function explain(id) {
    const row = byId[id];
    const { rank, originalRank, filter, author } = row;
    const category = label(sample.topics[row.topic]);
    if (filter === 'muteAuthor') {
      return say(`「${label(sample.authors[author])}」的所有作品都被隐藏，这条${category}作品也在其中。观看记录仍保留。`,
        `Hiding ${label(sample.authors[author])} covers every topic, including ${category.toLowerCase()}. The watch still counts.`);
    }
    if (filter === 'pauseTopic') {
      return say(`这条属于${subject}，今天暂停推荐。明天恢复参与排序。`,
        'Camping is paused today. This post can return tomorrow.');
    }
    if (diff.inserted.includes(row.id)) {
      const reason = {
        excludeWatch: say('撤去这次完播加分后', 'Without the boost from this watch'),
        pauseTopic: say('今天暂停露营后', 'With camping paused today'),
        muteAuthor: say(`隐藏「${creator}」后`, `With ${creator} hidden`)
      }[choice];
      const out = new Intl.ListFormat(en ? 'en' : 'zh').format(diff.removed.map(number));
      return say(`${reason}，${out} 移出前 ${sample.topK}，腾出了位置。这条从第 ${originalRank} 升到第 ${rank}。`,
        `${reason}, ${out} left the feed. That made room for this post to move from #${originalRank} to #${rank}.`);
    }
    if (rank > sample.topK) {
      const reason = row.originalBonus !== row.bonus
        ? say('撤去这次完播加分后，', 'Without this watch, ') : '';
      return say(`${reason}这条排第 ${rank}，没进前 ${sample.topK}。仍在候选中。`,
        `${reason}${reason ? 'this' : 'This'} post ranks #${rank}, outside the top ${sample.topK}. It’s still eligible.`);
    }
    if (row.originalBonus !== row.bonus) {
      return say(`没用这次观看加分，它靠以往兴趣仍能排到第 ${rank}。`,
        `Even without this watch, past interest alone puts it at #${rank}.`);
    }
    if (row.bonus) {
      const reason = choice === 'muteAuthor'
        ? say('它来自另一位作者。', 'It’s by a different creator. ')
        : choice === 'pauseTopic' ? say('暂停已到期。', 'The pause has ended. ') : '';
      return reason + say(`以往兴趣加上这次${subject}完播，让它排到第 ${rank}。`,
        `Past interest and the completed camping video put it at #${rank}.`);
    }
    return rank !== originalRank
      ? say(`这条内容的分数没变。前面少了 ${originalRank - rank} 条，它从第 ${originalRank} 升到第 ${rank}。`,
        `Its score stayed the same. With fewer posts ahead, it moved from #${originalRank} to #${rank}.`)
      : say(`这次完播只给${subject}加分。这条内容靠以往兴趣排第 ${rank}。`,
        `This watch only boosts camping. Past interest puts this post at #${rank}.`);
  }

  function receipt() {
    const date = tomorrow ? say('明天', 'Tomorrow') : say('今天', 'Today');
    const retained = diff.retained.find(id => byId[id].topic === topic) ?? diff.retained[0];
    const list = values => ids(values) || say('无', 'None');
    const change = `${subject} ${original.topicCount} → ${n} · ${say('作者', 'Creators')} ${original.authorCount} → ${diff.authorCount}`;
    return [
      say('# 我的推荐说明 · 下一屏', '# My feed preferences · The Next Six'),
      '',
      say('模拟示例 · 本地排序 · 不更改真实推荐', 'Simulation · Ranked locally · No change to a real feed'),
      '',
      `${history} · ${date} · ${name}`,
      '',
      `${creator} · ${label(sample.event.title)}`,
      '',
      headline,
      '',
      term,
      '',
      `${say('可能的代价', 'Tradeoff')} — ${tradeoff}`,
      '',
      change,
      '',
      ...(sample.items.length === Object.keys(byId).length ? [say('换一份观看历史 · 露营条数','Same feedback, different histories · camping posts'),
      ...compareHistories(state).map(row => '- ' + label(row.name) + ' · ' + row.before + ' → ' + row.after)] : []),
      '',
      `- ${say('原屏', 'Before')} · ${list(before)}`,
      `- ${say('当前', 'After')} · ${list(top)}`,
      `- ${say('保留', 'Kept')} · ${list(diff.retained)}`,
      `- ${say('换位', 'Moved')} · ${list(diff.moved)}`,
      `- ${say('移出', 'Left the feed')} · ${list(diff.removed)}`,
      `- ${say('补入', 'Added')} · ${list(diff.inserted)}`,
      '',
      retained ? `${list([retained])} · ${label(byId[retained].title)} — ${explain(retained)}` : '',
    ].join('\n').trimEnd();
  }

  return { headline, term, tradeoff, explain, receipt };
}
