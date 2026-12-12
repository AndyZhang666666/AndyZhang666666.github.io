# 决策演练室 · Decision Studio

[体验虚构案例](https://andyzhang666666.github.io/decision-lab/) · [比较自己的选项](https://andyzhang666666.github.io/decision-lab/?mode=personal) · [设计过程](https://andyzhang666666.github.io/decision-lab/method.html) · [Design notes in English](https://andyzhang666666.github.io/decision-lab/method.html?lang=en)

先选一份 Offer，再看未来主管的回信。比较薪资、通勤与工作范围，找出值得追问的条件。三个案例均为虚构，AI 流程是预写演示。公开版在浏览器内处理材料，不连接模型或邀请服务。请先给个人材料脱敏，在共用设备上留意保存、导出与清除记录。

A browser-only career decision tool with three fictional scenarios. The public AI walkthrough uses a prepared example. There is no live model endpoint or invitation service in this build.

## Build and verify

Use Node.js 24.12+ from this directory.

```sh
npm ci
node --test tests/*.test.mjs
npm run build
diff -qr dist ../decision-lab
```

Vite builds for `/decision-lab/`. The adjacent `decision-lab/` directory is the published snapshot. After making changes, review the diff and update the snapshot in the same pull request. Keep OCR worker files, PDF resources and license notices with the bundle. See [third-party notices](THIRD_PARTY_NOTICES.md).

For browser checks, serve the repository root over HTTP. Set `LAB_TEST_URL` to the full URL ending in `/decision-lab/`, and `PLAYWRIGHT_MODULE` to an installed Playwright entry point with Chrome available. Run the tests under `tests/*browser.mjs` separately. The portfolio entry is rendered by `../content/decision-studio.mjs`.
