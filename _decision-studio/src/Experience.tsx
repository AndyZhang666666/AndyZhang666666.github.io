import { useId, useState } from "react";
import {
  ArrowLeftRight,
  ArrowRight,
  Plus,
  BookOpen,
  BookOpenText,
  BadgeCheck,
  MessagesSquare,
  Umbrella,
  Compass,
  PenLine,
} from "lucide-react";
import { AI, type Update } from "./AI";
import {
  compute,
  sceneKey,
  edit,
  criterion,
  uid,
  type Doc,
  type Option,
} from "./domain";
import { Field, Choice, Code, Section } from "./common";
import "./daylight.css";
type Props = {
  d: Doc;
  update: Update;
  onAsk: (optionId: string, target: string, question: string) => void;
};
function remember(update: Update, key: string, value: string) {
  update((doc) => ({
    ...doc,
    answers: { ...doc.answers, [key]: value.slice(0, 1000) },
  }));
}
const periods = ["第一周", "三个月", "一年", "三年"];
const moments = [
  ["08:30", "出发"],
  ["10:00", "开会"],
  ["15:00", "推进"],
  ["19:30", "下班后"],
] as const;

// Keep the river, bridge and changing light within the mobile centre crop.
export function DaySky({
  phase,
  className = "",
}: {
  phase: number;
  className?: string;
}) {
  const id = "day" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const light = [
    [351, 42],
    [401, 24],
    [477, 30],
    [519, 36],
  ][phase] ?? [351, 42];
  return (
    <div
      className={"day-sky " + className}
      data-phase={phase}
      aria-hidden="true"
    >
      <div className="day-tint day-blue" />
      <div className="day-tint day-gold" />
      <div className="day-tint day-night" />
      <svg
        viewBox="0 0 860 116"
        preserveAspectRatio="xMidYMax slice"
        width="100%"
        height="100%"
        focusable="false"
      >
        <defs>
          <pattern
            id={id + "panes"}
            width="6"
            height="5"
            patternUnits="userSpaceOnUse"
          >
            <path d="M1 1h3v2H1z" fill="#fffbd7" opacity=".38" />
          </pattern>
          <pattern
            id={id + "lights"}
            width="18"
            height="20"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M1 1h3v2H1zm12 5h3v2h-3zM7 11h3v2H7zm6 0h3v2h-3zM1 16h3v2H1z"
              fill="#ffc679"
            />
          </pattern>
          <pattern
            id={id + "track"}
            width="69"
            height="28"
            patternUnits="userSpaceOnUse"
            y="88"
          >
            <path d="M0 0H69V3Q39 4 38 18V28H31V18Q29 3 0 3Z" fill="#294952" />
            <path d="M0 0H69" stroke="#c3b494" strokeWidth="2" />
          </pattern>
          <g id={id + "lamp"}>
            <path
              d="M0 88V65m-3 3h9m-6 3 5-3"
              fill="none"
              stroke="#315764"
              strokeWidth=".9"
            />
          </g>
          <g id={id + "coach"}>
            <rect width="43" height="9" fill="#fff8de" y="76" rx="1" />
            <path d="M1 78h41v4H1z" fill="#234757" />
            <path d="M1 83h41" stroke="#cf7036" />
            <path
              d="M5 78h1v4H5zm9 0h1v4h-1zm9 0h1v4h-1zm9 0h1v4h-1z"
              fill="#fff8de"
            />
            <path d="M7 86h5m18 0h5" stroke="#243c46" strokeWidth="2" />
          </g>
          <g id={id + "tree"}>
            <path d="M-7 0Q-15 -17 -9 -21Q-10 -36 -4 -34Q3 -46 6 -29Q15 -22 10 -11Q14 -4 7 1Z" />
            <path
              d="M0 -29v30M-7 -19l7 11 5-13"
              stroke="#afc2a4"
              strokeWidth=".8"
              fill="none"
              opacity=".52"
            />
          </g>
          <path
            id={id + "windows"}
            d="M76 28h36v67H76zm60 21h19v48h-19zm70-16h33v65h-33zm42 24h23v38h-23zm41-18h19v58h-19zm34 24h13v34h-13zm202 1h17v33h-17zm24-17h23v50h-23zm34-16h18v66h-18zm62 15h30v51h-30zm51-19h24v70h-24zm48 25h46v45h-46zm62-17h33v62h-33z"
          />
          <radialGradient id={id + "halo"}>
            <stop stopColor="#fff6bd" stopOpacity=".96" />
            <stop offset="1" stopColor="#fff4cb" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g
          className="day-orbit"
          style={{
            transform: "translate(" + light[0] + "px, " + light[1] + "px)",
          }}
        >
          <circle r="68" fill={"url(#" + id + "halo)"} className="day-halo" />
          <g className="day-sun">
            <circle r="23" fill="none" stroke="#fff9c6" strokeWidth=".8" />
            <circle r="15" fill="#fff8ce" stroke="#fffeea" strokeWidth="2.5" />
          </g>
          <path
            className="day-moon"
            d="M5-13A14 14 0 1 0 14 6A13 13 0 0 1 5-13"
            fill="#fff4cd"
          />
        </g>
        <g className="day-stars" fill="#fff3bd">
          {[
            52, 131, 154, 251, 306, 356, 369, 425, 478, 532, 560, 612, 645, 703,
            734, 805,
          ].map((x, j) => (
            <path
              key={x}
              transform={
                "translate(" +
                x +
                " " +
                (9 + ((j * 13) % 33)) +
                ") scale(" +
                (j % 3 === 1 ? 1 : 0.4) +
                ")"
              }
              d="M0-4 1-1 4 0 1 1 0 4-1 1-4 0-1-1Z"
            />
          ))}
        </g>
        <g fill="#fffbe7" className="day-clouds">
          <path d="M-40 38Q24 37 37 30T89 25Q111 12 128 16Q151 23 185 19L120 28Q114 31 94 32L171 34L82 38L46 37ZM193 26Q233 27 237 22Q256 20 270 17L265 22L307 21Q279 26 235 26Z" />
          <path d="M297 52Q345 49 357 45Q366 39 394 43L416 42L393 46L458 47Q417 52 380 50ZM538 22L576 16Q594 7 622 14L663 13Q622 21 586 19ZM662 30Q711 20 728 24L772 14L843 18L782 24L886 27L744 33Z" />
        </g>
        <g
          fill="none"
          stroke="#355559"
          strokeWidth="1.2"
          strokeLinecap="round"
          className="day-birds"
        >
          <path d="M422 30q5-2 8 2 3-6 10-5m7-7q3-1 5 2 3-4 6-4m0 14q4-1 6 1 2-3 5-3" />
        </g>
        <path
          fill="#698990"
          opacity=".44"
          d="M0 39 110 56 217 48 253 54 273 47 302 55 327 49 353 51 368 59 395 58 439 69 478 54 503 55 520 50 555 56 605 49 668 39 860 63V104H0Z"
        />
        <path
          fill="#476f7b"
          opacity=".4"
          d="M0 65 251 57 319 66 346 63 399 74 434 73 469 65 496 65 552 54 583 62 744 45 860 69V99H0Z"
        />
        <path
          className="day-far"
          d="M0 53h39V34h19v40h52V22h15v44h46V38h24v30h28V51h17v32h26V26h15v49h40V51h12v25h21V60h9v23h18v-12h17v24h66v-26h10v8h9V60h10v14h14V44h11v35h23V58h30V36h21v26h11V50h9v27h8V19h15v51h60V38h16v33h14V26h22v47h28V39h22v35h50V27h28v90H0Z"
        />
        <g className="day-near">
          <path d="M0 24h25v34h30v26h17V25h6v-6h27v6h9v41h19V46h25v32h20V60h26V31l37-10v52h5V54h28v28h12V37h6v-7h12v7h7v37h9V61h18v30h19v13H0ZM506 96V71h17V61h23V43h29v27h6V29h4v-6h14v6h6v25h25v19h13V43h35v23h15V24l10-9h20v54h18V49h52v16h11V32h39v23h17v47H506Z" />
          <path
            d="M96 21V9m201 23V17m295 7V12m117 6V8"
            stroke="currentColor"
            strokeWidth="1"
          />
        </g>
        <use href={"#" + id + "windows"} fill={"url(#" + id + "panes)"} />
        <use
          href={"#" + id + "windows"}
          fill={"url(#" + id + "lights)"}
          className="day-lamps"
        />
        <path d="M0 93H860V116H0Z" fill="#598792" />
        <path
          d="M0 93H860M270 98h202m15 0h75m-221 3h72m-28 3h96m20 3h68m-243-1h56m-36 6h80m32-3h38m-50 5h88"
          stroke="#ffefc1"
          opacity=".62"
        />
        <path
          d="M0 77 47 62 116 75 146 71 179 85 214 77 271 85 320 103 361 109 339 116H0ZM860 65 738 75 714 69 612 85 532 92 472 110 512 116H860Z"
          fill="#315756"
        />
        <path
          d="M0 68q43 7 86 0t86 0 86 0 86 0 86 0 86 0 86 0 86 0 86 0 86 0"
          opacity=".7"
          fill="none"
          stroke="#3b5052"
          strokeWidth=".7"
        />
        {[0, 86, 172, 258, 344, 430, 516, 602, 688, 774].map((x) => (
          <use key={x} x={x} href={"#" + id + "lamp"} />
        ))}
        <g key={phase} className="day-train">
          <path
            d="M345 85q7-9 15-9h5v9Zm211 0q-7-9-15-9h-5v9Z"
            fill="#fff6d4"
          />
          <path d="M353 80l4-2h9v3h-13zm193 0-4-2h-9v3h13z" fill="#294952" />
          {[363, 407, 451, 495].map((x) => (
            <use key={x} x={x} href={"#" + id + "coach"} />
          ))}
        </g>
        <path d="M0 86H860V116H0Z" fill={"url(#" + id + "track)"} />
        <path d="M0 87H860" stroke="#183a44" strokeWidth="2" />
        <g fill="#1f4242">
          <path d="M0 60 79 71 125 94 216 92 319 116H0ZM860 48 778 79 715 87 670 104 608 96 525 116H860Z" />
          {[
            12, 37, 65, 87, 101, 126, 141, 168, 198, 224, 244, 265, 284, 590,
            606, 627, 642, 663, 682, 702, 734, 758, 781, 808, 831, 851,
          ].map((x, k) => (
            <use
              key={x}
              href={"#" + id + "tree"}
              transform={
                "translate(" +
                x +
                " " +
                (110 - ((k * 17) % 12)) +
                ") scale(" +
                (0.45 +
                  ((k * 19) % 11) / 10 +
                  Math.max(0, 105 - Math.min(x, 860 - x)) * 0.013) +
                ")"
              }
            />
          ))}
        </g>
      </svg>
    </div>
  );
}
const prompts = [
  [
    "试走一遍去公司的路线。最不确定的是哪一段？",
    "直属主管介绍了合作对象。谁会帮你熟悉工作？",
    "接到第一项任务时，怎样判断做得够好？",
    "回到家，你想向朋友介绍这份工作的哪一面？",
  ],
  [
    "今天的通勤节奏还能接受吗？",
    "例会上出现了分歧。你有多少决定权？",
    "交付时间和资源冲突时，你可以找谁？",
    "今天还有多少精力留给自己？",
  ],
  [
    "一年后，你还想按这样的频率去公司吗？",
    "年度回顾时，你能独立汇报哪一项成果？",
    "再争取一个项目时，哪项能力最有说服力？",
    "这一年的收入和时间，支撑了哪些生活计划？",
  ],
  [
    "三年后，你和家人还愿意住在这里吗？",
    "如果换了一位主管，哪些资源仍属于你？",
    "向下一家公司介绍自己时，能带走哪种经验？",
    "如果重新选择，你最想换回哪段时间？",
  ],
];
function dayContext(o: Option, k: number) {
  const c = o.career;
  if (k === 0 && c?.commute != null)
    return (
      "单程 " +
      c.commute +
      " 分钟" +
      (c.days != null ? "，每周到岗 " + c.days + " 天" : "")
    );
  if (k === 1) return c?.responsibility || "";
  if (k === 2) return o.detail;
  if (k === 3 && c?.hours != null) return "每天工作 " + c.hours + " 小时";
  return "";
}
function stableKey(parts: string[]) {
  const text = JSON.stringify(parts);
  let n = 2166136261;
  for (let j = 0; j < text.length; j++)
    n = Math.imul(n ^ text.charCodeAt(j), 16777619);
  return "scene/" + (n >>> 0).toString(36);
}
export function ExperienceView({
  d,
  update,
  onAsk,
  onSkip,
}: Props & { onSkip?: () => void }) {
  const [which, choose] = useState(0),
    [flip, turn] = useState(false),
    [p, setP] = useState(1),
    [moment, setMoment] = useState(0),
    [wholeDay, setWholeDay] = useState(false),
    [changed, setChanged] = useState("");
  const i = d.input,
    idx = [
      [0, 1],
      [0, 2],
      [1, 2],
    ][i.options.length === 2 ? 0 : which],
    pair = idx.map((j) => i.options[j].id);
  const key = sceneKey(i, pair),
    exp = d.experiences.filter((e) => e.key === key).at(-1),
    stale =
      !exp &&
      d.experiences.some((e) => pair.every((id) => e.pair.includes(id)));
  const sorted = flip ? idx.slice().reverse() : idx;
  const qs = exp?.questions ?? [
    "如果只能保留一项优势，你愿意牺牲「" + i.criteria[0].label + "」吗？",
    "为了「" + i.criteria[1].label + "」，你能接受短期的不确定性吗？",
    "如果暂时得不到关键答复，你能推迟决定吗？",
  ];
  const k0 = stableKey([...pair].sort()),
    notes = k0 + "/" + p;
  const written = moments.map((_, k) =>
    pair.some((id) => d.answers[notes + "/" + id + "/" + k]?.trim()),
  );
  function selectMoment(k: number) {
    setMoment(k);
    setWholeDay(false);
  }
  function adopt(id: string, hard: boolean) {
    const text = d.answers[notes + "/" + id + "/text"]?.trim();
    if (!text) return;
    update((doc) =>
      edit(
        doc,
        (x) => {
          if (hard)
            x.hard.push({
              id: uid(),
              label: text,
              states: Object.fromEntries(x.options.map((o) => [o.id, "未知"])),
            });
          else x.criteria.push(criterion(text, x.options));
        },
        "从平行生活加入" + (hard ? "底线" : "偏好"),
      ),
    );
    setChanged(
      "已加入「" +
        text +
        "」。请到偏好比较确认" +
        (hard ? "各选项是否满足。" : "尺度与权重。"),
    );
  }
  return (
    <div className="life">
      <div className="heading day-heading">
        <div className="line">
          <h2>平行生活</h2>
          {onSkip && (
            <button className="textbutton" onClick={onSkip}>
              跳过练习，直接记下行动 <ArrowRight />
            </button>
          )}
        </div>
        <p>把同一天过两次。选个时刻，写下让你犹豫的地方。</p>
      </div>
      {i.options.length === 3 && (
        <Choice
          label="并排预演"
          value={String(which)}
          items={[
            [0, 1],
            [0, 2],
            [1, 2],
          ].map(([a, b], k) => [
            String(k),
            i.options[a].name + " 与 " + i.options[b].name,
          ])}
          onChange={(v) => choose(Number(v))}
        />
      )}
      {stale && (
        <p className="notice">
          选项或材料已变化。旧场景留在历史里，下面按当前资料重新提问。
        </p>
      )}
      <div className="line day-tools">
        <div className="branch periods" role="group" aria-label="预演多久以后">
          {periods.map((name, k) => (
            <button key={name} aria-pressed={k === p} onClick={() => setP(k)}>
              {name}
            </button>
          ))}
        </div>
        <button
          className="textbutton day-flip"
          aria-label="交换阅读顺序"
          onClick={() => turn(!flip)}
        >
          <ArrowLeftRight />
          <span>交换阅读顺序</span>
        </button>
      </div>
      <div className="day-clock">
        <DaySky phase={moment} />
        <div className="day-scale" role="group" aria-label="选择一天中的时刻">
          <span
            className="day-needle"
            style={{
              transform: "translateX(" + moment * 100 + "%)",
              opacity: wholeDay ? 0 : 1,
            }}
            aria-hidden="true"
          />
          {moments.map(([time, name], k) => (
            <button
              key={time}
              aria-label={time + " · " + name}
              aria-description={written[k] ? "有记录" : undefined}
              aria-pressed={!wholeDay && moment === k}
              onClick={() => selectMoment(k)}
              onKeyDown={(e) => {
                const jump = ["ArrowLeft", "ArrowRight", "Home", "End"].indexOf(
                  e.key,
                );
                if (jump < 0 || e.metaKey || e.altKey || e.ctrlKey) return;
                e.preventDefault();
                const next = [(k + 3) % 4, (k + 1) % 4, 0, 3][jump];
                e.currentTarget.parentElement
                  ?.querySelectorAll("button")
                  [next]?.focus();
                selectMoment(next);
              }}
            >
              <time>{time}</time>
              <span>
                {name}
                {written[k] && <PenLine aria-hidden="true" />}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="line day-counter">
        <span className="day-sr" aria-live="polite" aria-atomic="true">
          {periods[p]}，
          {wholeDay
            ? "全天"
            : moments[moment].join("，") + "，" + prompts[p][moment]}
          ，{sorted.map((j) => i.options[j].name).join("、")}
        </span>
        <small>
          <PenLine /> 已记录 {written.filter(Boolean).length} / {moments.length}{" "}
          个时刻
        </small>
        <button
          className="textbutton"
          aria-expanded={wholeDay}
          onClick={() => setWholeDay(!wholeDay)}
        >
          {wholeDay ? <BookOpenText /> : <BookOpen />}
          {wholeDay ? "只看一个时刻" : "展开全天"}
        </button>
      </div>
      {moments.map(
        ([time, name], k) =>
          (wholeDay || moment === k) && (
            <div key={time} className="slot day-slot">
              <div className="day-query" key={p}>
                <small>{wholeDay && time + " · " + name + " · "}情境假设</small>
                <h4>{prompts[p][k]}</h4>
              </div>
              <div className="twocol">
                {sorted.map((j) => {
                  const o = i.options[j],
                    id = notes + "/" + o.id + "/" + k,
                    content = dayContext(o, k);
                  return (
                    <div
                      className={"day-note tone" + j}
                      key={id + Number(flip)}
                    >
                      <h3>
                        <Code n={j} />
                        {o.name}
                      </h3>
                      <small>{content ? "填写的情况" : "暂无对应信息"}</small>
                      <div className="context">
                        {content || "可以按自己的情况补充"}
                      </div>
                      <Field
                        area
                        label={"ABC"[j] + " · " + name}
                        placeholder="设想一下当时的感受…"
                        value={d.answers[id] || ""}
                        onSave={(v) => remember(update, id, v)}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          ),
      )}
      {exp && p === 1 && (
        <>
          <h3 className="rule">三个月后的对照</h3>
          <p className="hint">
            {exp.runSource === "live"
              ? "真实模型运行"
              : exp.runSource === "fixture"
                ? "测试模型输出"
                : exp.model
                  ? "已保存的模型场景"
                  : "预置演示"}{" "}
            {exp.model} {exp.promptVersion}
          </p>
          <div className="twocol">
            {sorted.map((j) => (
              <article className={"scene entry tone" + j} key={j}>
                <h3>
                  <Code n={j} />
                  {i.options[j].name}
                </h3>
                {exp.scenes
                  .find((s) => s.optionId === i.options[j].id)!
                  .parts.map((s, k) => (
                    <div key={k}>
                      <small>
                        {
                          [
                            "已知或设想的日常",
                            "值得期待的变化",
                            "可能的代价",
                            "能提前做的事",
                          ][k]
                        }
                      </small>
                      <p>{s.text}</p>
                      {s.kind === "假设" && (
                        <details className="revision-note">
                          <summary>换一个假设</summary>
                          <Field
                            label="我的设想"
                            area
                            placeholder="把这个片段换成自己的版本"
                            value={
                              d.answers[
                                stableKey([exp.source, i.options[j].id, s.text])
                              ] || ""
                            }
                            onSave={(v) =>
                              remember(
                                update,
                                stableKey([
                                  exp.source,
                                  i.options[j].id,
                                  s.text,
                                ]),
                                v,
                              )
                            }
                          />
                          <small>只改这段设想，不修改依据或评分。</small>
                        </details>
                      )}
                      {s.kind === "假设" &&
                        d.answers[
                          stableKey([exp.source, i.options[j].id, s.text])
                        ] && (
                          <p className="notice">
                            我的设想 ·{" "}
                            {
                              d.answers[
                                stableKey([exp.source, i.options[j].id, s.text])
                              ]
                            }
                          </p>
                        )}
                      <details>
                        <summary>{s.kind} · 查看依据</summary>
                        {s.basisIds.map((id) => {
                          const f = i.facts.find((f) => f.id === id);
                          return (
                            <p key={id}>
                              {f?.source} · {f?.text}
                            </p>
                          );
                        })}
                      </details>
                    </div>
                  ))}
              </article>
            ))}
          </div>
        </>
      )}
      <h3 className="rule">哪些代价会改变选择？</h3>
      {qs.map((q) => {
        const key = stableKey([k0, q]);
        return (
          <Choice
            key={key}
            label={q}
            value={d.answers[key] || ""}
            onChange={(v) => remember(update, key, v)}
            items={[
              "",
              "愿意",
              "不愿意",
              "取决于条件",
              "暂时说不清",
              "跳过",
            ].map((v) => [v, v || "选一个回答"])}
          />
        );
      })}
      {qs.some((q) =>
        ["不愿意", "取决于条件"].includes(d.answers[stableKey([k0, q])]),
      ) && (
        <p className="notice">
          你对一些代价有保留。现在占比最高的是「
          {[...i.criteria].sort((a, b) => b.weight - a.weight)[0].label}
          」。如果有被低估的条件，可以写下来，确认后再加入比较。
        </p>
      )}
      <div className="twocol">
        {sorted.map((j) => {
          const o = i.options[j],
            id = notes + "/" + o.id,
            txt = d.answers[id + "/text"]?.trim();
          return (
            <article className={"entry day-verdict tone" + j} key={j}>
              <h3>
                <Code n={j} />
                {o.name}
              </h3>
              <div className="buttons">
                {["接受", "介意", "要核实"].map((v) => (
                  <button
                    key={v}
                    aria-pressed={d.answers[id] === v}
                    onClick={() => remember(update, id, v)}
                  >
                    {v}
                  </button>
                ))}
              </div>
              <Field
                label="我想保留的条件"
                value={txt || ""}
                onSave={(v) => remember(update, id + "/text", v)}
                placeholder="例如，每周至少两天在家办公"
              />
              <div className="buttons">
                <button
                  disabled={
                    !txt ||
                    i.hard.length >= 50 ||
                    i.hard.some((h) => h.label === txt)
                  }
                  onClick={() => adopt(o.id, true)}
                >
                  设为底线
                </button>
                <button
                  disabled={
                    !txt ||
                    i.criteria.length >= 8 ||
                    i.criteria.some((c) => c.label === txt)
                  }
                  onClick={() => adopt(o.id, false)}
                >
                  加入偏好
                </button>
                <button
                  onClick={() =>
                    onAsk(
                      o.id,
                      "doubt",
                      txt
                        ? ("能否确认" + txt + "？").slice(0, 1000)
                        : i.doubt || "能否介绍一次真实的工作日安排？",
                    )
                  }
                >
                  加入行动 <ArrowRight />
                </button>
              </div>
            </article>
          );
        })}
      </div>
      <p role="status">{changed}</p>
      <AI d={d} pair={pair} update={update} task="experience" />
    </div>
  );
}
export function Challenge({ d, update, onAsk }: Props) {
  const i = d.input,
    known =
      d.draft?.choice ||
      d.stance?.choice ||
      d.answers.final ||
      d.answers.initial;
  const [selected, set] = useState(
    i.options.some((o) => o.id === known) ? known : i.options[0].id,
  );
  const o = i.options.find((o) => o.id === selected)!,
    facts = i.facts.filter(
      (f) =>
        f.confirmed &&
        (!f.option || f.option === o.id) &&
        !["假设", "未知"].includes(f.kind),
    );
  let rows: ReturnType<typeof compute>["rows"] = [];
  try {
    rows = compute(i).rows;
  } catch {}
  const row = rows.find((r) => r.id === selected),
    strong = row?.parts
      .filter((p) => p.known && p.weight > 0)
      .sort((a, b) => b.low * b.weight - a.low * a.weight)[0];
  const other = rows
    .filter((r) => r.id !== selected && r.status !== "不满足")
    .flatMap((r) =>
      r.parts.map((p, k) => ({
        r,
        p,
        gain: (p.low - (row?.parts[k].high || 0)) * p.weight,
      })),
    )
    .sort((a, b) => b.gain - a.gain)[0];
  const hard = i.hard.find((h) => h.states[o.id] !== "通过"),
    unknown = row?.parts
      .filter((p) => !p.known)
      .sort((a, b) => b.impact - a.impact)[0];
  const tests = [
    [
      "支持它的最好理由",
      strong
        ? "按你填的偏好，贡献最大的是「" +
          strong.label +
          "」。如果这项优势减半，还会选它吗？"
        : "如果只能用一条已核实的事实说服自己，你会选哪一条？",
      strong?.id,
    ],
    [
      "替另一个选择说话",
      other && other.gain > 0
        ? other.r.name +
          " 在「" +
          other.p.label +
          "」更合期待。放弃这项优势，你打算怎么补回来？"
        : "如果决定不选" + o.name + "，你最想保住另一个选项的哪项优势？",
      other?.p.id,
    ],
    [
      "先想象一次失败",
      hard
        ? "「" + hard.label + "」还未通过。如果一直无法满足，有什么退路？"
        : unknown
          ? "假如「" +
            unknown.label +
            "」只达到预期下限，三个月后你会因为什么后悔？"
          : "假设三个月后想离开，最早的信号是什么？",
      hard?.id || unknown?.id,
    ],
    [
      "什么能让你改主意",
      i.doubt || "哪一条新证据足以推翻你现在的判断？",
      "doubt",
    ],
  ];
  return (
    <div className="day-debate">
      <div className="heading">
        <h2>挑战我的选择</h2>
        <p>
          选一个想法来检验。这里的反问根据现有材料和你的评分整理，不改变手记。
        </p>
      </div>
      <Choice
        label="我想检验"
        value={selected}
        items={i.options.map((o) => [o.id, o.name])}
        onChange={set}
      />
      <Section title={"查看相关材料 · " + facts.length}>
        {facts.length ? (
          facts.map((f) => (
            <p key={f.id}>
              {f.source} · {f.text}
            </p>
          ))
        ) : (
          <p>还没有确认过的材料。</p>
        )}
      </Section>
      {tests.map(([title, text, target], k) => {
        const id = stableKey([o.id, String(k), text!]);
        const Mark = [BadgeCheck, MessagesSquare, Umbrella, Compass][k];
        return (
          <div className="entry argument" key={id} data-noted={!!d.answers[id]}>
            <small>
              <Mark aria-hidden="true" /> <b>0{k + 1}</b>
              {title}
            </small>
            <h3>{text}</h3>
            <div className="buttons">
              {["值得考虑", "我不同意", "需要核实"].map((x) => (
                <button
                  key={x}
                  aria-pressed={d.answers[id] === x}
                  onClick={() => remember(update, id, x)}
                >
                  {x}
                </button>
              ))}
            </div>
            <Field
              label="我的理由或要问的问题"
              value={d.answers[id + "/note"] || ""}
              onSave={(v) => remember(update, id + "/note", v)}
            />
            <button
              className="textbutton"
              onClick={() =>
                onAsk(o.id, target || "doubt", d.answers[id + "/note"] || text!)
              }
            >
              <Plus />
              加入行动
            </button>
          </div>
        );
      })}
      <AI
        d={d}
        task="challenge"
        update={update}
        position={o.name}
        onAsk={onAsk}
      />
    </div>
  );
}
