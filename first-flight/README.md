# 首投之前 · Before You Boost

[检查这张广告](https://andyzhang666666.github.io/first-flight/) · [Try it in English](https://andyzhang666666.github.io/first-flight/?lang=en) · [只改了主句](https://andyzhang666666.github.io/first-flight/?v=1&sample=paper&claim=scoped&crop=clipped&audience=all) · [设计过程](https://andyzhang666666.github.io/first-flight/#method) · [提交记录 / History](https://github.com/AndyZhang666666/AndyZhang666666.github.io/commits/main/first-flight)

页间纸品的手帐原价 ¥59，新客首单 ¥47.20。老客点进写着「人人八折」的广告，会看到什么？把广告与落地页放在一起，分别修改主句和新客条件的位置。商家可以保留有浪费风险的混合受众。每次申请都要由本人确认模拟。

A ¥59 journal costs ¥47.20 on a new customer’s first order. Compare the ad with a returning customer’s bill. Fix the headline and the placement of the offer terms independently. Decide who should see the ad and whether to authorize a local replay.

![广告与结账页 / Ad proof and checkout](art/proof.jpg)

## 试一遍 / Walkthrough

1. 选「新客」看实付变化，再试「只面向新客」。两项错误仍在。只移资格条或只改主句，都不能提交。
2. 改好两处，选新客，保留 ¥200 预算上限与 lp-v1，审阅并确认。先对投放组作判断，或直接揭开对照组。
3. 查看实际模拟花费和回本人数，试一次 100 人假设并撤掉。可记录不同意见，导出 Markdown。改动预算再改回仍需重审。
4. 点底部「示例规则」模拟落地页失效、恢复或换版。非标准有效方案只有模拟确认单，可查看差异后改回标准方案。

Switch the preview role, then change targeting. Neither action can clear a false claim or hidden terms. After fixing both, use new customers, a ¥200 cap and lp-v1. Review the plan and explicitly confirm. Record a first impression or skip to the control group. Toggle the 100-buyer scenario, disagree if desired and export Markdown. Use **Sample offer** to expire, restore or replace the landing page. Other valid plans have no replay. Editing and restoring an earlier value requires fresh approval.

![模拟回执 / Simulated receipt](art/ledger.jpg)

## 口径与边界 / Evidence and limits

- 本地合成样例，未连接广告账户、发布、支付或在线模型。网页只检查预设文字、资格条几何和活动字段。画布与检查使用同一坐标。只保留主站的语言、配色偏好，刷新不恢复确认。链接只带白名单内的样例编辑和显示偏好。
- 预先随机分组的新客各 1,000 人，观察 7 天，每人计一次。60 人与 52 人对应 6.0% 与 5.2%。多出的 8 人是点估计，近似 95% 区间跨零。单位贡献 ¥15 已扣优惠与可变成本，模拟实花 ¥160，净贡献估计 −¥40。至少多 11 人才回本。
- Synthetic, local-only exercise. No ad account, publication, payment, analytics, model call or image recognition. The checker inspects structured fields and the same geometry used by the SVG. Only display preferences persist. A link cannot carry consent.
- Random assignment, a common seven-day window and no crossover are assumed. Non-clickers stay in the denominator. A difference of 0.8 percentage points translates to eight estimated additional buyers. The approximate 95% interval crosses zero. At ¥15 each after discounts and variable costs, the estimate is ¥40 below the ¥160 spend. Changing the hypothetical buyer count never overwrites the receipt.
- 真实商家的理解与操作用时仍待观察。Merchant comprehension and completion times have not been measured.

## 运行与验证 / Run and verify

在官网仓库根目录使用 Node 24。静态应用没有构建步骤。浏览器检查需要可用的 Playwright 和 Chrome，自行申请临时端口。手动预览时把 PREVIEW_PORT 设为本机可用端口。

Use Node 24 from the website repository root. No build is required. Set PREVIEW_PORT to a free port for manual preview. The browser test needs Playwright and Chrome and picks a temporary port.

```sh
node scripts/preview.mjs
node --test first-flight/tests/*.test.mjs
node first-flight/tests/browser.mjs
node scripts/test-selected-depth.mjs
node scripts/test-studio.mjs
LIVE=https://andyzhang666666.github.io node first-flight/tests/browser.mjs
```

浏览器脚本覆盖 1440×900、768×1024、390×844、320×640 桌面浏览器视口。检查双击、键盘、四种配色、切换语言、减弱动态、禁用存储、剪贴板不可用和实际下载。手机宽度为模拟。The browser suite checks desktop and emulated mobile widths, both languages, themes, reduced motion, keyboard operation, double-clicks, storage and clipboard failures, and downloaded file contents.

## 首版记录 / Initial release

- `sample.mjs`, `rules.mjs`, `experiment.mjs` · 合成输入、检查、修订和回放 / Synthetic inputs, preflight, revisions and replay.
- `receipt.mjs` · 逐版决定单，假设另列 / Revision-specific exports with separate scenarios.
- `proof.mjs`, `ledger.mjs`, `app.mjs` · 校样、回执和交互 / Proof, ledger and interaction.
- 作品库和增长方向接续只共用样例与检查。The portfolio preview shares the sample and checks, without loading the application.

`art/hillside.jpg` 为本项目用内置图像工具生成的虚构商品静物，非实拍商品。纸飞机标记、广告排版、票据与示例专为本项目制作。两张界面图来自本应用运行截图。The fictional still life was created for this project with an image generation tool. The paper-plane mark, ad layout, receipt and examples are original to this demo. Both interface views were captured from the running application. This directory adds no license grant.
