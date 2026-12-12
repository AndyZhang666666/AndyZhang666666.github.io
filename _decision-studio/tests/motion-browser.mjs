import assert from "node:assert/strict";
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE || "playwright"
);
const base = process.env.LAB_TEST_URL || "http://127.0.0.1:4195/decision-lab/";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const p = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "no-preference",
  });
  const errors = [],
    videos = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (r.url().endsWith(".mp4")) videos.push(r.url());
  });
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.status() + " " + r.url());
  });
  p.setDefaultTimeout(6000);
  const tap = (name) =>
    p
      .getByRole("button", { name, exact: typeof name === "string" })
      .first()
      .click();
  const state = (key) => p.locator("html").getAttribute("data-" + key);
  const sw = (name) => p.getByRole("switch", { name });
  const fit = async (where) => {
    const dims = await p.evaluate(() => [
      innerWidth,
      document.documentElement.scrollWidth,
    ]);
    assert.ok(dims[1] <= dims[0] + 1, where + " " + dims.join("/"));
  };
  const resize = async (width) => {
    await p.setViewportSize({ width, height: 850 });
    await fit("width");
  };
  await p.goto(base, { waitUntil: "networkidle" });
  assert.equal(await state("light"), "night");
  assert.equal(videos.length, 0, "The movie must load on demand");
  await tap(/36 秒演示/);
  await p.waitForFunction(
    () => document.querySelector("video").currentTime > 0,
  );
  const dur = await p.locator("video").evaluate((v) => v.duration);
  assert(Math.abs(dur - 36) < 0.1);
  await p.locator("video").evaluate((v) => {
    v.currentTime = 33;
  });
  await p.waitForFunction(
    () => document.querySelector("video").currentTime > 33.05,
  );
  await p.keyboard.press("Escape");
  await p.waitForFunction(() => document.querySelector("video").paused);
  await tap("动效与声音");
  const panelText = await sw("纸张动效").evaluate(
    (e) => getComputedStyle(e).color,
  );
  assert.equal(
    panelText,
    "rgb(32, 47, 42)",
    "夜灯下的浅色浮层必须使用深色文字",
  );
  await p.keyboard.press("Escape");
  await tap("切换到日光");
  await tap("动效与声音");
  assert.equal(await sw("翻页与落印声").getAttribute("aria-checked"), "false");
  await sw("翻页与落印声").click();
  assert.equal(await sw("翻页与落印声").getAttribute("aria-checked"), "true");
  await sw("纸张动效").click();
  await p.keyboard.press("Escape");
  assert.equal(await state("motion"), "off");
  await tap("跨城工作");
  assert.equal(
    await p
      .locator(".sheet")
      .first()
      .evaluate((e) => getComputedStyle(e).animationName),
    "none",
  );
  await p.reload({ waitUntil: "networkidle" });
  assert.equal(await state("motion"), "off");
  assert.equal(await state("light"), "day");
  await tap("动效与声音");
  assert.equal(await sw("翻页与落印声").getAttribute("aria-checked"), "false");
  await sw("纸张动效").click();
  await p.keyboard.press("Escape");
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.waitForFunction(
    () => document.documentElement.dataset.motion === "off",
  );
  await tap("动效与声音");
  assert(await sw("纸张动效").isDisabled());
  await p.keyboard.press("Escape");
  await p.emulateMedia({ reducedMotion: "no-preference" });
  await p.waitForFunction(
    () => document.documentElement.dataset.motion === "on",
  );
  console.log(
    "PASS 短片按需加载、播放与跳转，Esc 停播，声音只在本次启用，光线和动效偏好与系统减弱动态效果",
  );
  for (const w of [
    320, 350, 360, 375, 390, 414, 640, 680, 681, 768, 850, 851, 980, 1031, 1120,
    1366,
  ]) {
    await resize(w);
    for (const name of ["留任或跳槽", "跨城工作", "两份 Offer"]) {
      await tap(name);
      await fit("换案例 " + name);
      const pos = await p
        .locator(".sheet")
        .evaluateAll((nodes) =>
          nodes.map((e) => [
            e.offsetTop,
            e.clientHeight,
            e.scrollWidth - e.clientWidth,
          ]),
        );
      assert(
        Math.abs(pos[0][0] - pos[1][0]) < 2 &&
          Math.abs(pos[0][1] - pos[1][1]) < 2 &&
          pos.every((t) => t[2] < 3),
        w + " / " + name + " " + JSON.stringify(pos),
      );
    }
  }
  console.log("PASS 三个案例 × 16 种屏宽，快速切换不横溢，两栏同高");
  await tap(/倾向 B/);
  await tap(/是加分项/);
  await tap("打开未来主管的答复");
  assert.equal(
    await p
      .locator(".open-letter")
      .evaluate((e) => getComputedStyle(e).animationName),
    "opening",
  );
  await tap("仍不明确");
  await p.locator(".diff-rail.no-score").waitFor();
  await tap("换个结果");
  await tap("采纳这条答复，过一天");
  await tap("再选一次");
  await tap("先核实");
  await tap("打开完整比较");
  await tap("试调权重");
  const plot = p.locator(".ds-plot"),
    slide = plot.locator("input");
  const box = await plot.boundingBox();
  const y = box.y + box.height * 0.5;
  await p.mouse.move(box.x + box.width * 0.6, y);
  await p.mouse.down();
  await p.mouse.move(box.x + box.width * 0.82, y, { steps: 12 });
  await p.mouse.up();
  assert(Number(await slide.inputValue()) > 78);
  await slide.press("ArrowLeft");
  await tap(/定位并列点/);
  assert.equal(await slide.inputValue(), "62.5");
  await tap("平行生活");
  for (const [idx, re] of [/08:30/, /10:00/, /15:00/, /19:30/].entries()) {
    await tap(re);
    assert.equal(
      await p.locator(".day-sky").getAttribute("data-phase"),
      String(idx),
    );
  }
  await tap("决策手记");
  await tap("确认立场与行动");
  await p.locator(".j-imprint").waitFor();
  await p.locator('.j-paper[data-sealed="true"]').waitFor();
  for (const w of [320, 360, 375, 390, 768, 980, 1120]) {
    await resize(w);
    await fit("手记");
  }
  await resize(320);
  await tap("动效与声音");
  await fit("手机工作区设置");
  const panel = await p.locator(".fx-panel").boundingBox();
  assert(panel.x >= 0 && panel.x + panel.width <= 320);
  await p.keyboard.press("Escape");
  assert.deepEqual(errors, []);
  console.log(
    "PASS 拆信、未知值、拖动与定位并列、四时段江景、盖章及 320px 工作区",
  );
} finally {
  await browser.close();
}
