import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sample } from '../scenes.mjs';
import { compare, createSession, rank, readEntry } from '../rank.mjs';

// Independent expectations: today and tomorrow share the inventory, not
// necessarily the feedback rule. Each tuple is [ids, camping, authors].
const weekend = [[1, 2, 3, 4, 5, 6], 3, 5];
const regular = [[1, 2, 5, 3, 4, 6], 3, 5];
const paused = [[3, 4, 6, 7, 8, 9], 0, 6];
const gold = {
  weekend: {
    original: [weekend, weekend],
    pauseTopic: [paused, weekend],
    excludeWatch: [[[3, 4, 1, 6, 7, 8], 1, 6], [[3, 4, 1, 6, 7, 8], 1, 6]],
    muteAuthor: [[[1, 3, 5, 6, 7, 8], 2, 6], [[1, 3, 5, 6, 7, 8], 2, 6]]
  },
  regular: {
    original: [regular, regular],
    pauseTopic: [paused, regular],
    excludeWatch: [[[1, 2, 3, 5, 4, 6], 3, 5], [[1, 2, 3, 5, 4, 6], 3, 5]],
    muteAuthor: [[[1, 5, 3, 6, 7, 8], 2, 6], [[1, 5, 3, 6, 7, 8], 2, 6]]
  }
};

for (const [scenario, choices] of Object.entries(gold)) {
  for (const [choice, days] of Object.entries(choices)) {
    days.forEach(([top, camping, authors], i) => {
      const day = ['today', 'tomorrow'][i];
      test([scenario, choice, day].join(' / '), () => {
        const state = { scenario, choice, day };
        const result = rank(sample.items, sample.event, state);
        assert.deepEqual(result.before, choices.original[i][0]);
        assert.deepEqual(result.top, top);
        assert.equal(result.diff.topicCount, camping);
        assert.equal(result.diff.authorCount, authors);
        assert.deepEqual(result.original, { topicCount: 3, authorCount: 5 });
        assert.deepEqual(rank([...sample.items].reverse(), sample.event, state), result);
      });
    });
  }
}

test('a retained item can move, and a lower score does not imply a filter', () => {
  const result = rank(undefined, undefined, { choice: 'excludeWatch' });
  assert.deepEqual(result.diff, {
    retained: [3, 4, 1, 6], moved: [3, 4, 1, 6], removed: [2, 5],
    inserted: [7, 8], topicCount: 1, authorCount: 6
  });
  assert.deepEqual(compare(rank(), result), result.diff);
  const { 1: chairs, 2: bag, 7: record } = result.byId;
  assert.deepEqual([chairs.base, chairs.originalScore, chairs.bonus, chairs.score], [91, 101, 0, 91]);
  assert.deepEqual([chairs.originalRank, chairs.rank], [1, 3]);
  assert.deepEqual([bag.originalRank, bag.rank, bag.filter], [2, 8, null]);
  assert.deepEqual([record.originalRank, record.rank, record.score], [7, 5, 89]);
  const strong = rank(undefined, undefined, { scenario: 'regular', choice: 'excludeWatch' });
  assert.deepEqual(strong.diff.moved, [3, 5]);
  assert.deepEqual(strong.diff.inserted, []);
  assert.deepEqual(strong.diff.removed, []);
});

test('hiding a creator also hides photography but preserves the watch bonus', () => {
  const { byId, diff } = rank(undefined, undefined, { choice: 'muteAuthor' });
  assert.deepEqual(diff.removed, [2, 4]);
  for (const id of diff.removed) {
    assert.equal(byId[id].rank, null);
    assert.equal(byId[id].filter, 'muteAuthor');
  }
  assert.equal(byId[4].topic, 'photo');
  assert.equal(byId[1].bonus, 10);
  assert.equal(byId[5].bonus, 10);
});

test('numeric tie break and changed scores use the input without mutating it', () => {
  const tied = [10, 2, 1].map(id => ({ ...sample.items[2], id, base: 81 }));
  assert.deepEqual(rank(tied).top, [1, 2, 10]);
  const items = structuredClone(sample.items);
  items[8].base = 103;
  const original = structuredClone(items);
  assert.deepEqual(rank(items).top, [9, 1, 2, 3, 4, 5]);
  assert.deepEqual(items, original);
  const otherWatch = { author: 'C', topic: 'food' };
  assert.equal(rank(items, otherWatch).byId[3].score, 105);
  assert.equal(rank(items, otherWatch, { choice: 'muteAuthor' }).byId[3].rank, null);
});

