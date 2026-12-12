import { StudioFilm } from "./Studio";
import { Vignette, Sealed, Postmark } from "./Post";
import { useState } from "react";
import {
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  Mail,
  CircleHelp,
  CircleCheck,
  BriefcaseBusiness,
  Building2,
  MapPin,
  RotateCcw,
  NotepadText,
  Scale,
  CornerDownRight,
  BookOpen,
  Clock3,
  PenLine,
  ChevronRight,
  Compass,
  Users,
  Workflow,
} from "lucide-react";
import { cases, branches, modes, applyReply } from "./cases";
import { compute, type Doc } from "./domain";
import { Code } from "./common";
import type { Update } from "./AI";

export function Home({
  n,
  select,
  pick,
  personal,
  resume,
}: {
  n: number;
  select: (n: number) => void;
  pick: (k: number) => void;
  personal: () => void;
  resume?: () => void;
}) {
  const c = cases[n],
    parts = c.title.split(c.mark);
  return (
    <main className="home" id="main">
      <div
        className="case-nav glide"
        data-current={n}
        aria-label="选择演练案例"
      >
        {cases.map((x, j) => {
          const Icon = [BriefcaseBusiness, Building2, MapPin][j];
          return (
            <button
              key={x.slug}
              aria-pressed={n === j}
              onClick={() => select(j)}
            >
              <Icon />
              {x.short}
            </button>
          );
        })}
      </div>
      <div className="hero workday" data-case={c.slug} key={c.slug}>
        <h1>
          {parts[0]}
          <em>{c.mark}</em>
          {parts[1].split("，")[0]}，<br className="mobile-br" />
          {parts[1].split("，")[1]}
        </h1>
        <p>{c.lead}</p>
        <div className="papers">
          {c.names.map((name, j) => (
            <button
              className={"sheet tone" + j}
              key={name}
              onClick={() => pick(j)}
              aria-label={"倾向 " + "AB"[j] + "，" + name}
            >
              <span className="clip-wire" aria-hidden="true" />
              <span className="art-window" aria-hidden="true" />
              <span className="offer-detail">
                <span className="offer-head">
                  <Code n={j} />
                  {name}
                </span>
                <span className="payline">
                  <span className="money">
                    <strong>{((c.salaries[j] * 12) / 10000).toFixed(1)}</strong>{" "}
                    万 / 年
                  </span>
                  <span className="gross">
                    税前固定 · {(c.salaries[j] / 10000).toFixed(1)} 万 × 12 薪
                  </span>
                </span>
              </span>

              <span className="terms">
                {c.details.map((row, k) => {
                  const Icon = [Workflow, Compass, Users][k];
                  return (
                    <span className="term" key={row[0]}>
                      <Icon />
                      <small>{row[0]}</small>
                      <span
                        className={
                          ((n === 1 && k === 0) || (n !== 1 && k === 1)) &&
                          j === c.target
                            ? "uncertain"
                            : ""
                        }
                      >
                        {row[j + 1]}
                      </span>
                    </span>
                  );
                })}
              </span>
              <span className="vote">
                我倾向 {"AB"[j]}
                <ArrowRight />
              </span>
            </button>
          ))}
        </div>
        <div className="unsure">
          <button onClick={() => pick(-1)}>
            <CircleHelp />
            我还拿不准
            <ChevronRight />
          </button>
        </div>
      </div>
      <div className="home-notes">
        <span>
          <Clock3 />约 90 秒 · 虚构案例
        </span>
        <span>
          有自己的 Offer？
          <button onClick={personal}>
            用我的材料比较 <ArrowUpRight />
          </button>
        </span>
        <StudioFilm />
        {resume && (
          <button onClick={resume}>
            <NotepadText />
            继续上次选择
          </button>
        )}
      </div>
    </main>
  );
}
export function label(d: Doc, id: string) {
  return (
    d.input.options.find((o) => o.id === id)?.name ||
    (id === "先核实" ? "先核实" : id === "暂缓" ? "暂缓" : "还没决定")
  );
}
function Diff({
  base,
  after,
  mode,
  weight,
  setWeight,
}: {
  base: Doc;
  after: Doc;
  mode: number;
  weight: number;
  setWeight: (v: number) => void;
}) {
  const j = cases[base.sample].target,
    prev = compute(base.input).rows[j],
    next = compute(after.input).rows[j],
    v = next.parts[1];
  return (
    <div className="impact">
      <div>
        <small>原先假设 · {prev.name}</small>
        <strong>
          {prev.parts[1].label} {prev.parts[1].low} 分
        </strong>
        <span className="diff-rail" aria-hidden="true">
          <i style={{ transform: "scaleX(" + prev.parts[1].low / 100 + ")" }} />
        </span>
        <span>假设口头机会兑现</span>
      </div>
      <ArrowRight />
      <div>
        <small>按案例标尺换算</small>
        <strong>
          {v.label} {v.known ? v.low + " 分" : "未知"}
        </strong>
        <span
          className={"diff-rail " + (v.known ? "" : "no-score")}
          aria-hidden="true"
        >
          {v.known && (
            <i style={{ transform: "scaleX(" + v.low / 100 + ")" }} />
          )}
        </span>
        <span>
          {mode === 0
            ? "底线" + next.status
            : mode === 1
              ? "计入偏好，不作淘汰"
              : "保留判断，不设底线"}
        </span>
      </div>
      <details>
        <summary>查看怎么算的，试调偏好</summary>
        <div className="tune">
          <label>
            「{after.input.criteria[1].label}」占比　<b>{weight}%</b>
            <input
              type="range"
              min={0}
              max={100}
              value={weight}
              onChange={(e) => setWeight(+e.target.value)}
            />
          </label>
          <button
            aria-label="减少权重"
            disabled={weight === 0}
            onClick={() => setWeight(weight - 1)}
          >
            −
          </button>
          <input
            aria-label="输入偏好占比"
            type="number"
            min={0}
            max={100}
            value={weight}
            onChange={(e) =>
              setWeight(Math.max(0, Math.min(100, Math.round(+e.target.value))))
            }
          />
          <button
            aria-label="增加权重"
            disabled={weight === 100}
            onClick={() => setWeight(weight + 1)}
          >
            ＋
          </button>
        </div>
        <p>
          采纳答复时同步采用此权重，其余分给「{after.input.criteria[0].label}
          」。
        </p>
        <p>
          {base.input.criteria[1].anchors}
          。这是案例人物的偏好，可以在「偏好比较」调整。未知按区间表示。
        </p>
        <p>
          加权分由 {prev.low.toFixed(1)} 变为 {next.low.toFixed(1)}
          {!next.complete ? " – " + next.high.toFixed(1) : ""}。
          {mode === 0 ? "底线单独判断，无法用高分抵消。" : ""}
        </p>
      </details>
    </div>
  );
}
type GuideProps = {
  d: Doc;
  update: Update;
  go: (step: number) => void;
  step: number;
  home: () => void;
  personal: () => void;
};
export function Guide({ d, update, go, step, home, personal }: GuideProps) {
  const c = cases[d.sample],
    a = d.answers;
  const [mode, setMode] = useState(a.mode ? Number(a.mode) : -1),
    [b, setB] = useState(Number(a.branch || 0));
  const index = step - 7;
  const [weight, setWeight] = useState(
    a.trialWeight ? Number(a.trialWeight) : c.weights[1],
  );
  const next =
    index === 1 && !d.revealed && mode >= 0 ? applyReply(d, mode, b) : null;
  if (next) {
    next.input.criteria[0].weight = 100 - weight;
    next.input.criteria[1].weight = weight;
  }
  const back = () => go(step - 1);
  const setAnswer = (key: string, v: string) =>
    update((doc) => ({ ...doc, answers: { ...doc.answers, [key]: v } }));
  return (
    <main className="guide" data-case={c.slug} id="main">
      <div className="trail">
        <button onClick={home}>
          <RotateCcw />
          重新演练
        </button>
        <span>{c.short} · 虚构案例</span>
        <b>0{index + 2} / 05</b>
      </div>
      <div className="progress">
        {["凭直觉", "定条件", "看答复", "过一天", "再选择"].map((t, j) => (
          <span
            key={t}
            className={index + 1 >= j ? "filled" : ""}
            aria-current={index + 1 === j ? "step" : undefined}
          >
            {t}
          </span>
        ))}
      </div>
      {index === 0 && (
        <div className="moment question">
          <div className="preface">
            你的初选 ·{" "}
            {a.initial === "先核实" ? "还拿不准" : label(d, a.initial)}
          </div>
          <h1 tabIndex={-1}>这件事，你有多在意？</h1>
          <p className="lead">{c.condition}。</p>
          <div className="levels">
            {modes.map((m, k) => {
              return (
                <button
                  key={m}
                  aria-pressed={mode === k}
                  onClick={() => {
                    setMode(k);
                    setAnswer("mode", String(k));
                  }}
                >
                  <Vignette n={k} />
                  <i className="seal-mark" aria-hidden="true">
                    <CircleCheck />
                  </i>
                  <strong>{m}</strong>
                  <span>
                    {
                      [
                        "达不到，就放弃这个机会",
                        "和收入、生活一起权衡",
                        "先看清楚，再决定要不要设限",
                      ][k]
                    }
                  </span>
                </button>
              );
            })}
          </div>
          <div className="envelope" data-ready={mode >= 0}>
            <Sealed />
            <div>
              <small>你发给{c.names[c.target]}的提问</small>
              <p>{c.doubt}</p>
            </div>
            <Postmark />
          </div>
          <div className="bottom">
            <button onClick={home}>
              <ArrowLeft />
              重新选
            </button>
            <button
              className="primary"
              disabled={mode < 0}
              onClick={() => go(8)}
            >
              打开{c.who}的答复
              <ArrowRight />
            </button>
          </div>
        </div>
      )}
      {next && (
        <div className="moment reply">
          <div className="preface">你选择了「{modes[mode]}」</div>
          <h1 tabIndex={-1}>答复来了，哪里变了？</h1>
          <div className="letter dispatch" aria-live="polite">
            <div className="open-letter" aria-hidden="true">
              <i />
              <i />
              <b>✦</b>
            </div>
            <Postmark />
            <div className="line">
              <strong>
                <Mail /> {c.names[c.target]} · {c.who}
              </strong>
              <small>虚构答复</small>
            </div>
            <blockquote key={b}>“{c.replies[b]}”</blockquote>
            <div className="insight" key={"impact" + b}>
              <CornerDownRight />
              {c.impact[b]}
            </div>
          </div>
          <div
            className="branch glide"
            data-current={b}
            aria-label="预演其他结果"
          >
            {branches.map((t, k) => (
              <button
                key={t}
                aria-pressed={k === b}
                onClick={() => {
                  setB(k);
                  setAnswer("branch", String(k));
                }}
              >
                {t}
              </button>
            ))}
          </div>
          <Diff
            base={d}
            after={next}
            mode={mode}
            weight={weight}
            setWeight={(value) => {
              setWeight(value);
              setAnswer("trialWeight", String(value));
            }}
          />
          <div className="bottom">
            <button onClick={back}>
              <ArrowLeft />
              改条件
            </button>
            <button
              className="primary"
              onClick={() => {
                update(() => next);
                go(9);
              }}
            >
              采纳这条答复，过一天
              <ArrowRight />
            </button>
          </div>
        </div>
      )}
      {index === 2 && (
        <div className="moment parallel">
          <div className="preface">三个月后 · 一个普通的周五</div>
          <h1 tabIndex={-1}>哪一种日常，你更愿意过？</h1>
          <p className="lead">
            根据案例材料设想的一天，细节可以质疑。{" "}
            <button className="textbutton" onClick={() => go(10)}>
              跳过练习
            </button>
          </p>
          <div className="twocol days">
            {c.names.map((name, k) => (
              <article key={name} className={"entry tone" + k}>
                <div className="art-window" aria-hidden="true" />
                <h3>
                  <Code n={k} />
                  {name}
                </h3>
                <p>
                  {c.day[k]}
                  {k === c.target ? c.scene[Number(a.branch)] : ""}
                </p>
                <small>需要接受的代价</small>
                <p>{c.cost[k]}。</p>
                <details>
                  <summary>查看依据与假设</summary>
                  {d.input.facts
                    .filter((f) => f.option === d.input.options[k].id)
                    .map((f) => (
                      <p key={f.id}>
                        {f.source} · {f.text}
                      </p>
                    ))}
                  <p>具体时间、会议和行动为假设。</p>
                </details>
                <div className="buttons">
                  {["接受", "介意", "要核实"].map((x) => (
                    <button
                      key={x}
                      aria-pressed={a["day" + k] === x}
                      onClick={() => setAnswer("day" + k, x)}
                    >
                      {x}
                    </button>
                  ))}
                </div>
              </article>
            ))}
          </div>
          <div className="bottom">
            <button onClick={() => go(2)}>
              <BookOpen />
              看更多时间点
            </button>
            <button className="primary" onClick={() => go(10)}>
              再选一次
              <ArrowRight />
            </button>
          </div>
        </div>
      )}
      {index === 3 && (
        <div className="moment decision">
          <div className="preface">
            最初 · {a.initial === "先核实" ? "还拿不准" : label(d, a.initial)}
          </div>
          <h1 tabIndex={-1}>知道这些之后，你怎么选？</h1>
          <p className="lead">{c.impact[Number(a.branch)]}</p>
          <div className="choices">
            {[...d.input.options.map((o) => o.id), "先核实", "暂缓"].map(
              (id, k) => (
                <button
                  key={id}
                  aria-pressed={a.final === id}
                  onClick={() => {
                    update((doc) => {
                      const k = doc.input.options.findIndex((o) => o.id === id),
                        draft = structuredClone(doc.draft!);
                      draft.choice = id;
                      draft.reason =
                        (k < 0
                          ? "需要进一步核实。"
                          : c.names[k] + " · " + c.details[0][k + 1] + "。") +
                        c.impact[Number(a.branch)];
                      draft.cost = k === -1 ? "可能错过答复期限" : c.cost[k];
                      return {
                        ...doc,
                        draft,
                        answers: { ...doc.answers, final: id },
                      };
                    });
                  }}
                >
                  {k < 2 && <Code n={k} />}
                  {label(d, id)}
                </button>
              ),
            )}
          </div>
          {!a.final && (
            <div className="review-note">
              <div className="line">
                <strong>
                  <PenLine /> 决定之前
                </strong>
                <small>你选的条件 · {modes[Number(a.mode)]}</small>
              </div>
              <p>{c.condition}。</p>
              <p>
                如果还没想好，可以先问{c.who}「{c.next[Number(a.branch)]}」
              </p>
            </div>
          )}
          {a.final && (
            <div className="letter result" key={a.final} aria-live="polite">
              <div className="line">
                <strong>
                  <PenLine />{" "}
                  {a.initial === "先核实"
                    ? "现在的倾向"
                    : a.initial === a.final
                      ? "维持倾向"
                      : "改变倾向"}
                </strong>
                <small>演练手记 · 草稿</small>
              </div>
              <h2>
                {a.initial === "先核实" ? "还拿不准" : label(d, a.initial)} →{" "}
                {label(d, a.final)}
              </h2>
              {compute(d.input).rows.find(
                (r) => r.id === a.final && r.status !== "合格",
              ) && (
                <p className="notice">
                  这个选项还没通过你的底线。写下愿意破例的原因，或先去核实。
                </p>
              )}
              <p>
                {c.names
                  .map((name, k) =>
                    a["day" + k] ? name + "的代价 · " + a["day" + k] : "",
                  )
                  .filter(Boolean)
                  .join("　")}
              </p>
              <small>下一步问{c.who}</small>
              <p>{c.next[Number(a.branch)]}</p>
              <div className="buttons">
                <button className="primary" onClick={() => go(3)}>
                  编辑并确认手记 <ArrowRight />
                </button>
                <button onClick={personal}>
                  换成我的选择
                  <ArrowUpRight />
                </button>
              </div>
            </div>
          )}
          <div className="bottom">
            <button onClick={() => go(9)}>
              <ArrowLeft />
              回看日常
            </button>
            <button onClick={() => go(1)}>
              <Scale />
              打开完整比较
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
