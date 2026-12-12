import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE || "playwright"
);
const url = process.env.LAB_TEST_URL || "http://127.0.0.1:4195/decision-lab/";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const scratch = await mkdtemp(join(tmpdir(), "decision-browser-"));
try {
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 850 },
    acceptDownloads: true,
  });
  const page = await ctx.newPage(),
    errors = [],
    urls = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => urls.push(r.url()));
  const btn = (name) => page.getByRole("button", { name, exact: true }),
    label = (s) => page.getByLabel(s, { exact: true });
  const tap = async (name) => btn(name).click(),
    fill = async (name, text) => {
      await label(name).fill(text);
      await label(name).press("Tab");
    };
  page.setDefaultTimeout(7000);
  await page.goto(url);
  await page.getByRole("button", { name: /倾向 B/ }).click();
  await page.getByRole("button", { name: /是加分项/ }).click();
  await tap("打开未来主管的答复");
  await page.getByText("虚构答复", { exact: true }).waitFor();
  await tap("换个结果");
  await tap("采纳这条答复，过一天");
  await tap("再选一次");
  await tap("先核实");
  await tap("打开完整比较");
  await fill("直接输入占比（%）", "62.5");
  await page.getByRole("heading", { name: "当前评分并列" }).waitFor();
  await page.locator(".side").getByRole("button", { name: "平行生活" }).click();
  assert.equal(await page.locator(".scene").count(), 2);
  await tap("交换阅读顺序");
  console.log("PASS 演示答复、精确并列、双向场景");
  await tap("首页");
  await page.getByRole("button", { name: "开始我的选择" }).click();
  await fill("我面临的选择", "换城市还是留下？");
  await fill("眼下最想弄清的一件事", "试用期每周到岗几天？");

  const source = await ctx.newPage();
  await source.setContent(
    "<style>body{background:white;font:32px Arial;padding:30px}</style><p>试用期每周到岗三天</p><p>Office days: 3 per week.</p>",
  );
  const png = join(scratch, "offer.png");
  await source.screenshot({
    path: png,
    clip: { x: 0, y: 0, width: 640, height: 245 },
  });
  const imageData = (await readFile(png)).toString("base64");
  await source.setContent(
    '<style>body{font:22px Arial}section{break-after:page}img{width:460px}</style><section>Offer A: salary in USD, annual gross.</section><img src="data:image/png;base64,' +
      imageData +
      '">',
  );
  const pdf = join(scratch, "mixed.pdf");
  await source.pdf({ path: pdf, format: "A4" });
  await source.close();
  for (const file of [png, pdf]) {
    await page.locator(".materials input[type=file]").setInputFiles(file);
    await page
      .getByRole("button", { name: "确认选中页并释放原件" })
      .waitFor({ timeout: 120000 });
    const texts = await page
      .locator(".pageproof textarea")
      .evaluateAll((els) => els.map((el) => el.value));
    assert.ok(
      texts.some((t) => /office|days|week/i.test(t)),
      JSON.stringify(texts),
    );
    assert.ok(
      texts.some((t) => /到岗|试用期|每周/.test(t.replace(/\s/g, ""))),
      JSON.stringify(texts),
    );
    if (file === pdf) assert.ok(texts.some((t) => t.includes("annual gross")));
    await page.getByRole("button", { name: "确认选中页并释放原件" }).click();
  }
  assert.equal(
    urls.filter((s) => /^https?:/.test(s) && !s.startsWith(new URL(url).origin))
      .length,
    0,
  );
  console.log("PASS 截图 OCR、混合 PDF 逐页核对、材料留在本机");
  await page.setViewportSize({ width: 360, height: 800 });
  await page.screenshot({ path: join(scratch, "mobile.png") });
  await tap("先记下行动");
  await fill("向谁核实", "招聘经理");
  await tap("确认立场与行动");
  await tap("保存到本机以便回访");
  await page.waitForFunction(
    () =>
      location.hash.includes("personal/") &&
      document.body.textContent.includes("已保存"),
  );
  await page.reload();
  await tap("编辑手记");
  await label("具体要问什么或做什么").waitFor();
  assert.equal(
    await label("具体要问什么或做什么").inputValue(),
    "试用期每周到岗几天？",
  );
  await tap("放弃本次修改");
  await label("切换工具").selectOption("4");
  await label("核实结果或新增材料").fill("主管确认每周到岗三天。");
  await tap("预览这次变化");
  await label("得到答案后，我目前的立场").selectOption("先核实");
  await tap("确认新答案与立场");
  await page
    .getByText("主管确认每周到岗三天。", { exact: true })
    .first()
    .waitFor({ state: "attached" });
  await label("事后复盘").fill("这次询问帮助我定下通勤安排。");
  await tap("保存复盘");
  await page.evaluate(() => {
    document.documentElement.style.zoom = "2";
  });
  await page.keyboard.press("Tab");
  assert.equal(
    await page.evaluate(
      () =>
        document.body.scrollWidth <= document.documentElement.clientWidth + 1,
    ),
    true,
  );
  await page.evaluate(() => {
    document.documentElement.style.zoom = "1";
  });
  await tap("导出 / 备份");
  const dl = page.waitForEvent("download");
  await tap("下载含原文的 JSON");
  const backup = join(scratch, "backup.json");
  await (await dl).saveAs(backup);
  const data = JSON.parse(await readFile(backup, "utf8"));
  assert.ok(
    data.reviews.length === 1 &&
      data.history.length > 0 &&
      data.stance.actions[0].status === "已完成",
  );
  await tap("我的手记");
  await tap("删除");
  await tap("确认删除此决定");
  await page.getByRole("heading", { name: "还没有保存在本机的决定" }).waitFor();
  await page.locator(".records input[type=file]").setInputFiles(backup);
  await label("我面临的选择").waitFor();
  assert.equal(await label("我面临的选择").inputValue(), "换城市还是留下？");
  assert.deepEqual(errors, []);
  console.log(
    "PASS 360px 手机主路径、200% 重排、跳过练习、持久化刷新、回访、复盘、删除、备份恢复",
  );
} finally {
  await browser.close();
}
