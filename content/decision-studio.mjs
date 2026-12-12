// Keep entry choices as real links so they work before hydration.
const t = (zh, en) => `<span data-zh="${zh}" data-en="${en}">${zh}</span>`;
export function renderDecisionStudio() {
  const title = t("决策演练室", "Decision Studio");
  const arrow =
    '<svg aria-hidden="true" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.65"><path d="M3 11h15m-6-6 6 6-6 6"/></svg>';
  const notebook =
    '<svg class="book" aria-hidden="true" viewBox="0 0 30 30" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 7c-3-2-7-2.5-12-2v18q7-1 12 2 5-3 12-2V5q-7-1-12 2v18"/><path d="M20 4.5v9l1.9-2 1.9 2v-9" stroke="none" fill="#f2c482"/></svg>';
  const clip =
    '<svg class="clip" viewBox="0 0 25 57" aria-hidden="true"><path d="M3 14v-1C3-1 22 0 22 12v33c0 11-15 11-15 0V17c0-7 10-8 10 0v24" fill="none" stroke="#8e632b" stroke-width="3" stroke-linecap="round"/><path d="M3 14v-1C3-1 22 0 22 12v33c0 11-15 11-15 0V17c0-7 10-8 10 0v24" fill="none" stroke="#edc981" stroke-width="1.9" stroke-linecap="round"/></svg>';
  const sceneCards = ["A", "B"]
    .map(
      (letter, k) =>
        '<a class="option-card" href="/decision-lab/?case=offer&amp;pick=' +
        letter +
        '">' +
        clip +
        '<div class="document-title"><b>' +
        letter +
        "</b>" +
        (k
          ? t("新业务团队", "New product")
          : t("成熟业务团队", "Established product")) +
        "</div>" +
        '<div class="work-art" aria-hidden="true"></div>' +
        '<div class="offer-body"><strong>' +
        (k ? t("28.8", "288") : t("31.2", "312")) +
        "</strong><small>" +
        t("万 / 年", "k CNY / year") +
        "</small></div>" +
        '<div class="scope">' +
        (k
          ? t("新产品主导权待确认", "Product ownership unconfirmed")
          : t("会员模块的需求由你定", "Own the membership feature")) +
        "</div>" +
        '<div class="choose"><span>' +
        t("我倾向 ", "Choose ") +
        letter +
        "</span>" +
        arrow +
        "</div></a>",
    )
    .join("");
  const poster =
    '<article id="decision-studio" aria-labelledby="studio-question"><div class="cover-copy"><div class="identity">' +
    notebook +
    "<b>" +
    title +
    "</b><span>" +
    t("Decision Studio", "Career decisions") +
    "</span></div>" +
    '<h2 id="studio-question"><span class="zh-title">年薪相差 <em>2.4 万</em>，<br>你会接哪份 Offer？</span><span class="en-title">Two offers, <em>¥24,000</em> apart.<br>Which would you take?</span>' +
    "</h2>" +
    "<p>" +
    t(
      "先凭直觉选，再看主管的回信会不会让你改主意。",
      "Pick an offer. See if a reply from the manager changes your mind.",
    ) +
    "</p>" +
    '<div class="links"><a href="/decision-lab/?case=offer">' +
    t("体验案例", "Try a case") +
    arrow +
    '</a><a href="/decision-lab/?mode=personal">' +
    t("比较我的 Offer", "My offers") +
    ' ↗</a><a href="/decision-lab/method.html" class="zh-title">' +
    '设计过程 ↗</a><a href="/decision-lab/method.html?lang=en" class="en-title">Design process ↗</a></div>' +
    '<div class="caption"><svg aria-hidden="true" viewBox="0 0 20 20" stroke="currentColor" fill="none" stroke-width="1.5"><circle cx="10" cy="10" r="8"/><path d="M10 5v5l3 2"/></svg>' +
    t(
      "约 90 秒　·　虚构案例　·　固定年薪均为税前",
      "About 90 sec　·　Fictional case　·　Annual gross base pay",
    ) +
    "</div></div>" +
    '<div class="postcards">' +
    sceneCards +
    "</div></article>";
  return poster;
}
