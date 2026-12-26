# 下一屏 · The Next Six

[中文体验](https://andyzhang666666.github.io/next-screen/) · [English](https://andyzhang666666.github.io/next-screen/?lang=en) · [设计过程 / Design](https://andyzhang666666.github.io/next-screen/#method) · [图像来源 / Credits](art/README.md) · [提交 / History](https://github.com/AndyZhang666666/AndyZhang666666.github.io/commits/main/next-screen/)

帮朋友看完一条露营攻略，接下来就该连推三条吗？试着撤掉这条完播、暂停今天的露营或隐藏一位作者。点图片看原位次和现在的位置。切换兴趣历史后，同一个选择可能给出完全不同的答案。

You finished a camping guide for a friend. Should half your feed now be camping? Discount this watch, pause the topic for a day or hide its creator. Open a picture to follow its rank. Switch histories to see how earlier preferences change the outcome.

## 两个例子 / Two examples

| 代查后 / Ignore this watch | 原屏 / Original | 结果 / Current |
| --- | --- | --- |
| [偶尔看 / Occasional](https://andyzhang666666.github.io/next-screen/?v=1&scene=weekend&choice=excludeWatch&day=today) | 01 02 03 04 05 06 | 03 04 01 06 07 08 |
| [常看 / Regular](https://andyzhang666666.github.io/next-screen/?v=1&scene=regular&choice=excludeWatch&day=today) | 01 02 05 03 04 06 | 01 02 03 05 04 06 |

![Occasional viewer after ignoring a single watch](screens/weekend.webp)

第一行的 01 从 101 分回到 91 分，仍排第 3。02 降到第 8，07 从第 7 补到第 5。第二行仍有三条露营。隐藏林间三点会一起移出 02 和摄影作品 04。只有主题暂停会在模拟的明天到期。

Post 01 falls from 101 to 91 points and still ranks third in the first example. Post 02 slips to eighth while 07 rises from seventh to fifth. All three camping posts survive in the second example. Hiding Three in the Woods also removes post 04, a photograph. Only the topic pause expires tomorrow.

## 让一条音乐进来，要让哪条露营退出？

[试调推荐规则](https://andyzhang666666.github.io/next-screen/#policy) · [策略实现](policy-model.mjs) · [对照与边界测试](tests/policy.test.mjs)

先在上半页感受一次反馈，再到下半页设计分发规则。下半页只沿用观看历史，从原始完播重新开始。切换历史只改变展示视角。两组接收相同的后续动作，最多六步。试着先收藏再过一天，然后调低隔天保留比例。

默认试验组把同类限制为两条。两份历史里，第 05 条露营都让位给第 07 条音乐，题材都从四种增至五种。偶尔看的人损失 3 个模拟分，常看的损失 15 分。这里比较的是 **同一个 B 组加上限前后的入选总分**。不能用两套不同的打分公式直接相减，也不能从这个分差推出真实满意度。

选出想先测试的人群，下载包含两组参数、动作、入选明细、反事实结果与验证建议的 Markdown。新操作或规则变化会清除旧提案。上半页的对照链接只分享那次反馈和观看历史，不会将试验选择或个人信息带入链接。

![两种兴趣历史下的题材覆盖与限额代价](screens/policy.webp)

[Try the policy desk](https://andyzhang666666.github.io/next-screen/?lang=en#policy). Run the same actions with two rules. Both viewers gain one topic with a two-post cap, but the score cost is 3 for one viewer and 15 for the other. The comparison uses B's own scores with and without its cap. Pick a pilot audience and download the evidence and a proposed test. No real experiment is run.

## 排序与边界 / Ranking and limits

- `scenes.mjs` 提供两份虚构历史、九条作品、八位作者和一次完播。`rank.mjs` 按资格、历史分加同题材 10 分、同分按编号升序取前六。代查只取消加分。比较时始终用当前历史的原屏。
- `copy.mjs` 根据同一条排序记录生成理由和导出。切换语言、外观、抽屉和原屏对照不产生撤销步骤。刷新回到入口给定的示例。只在用户手动更改时写入官网语言、配色或动态偏好。
- The synthetic input has nine posts, eight creators, one watch and two histories. Rank eligible posts by history plus a 10-point topic bonus. Lower numeric IDs break ties. Ignoring the watch drops only that bonus. Both days share the inventory and history.
- The same trace supplies the feed, explanations and export. Undo is local to this tab. Reload restores the entry state. Only explicit appearance and language changes use site preferences. No identity, tracking, account, external model or real recommendation backend.

初步假设是明确反馈对象、期限和撤销方式能减少误伤兴趣的担忧，尚未做真人可用性测试。计划让首次体验者独立纠正代查、解释明天的变化并撤销，按三步都完成的人数除以尝试人数评估。作者数量与满意度不能画等号。

The hypothesis is that visible scope, duration and undo make people less worried about losing relevant posts. A first-time user study is pending. Measure the share of participants who choose the right scope, explain tomorrow’s feed and undo the change independently. Creator count is not a satisfaction measure.

## 本地运行 / Run locally

在官网仓库根目录运行。按服务器输出的端口打开 `/next-screen/`。浏览器测试需要可导入的 Playwright 和已安装的 Chrome。也可用 `PLAYWRIGHT_MODULE` 指定模块入口。

Run from the site repository root. Open `/next-screen/` at the port printed by the server. Browser checks need Chrome and Playwright, optionally located with `PLAYWRIGHT_MODULE`.

```sh
python3 -m http.server 0 --bind 127.0.0.1
```

在另一个终端用实际端口替换 PORT。 / Replace PORT with the assigned port in another terminal.

```sh
node --test next-screen/tests/*.test.mjs
node next-screen/tests/browser.mjs http://127.0.0.1:PORT
node next-screen/tests/exhibit-browser.mjs http://127.0.0.1:PORT
```

## 首版变更 / Initial release

1. 分离历史与单次观看，覆盖 16 组状态、并列分、改分、短池和空池。 / Separate history from a single watch and test all 16 states plus ties, score changes and missing items.
2. 固定九个图像编号，增加同屏重排、双语理由、对照、撤销和 Markdown 说明。 / Give each image a stable ID and add bilingual explanations, comparison, undo and Markdown export.
3. 加入键盘、手机视口、禁用存储和资源失败检查。 / Check keyboard use, emulated narrow viewports, blocked storage and missing assets.

沿用官网仓库的使用限制。 / The site repository’s terms apply.

### 个人盲选 · Blind trial

打开 [个人盲选](https://andyzhang666666.github.io/next-screen/#blind)，标出想看和希望略过的帖子。两屏随机交换位置；选择后展示具体的命中、误伤和误留。未标记的帖子不算反例。两屏同序时跳过投票。

可复现的反例：在「想换个作者」下，想看 04、07，略过 02、08。隐藏作者同时移走了 02 和 04，补入 07、08。两屏都命中一条，却错在不同的地方。让用户亲自选，保留与命中数不同的答案。

The trial shares the ranking and replay engine. In feedback mode it holds the policy constant. From the policy desk it applies the same explicit feedback and subsequent actions to both policies. All labels and votes stay in memory. A downloaded Markdown record belongs to the viewer. The nine fictional posts cannot establish a population effect.

Run `node --test next-screen/tests/*.test.mjs` from the site root.
