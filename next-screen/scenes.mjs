// Fictional editorial sample. Array labels are [中文, English].
export const sample = {
  schemaVersion: 1,
  kind: 'synthetic',
  seed: 'camp',
  focusTopic: 'camping',
  focusAuthor: 'A',
  eventId: 'watch-1',
  eventBonus: 10,
  topK: 6,
  clock: ['today', 'tomorrow'],
  topics: {
    camping: ['露营', 'Camping'],
    food: ['厨房', 'Food'],
    photo: ['摄影', 'Photography'],
    walk: ['城市散步', 'Walks'],
    music: ['音乐', 'Music'],
    home: ['家居', 'Home'],
    pet: ['宠物', 'Pets']
  },
  authors: {
    A: ['林间三点', 'Three in the Woods'],
    B: ['栗子路', 'Chestnut Lane'],
    C: ['厨房小西', 'Xi Cooks'],
    D: ['慢慢扎营', 'Take It Slow'],
    E: ['阿桥散步', 'Qiao Walks'],
    F: ['晚间电台', 'After Hours'],
    G: ['一平米', 'One Square Metre'],
    H: ['豆子日常', 'Days with Bean']
  },
  event: { topic: 'camping', author: 'A', title: ['第一次露营，帐篷别急着买', 'First camp? Try a tent before you buy.'] },
  items: [
    { id: 1, topic: 'camping', author: 'B', base: 91, title: ['不买帐篷的周末', 'A tent-free weekend'] },
    { id: 2, topic: 'camping', author: 'A', base: 86, title: ['一只背包过一夜', 'Overnight with one bag'] },
    { id: 3, topic: 'food', author: 'C', base: 95, title: ['番茄刚好熟了', 'Tomatoes at their peak'] },
    { id: 4, topic: 'photo', author: 'A', base: 93, title: ['雨后街灯怎么拍', 'Streetlights after rain'] },
    { id: 5, topic: 'camping', author: 'D', base: 82, title: ['雨天也能坐得住', 'Dry camp in the rain'] },
    { id: 6, topic: 'walk', author: 'E', base: 90, title: ['沿着旧河道走', 'Walk the old canal'] },
    { id: 7, topic: 'music', author: 'F', base: 89, title: ['关灯前的最后一首', 'One last record'] },
    { id: 8, topic: 'home', author: 'G', base: 88, title: ['窗边的一平米', 'A corner by the window'] },
    { id: 9, topic: 'pet', author: 'H', base: 87, title: ['它又占了我的椅子', 'My chair, claimed again'] }
  ],
  scenarios: [
    { key: 'weekend', name: ['周末想尝鲜', 'Curious this weekend'], baseById: {} },
    { key: 'regular', name: ['平时就常看露营', 'Already a camper'], baseById: { 1: 98, 2: 96, 5: 94 } }
  ]
};
