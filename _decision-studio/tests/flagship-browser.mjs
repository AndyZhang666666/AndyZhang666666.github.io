import assert from "node:assert/strict";
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE || "playwright"
);
const browser = await chromium.launch({ channel: "chrome", headless: true });
const url = process.env.LAB_TEST_URL || "http://127.0.0.1:4195/decision-lab/";
const errors = [];
async function session(width) {
  const page = await browser.newPage({ viewport: { width, height: 810 } });
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(4500);
  await page.goto(url);
  const button = (name) =>
    page.getByRole("button", { name, exact: typeof name === "string" });
  const tap = (name) => button(name).first().click();
  const label = (name) => page.getByLabel(name, { exact: true });
  const fill = async (name, text) => {
    const field = label(name).first();
    await field.fill(text);
    await field.press("Tab");
  };
  const nav = async (name) => {
    if (await label("切换工具").isVisible())
      await label("切换工具").selectOption({ label: name });
    else
      await page
        .locator(".side")
        .getByRole("button", { name, exact: true })
        .click();
  };
  const check = async (stage) => {
    await page.evaluate(() => document.fonts.ready);
    const [content, viewport] = await page.evaluate(() => [
      document.documentElement.scrollWidth,
      innerWidth,
    ]);
    assert.ok(
      content <= viewport + 1,
      stage + " 页面过宽 " + content + " / " + viewport,
    );
  };
  return { page, tap, button, label, fill, nav, check };
}
try {
  const { page, tap, button, label, fill, nav, check } = await session(390);
  await tap("开始我的选择");
  await fill("我面临的选择", "换工作还是留任");
  await tap("加入第三个选项");
  await fill("选项 C", "留任");
  await check("加入第三方案");
  await nav("收入与时间");
  async function offer(monthly) {
    await label("金额币种").selectOption("CNY");
    await fill("税前月薪", monthly);
    await fill("保证发薪月数", "12");
    await fill("每月固定津贴", "0");
  }
  await offer("26000");
  await page.locator(".ds-picker button").nth(1).click();
  await offer("24000");
  assert.match(await page.locator(".ds-parity").innerText(), /26,000 CNY/);
  await tap("采用试算");
  await tap("将持平月薪代入试算");
  assert.equal(await label("税前月薪").inputValue(), "26000");
  await check("持平试算");
  await tap("恢复原值");
  assert.equal(await label("税前月薪").inputValue(), "24000");
  await tap("将持平月薪代入试算");
  await tap("采用试算");
  await nav("偏好比较");
  assert.equal(await page.locator(".ds-score .ds-stripe").count(), 3);
  await label("查看哪两个方案").selectOption("12");
  await check("三方案偏好");
  await nav("收入与时间");
  await page.locator(".ds-picker button").nth(1).click();
  assert.equal(await label("税前月薪").inputValue(), "26000");
  console.log("PASS 个人三方案，持平月薪恢复、采用与重新进入");
  await nav("平行生活");
  await label("并排预演").selectOption("2");
  await tap("一年");
  await tap("交换阅读顺序");
  const rule = "每周三天居家办公";
  await fill("我想保留的条件", rule);
  await tap("设为底线");
  await page.getByText(/已加入「每周三天居家办公/).waitFor();
  await check("平行生活");
  await nav("偏好比较");
  assert.ok((await page.locator(".ds-gaps").innerText()).includes(rule));
  await nav("挑战我的选择");
  await label("我想检验").selectOption({ label: "留任" });
  const ask = "下季度能写入正式排班吗？";
  await fill("我的理由或要问的问题", ask);
  await check("挑战");
  await tap("加入行动");
  await label("具体要问什么或做什么").first().waitFor();
  const values = await label("具体要问什么或做什么").evaluateAll((inputs) =>
    inputs.map((x) => x.value),
  );
  const which = values.indexOf(ask);
  assert.notEqual(which, -1, JSON.stringify(values));
  assert.equal(
    await label("关联选项").nth(which).locator("option:checked").innerText(),
    "留任",
  );
  await check("行动手记");
  console.log(
    "PASS 平行生活底线、挑战提问及关联方案进入手记，390px 无页面横向溢出",
  );
  await page.close();
  const cases = [
    ["两份 Offer", "换个结果"],
    ["留任或跳槽", "收到的答复"],
    ["跨城工作", "仍不明确"],
  ];
  for (const [name, branch] of cases) {
    const ui = await session(name === "两份 Offer" ? 1280 : 360);
    await ui.tap(name);
    await ui.check("首页 " + name);
    await ui.tap(/^倾向 B/);
    await ui.tap(/是加分项/);
    await ui.tap(/^打开.*的答复/);
    await ui.tap(branch);
    await ui.check(name + " 分支");
    await ui.tap("采纳这条答复，过一天");
    await ui.tap("要核实");
    await ui.check(name + " 预演");
    await ui.tap("再选一次");
    await ui.tap("先核实");
    const question = await ui.page.locator(".letter p").last().innerText();
    assert.ok(question.includes("？"));
    await ui.tap("编辑并确认手记");
    assert.equal(
      await ui.label("具体要问什么或做什么").first().inputValue(),
      question,
    );
    await ui.check(name + " 手记");
    if (name === "两份 Offer") {
      await ui.nav("偏好比较");
      await ui.fill("直接输入占比（%）", "62.5");
      await ui.page.getByRole("heading", { name: "当前评分并列" }).waitFor();
      assert.match(
        await ui.page.locator(".ds-chart").innerText(),
        /62% 至 63%/,
      );
      await ui.tap("恢复原值");
      assert.equal(await ui.label("直接输入占比（%）").inputValue(), "60");
    }
    console.log("PASS", name, branch, "到行动手记");
    await ui.page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
