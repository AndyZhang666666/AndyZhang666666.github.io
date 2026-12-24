import { sample } from './scenes.mjs';

const defaults = { scenario: 'weekend', choice: 'original', day: 'today' };
const options = {
  v: [String(sample.schemaVersion)],
  scene: sample.scenarios.map(scene => scene.key),
  choice: ['original', 'excludeWatch', 'pauseTopic', 'muteAuthor'],
  day: sample.clock,
  lang: ['zh', 'en'],
  palette: ['frost', 'copper', 'mist', 'indigo']
};

export function readEntry(search = '') {
  const params = new URLSearchParams(search);
  let invalid = [...params.keys()].some(key => !Object.hasOwn(options, key));
  const hasTrial = ['v', 'scene', 'choice', 'day'].some(key => params.has(key));
  function read(key, fallback = null) {
    const values = params.getAll(key);
    if (values.length === 1 && options[key].includes(values[0])) return values[0];
    if (values.length || (hasTrial && fallback !== null)) invalid = true;
    return fallback;
  }
  const lang = read('lang');
  const palette = read('palette');
  const imported = hasTrial && read('v') !== null;
  const state = imported ? {
    scenario: read('scene', defaults.scenario),
    choice: read('choice', defaults.choice),
    day: read('day', defaults.day)
  } : { ...defaults };
  return { state, imported, invalid: invalid || (hasTrial && !imported), lang, palette };
}

function snapshot({ scenario = defaults.scenario, choice = defaults.choice, day = defaults.day }) {
  if (!options.scene.includes(scenario) || !options.choice.includes(choice) || !options.day.includes(day)) {
    throw new RangeError('Invalid experiment state');
  }
  return Object.freeze({ scenario, choice, day });
}

export function createSession(initial = defaults) {
  let state = snapshot(initial);
  const history = [];
  function update(patch) {
    const next = snapshot({ ...state, ...patch });
    if (next.scenario === state.scenario && next.choice === state.choice && next.day === state.day) return false;
    history.push(state);
    state = next;
    return true;
  }
  return {
    get state() { return state; },
    get canUndo() { return history.length > 0; },
    update,
    applyChoice: choice => update({ choice }),
    undo() {
      if (!history.length) return false;
      state = history.pop();
      return true;
    },
    reset() {
      if (!update({ choice: defaults.choice, day: defaults.day })) return false;
      history.length = 0;
      return true;
    }
  };
}

function counts({ top, byId, topic }) {
  return {
    topicCount: top.filter(id => byId[id].topic === topic).length,
    authorCount: new Set(top.map(id => byId[id].author)).size
  };
}

export function compare(original, current) {
  const retained = current.top.filter(id => original.top.includes(id));
  return {
    retained,
    moved: retained.filter(id => original.top.indexOf(id) !== current.top.indexOf(id)),
    removed: original.top.filter(id => !current.top.includes(id)),
    inserted: current.top.filter(id => !original.top.includes(id)),
    ...counts(current)
  };
}

// Number the whole eligible pool. A low position means the item can still
// compete, whereas null means the active rule explicitly disqualified it.
function order(rows, scoreKey, rankKey) {
  rows.sort((a, b) => b[scoreKey] - a[scoreKey] || a.id - b.id);
  rows.forEach((row, index) => { row[rankKey] = index + 1; });
  return rows.slice(0, sample.topK).map(row => row.id);
}

export function rank(items = sample.items, event = sample.event, input = defaults) {
  const state = snapshot(input);
  const { baseById } = sample.scenarios.find(scene => scene.key === state.scenario);
  const { topic, author } = event;
  if (!topic || !author || !Array.isArray(items)) throw new TypeError('Invalid sample');
  const byId = {};
  const rows = items.map(item => {
    const { id } = item;
    const base = baseById[id] ?? item.base;
    if (!Number.isSafeInteger(id) || id <= 0 || byId[id] || !item.author || !item.topic || !Number.isFinite(base)) {
      throw new TypeError('Invalid candidate');
    }
    const matches = item.topic === topic;
    const originalBonus = matches ? sample.eventBonus : 0;
    const bonus = state.choice === 'excludeWatch' ? 0 : originalBonus;
    let filter = null;
    if (state.choice === 'pauseTopic' && state.day === 'today' && matches) filter = 'pauseTopic';
    if (state.choice === 'muteAuthor' && item.author === author) filter = 'muteAuthor';
    const row = {
      ...item, base, bonus, score: base + bonus, filter, rank: null,
      originalBonus, originalScore: base + originalBonus
    };
    byId[id] = row;
    return row;
  });
  const before = order(rows, 'originalScore', 'originalRank');
  const top = order(rows.filter(row => !row.filter), 'score', 'rank');
  const original = { top: before, byId, topic };
  const current = { top, byId, topic };
  return { ...current, isExample: items === sample.items && event === sample.event, state, before, original: counts(original), diff: compare(original, current) };
}

// Compare the same feedback against both histories. Never reuse the first
// feed as the baseline for a different viewer.
export function compareHistories(state) {
  return sample.scenarios.map(({key, name}) => {
    const view = rank(sample.items, sample.event, {...state, scenario:key});
    return {key, name, before:view.original.topicCount, after:view.diff.topicCount,
      positions:view.top.map(id => view.byId[id].topic === view.topic)};
  });
}

export function feedSearch(state) {
  const {scenario, choice, day} = snapshot(state);
  return new URLSearchParams({v: String(sample.schemaVersion), scene:scenario, choice, day});
}