test('a short or empty pool never refills a slot from excluded items', () => {
  const short = rank(sample.items.slice(0, 7), sample.event, { choice: 'pauseTopic' });
  assert.deepEqual(short.top, [3, 4, 6, 7]);
  assert.deepEqual(short.diff.inserted, [7]);
  assert.deepEqual(short.diff.removed, [1, 2, 5]);
  for (const id of short.diff.removed) assert.equal(short.byId[id].filter, 'pauseTopic');
  const empty = rank([]);
  assert.deepEqual(empty.before, []);
  assert.deepEqual(empty.top, []);
  assert.deepEqual(empty.diff, {
    retained: [], moved: [], removed: [], inserted: [], topicCount: 0, authorCount: 0
  });
});

test('invalid candidates are rejected, including duplicate ids', () => {
  const item = sample.items[0];
  assert.throws(() => rank([item, item]), TypeError);
  assert.throws(() => rank([{ ...item, base: NaN }]), TypeError);
  assert.throws(() => rank([{ ...item, id: '1' }]), TypeError);
  assert.throws(() => rank(null), TypeError);
});

const start = { scenario: 'weekend', choice: 'original', day: 'today' };
test('public entry decodes only the versioned example and whitelisted preferences', () => {
  assert.deepEqual(readEntry(), { state: start, invalid: false, imported: false, lang: null, palette: null });
  assert.deepEqual(readEntry('?lang=en&palette=mist'), {
    state: start, invalid: false, imported: false, lang: 'en', palette: 'mist'
  });
  assert.deepEqual(readEntry('?v=1&scene=regular&choice=muteAuthor&day=tomorrow&lang=zh&palette=copper'), {
    state: { scenario: 'regular', choice: 'muteAuthor', day: 'tomorrow' },
    invalid: false, imported: true, lang: 'zh', palette: 'copper'
  });
  for (const prefix of ['v=2&', 'v=1&v=1&', '']) {
    const entry = readEntry('?' + prefix + 'scene=regular&choice=muteAuthor&day=tomorrow&lang=en');
    assert.deepEqual(entry.state, start);
    assert.equal(entry.invalid, true);
    assert.equal(entry.imported, false);
    assert.equal(entry.lang, 'en');
  }
});

test('bad fields fall back individually, without echoing unknown input', () => {
  const entry = readEntry('?v=1&scene=regular&choice=pauseTopic&choice=muteAuthor&day=tomorrow&extra=x');
  assert.deepEqual(entry.state, { scenario: 'regular', choice: 'original', day: 'tomorrow' });
  assert.equal(entry.invalid, true);
  const partial = readEntry('?v=1&scene=regular&choice=excludeWatch');
  assert.deepEqual(partial.state, { scenario: 'regular', choice: 'excludeWatch', day: 'today' });
  assert.equal(partial.invalid, true);
  assert.deepEqual(readEntry('?v=1&scene=none&choice=constructor&day=&lang=zh&lang=en&palette=black'), {
    state: start, invalid: true, imported: true, lang: null, palette: null
  });
  assert.equal(readEntry('?notes=a').invalid, true);
});

test('a session stores only effective experiment changes and is independent per tab', () => {
  const session = createSession();
  const other = createSession();
  assert.equal(session.undo(), false);
  assert.equal(session.applyChoice('excludeWatch'), true);
  assert.equal(session.applyChoice('excludeWatch'), false);
  assert.equal(session.update({ lang: 'en', palette: 'mist' }), false);
  assert.deepEqual(other.state, start);
  assert.equal(session.canUndo, true);
  session.undo();
  assert.deepEqual(session.state, start);
  assert.equal(session.canUndo, false);
  session.applyChoice('pauseTopic');
  session.update({ day: 'tomorrow' });
  session.update({ scenario: 'regular' });
  session.applyChoice('muteAuthor');
  assert.deepEqual(rank(undefined, undefined, session.state).top, [1, 5, 3, 6, 7, 8]);
  session.undo();
  assert.deepEqual(session.state, { scenario: 'regular', day: 'tomorrow', choice: 'pauseTopic' });
  session.undo();
  assert.deepEqual(session.state, { ...start, day: 'tomorrow', choice: 'pauseTopic' });
  session.undo();
  assert.deepEqual(session.state, { ...start, choice: 'pauseTopic' });
  session.update({ scenario: 'regular' });
  session.reset();
  assert.deepEqual(session.state, { ...start, scenario: 'regular' });
  assert.equal(session.canUndo, false);
  assert.equal(session.reset(), false);
});
