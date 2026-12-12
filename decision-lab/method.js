const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const lang = $("#lang"),
  steps = [
    [
      [
        "选材料",
        "选择可发送的片段",
        "“参与从 0 到 1 的新产品，有机会独立负责。”",
        "虚构岗位说明 B · 保留原句。姓名、文件名、工资表与未勾选的条款不在这份演示输入中。",
      ],
      [
        "Select",
        "Choose the permitted excerpt",
        "“Join a new product from day one, with a chance to take ownership.”",
        "Fictional job description B. This example excludes names, file names, pay worksheets and unchecked terms.",
      ],
    ],
    [
      [
        "拆承诺",
        "先找出还不知道的事",
        "有机会 → 从什么时候开始？具体能决定什么？",
        "预置的候选问题。口头机会还没有变成承诺，不能直接写成已确认的职责。",
      ],
      [
        "Question",
        "Find the missing condition",
        "A chance → when, and with what authority?",
        "A scripted suggestion. Keep the opportunity separate from confirmed responsibilities.",
      ],
    ],
    [
      [
        "拦错误",
        "故意放入一次错误引用",
        "“入职就能独立带产品。”",
        "系统应拒绝。这句话没有出现在原文里，即使标注了正确的材料编号，也不能作为引文。",
      ],
      [
        "Reject",
        "Try an unsupported claim",
        "“You will own the product from your first day.”",
        "Reject this quote. Even a valid reference cannot justify words that never appear in the source.",
      ],
    ],
    [
      [
        "修正",
        "把推断标成假设",
        "假设前三个月就能独立决定新产品方向。",
        "本人可以丢弃或修改这条假设。校验器能比对引文，假设是否合理仍需个人判断。",
      ],
      [
        "Repair",
        "Label the assumption",
        "Suppose you own product direction in the first three months.",
        "Users can edit or discard this assumption. Exact quote matching does not establish whether an assumption is reasonable.",
      ],
    ],
    [
      [
        "核实",
        "把问题交给真正有答案的人",
        "“前三个月你会负责用户研究和需求方案，产品方向由我决定。”",
        "这段虚构答复属于 B。若独立负责是必要条件，B 目前不满足。仅当本人采纳，才更新比较。",
      ],
      [
        "Verify",
        "Ask the person who knows",
        "“For three months you will handle research and requirements. I will set direction.”",
        "This fictional reply belongs to B. If ownership is essential, B now fails that requirement. No change is committed before acceptance.",
      ],
    ],
    [
      [
        "行动",
        "留下一件能做的事",
        "“第四个月按哪些标准交接？能否写进试用期目标？”",
        "记录收件人、问题和什么答复会让你改主意。沟通草稿可编辑，产品不会代发消息。",
      ],
      [
        "Act",
        "Leave with a concrete action",
        "“How will we evaluate the handover in month four? Can we include that in my objectives?”",
        "Keep the recipient, question and switching condition. The message is editable and is never sent on your behalf.",
      ],
    ],
  ];
let en = new URLSearchParams(location.search).get("lang") === "en",
  index = 0,
  confirmed = false;
const copy = all("[data-en]");
for (const el of copy) el.dataset.zh = el.textContent;
function stage() {
  const text = steps[index][Number(en)];
  $("#step").textContent = "0" + (index + 1) + " / 06";
  $("#focus").textContent = text[1];
  $("#quote").textContent = text[2];
  $("#explain").textContent = text[3];
  $("#prev").disabled = index === 0;
  $("#next").disabled = index === steps.length - 1;
  all(".steps button").forEach((el, n) => {
    el.textContent = "0" + (n + 1) + "　" + steps[n][Number(en)][0];
    el.setAttribute("aria-pressed", n === index);
  });
}
steps.forEach((s, k) => {
  const b = document.createElement("button");
  b.onclick = () => {
    index = k;
    stage();
  };
  $(".steps").append(b);
});
function calculate() {
  const w = Number($("#weight").value),
    a = 0.9 * w + 0.4 * (100 - w),
    b = 0.6 * w + (confirmed ? 0.2 : 0.9) * (100 - w);
  $("#ratio").textContent = w + "%";
  $("#answer").setAttribute("aria-pressed", confirmed);
  all("meter").forEach((el, j) => {
    el.value = j ? b : a;
    el.nextElementSibling.textContent = el.value.toFixed(2);
  });
  $("#caption").textContent =
    (confirmed
      ? en
        ? "B’s ownership score falls to 20. "
        : "B 的负责范围降到 20 分。"
      : "") +
    (Math.abs(a - b) < 0.000001
      ? en
        ? "The two options tie."
        : "两个选择数学并列。"
      : (a > b ? "A" : "B") +
        (en ? " leads by " : " 领先 ") +
        Math.abs(a - b).toFixed(2) +
        (en ? " points." : " 分。"));
}
function render() {
  document.documentElement.lang = en ? "en" : "zh-CN";
  lang.textContent = en ? "中文" : "EN";
  copy.forEach((el) => (el.textContent = en ? el.dataset.en : el.dataset.zh));
  stage();
  calculate();
}
lang.onclick = () => {
  en = !en;
  render();
};
$("#prev").onclick = () => {
  index--;
  stage();
};
$("#next").onclick = () => {
  index++;
  stage();
};
$("#answer").onclick = () => {
  confirmed = !confirmed;
  calculate();
};
$("#weight").oninput = calculate;
$("#reset").onclick = () => {
  confirmed = false;
  $("#weight").value = 60;
  calculate();
};
$("#tie").onclick = () => {
  confirmed = false;
  $("#weight").value = 62.5;
  calculate();
};
for (const el of all("[data-image]"))
  el.onclick = () => {
    all("[data-image]").forEach((b) =>
      b.setAttribute("aria-pressed", b === el),
    );
    $("#demo").src = el.dataset.image;
    $("#demo").alt = el.textContent;
  };
render();
