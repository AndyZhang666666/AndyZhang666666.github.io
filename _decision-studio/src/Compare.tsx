import { Scale } from "./Scale";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Crosshair,
  GripVertical,
  MoveHorizontal,
  SlidersHorizontal,
} from "lucide-react";
import { compute, scan, criterion, uid, type Input } from "./domain";
import { Code, Field, Choice, Section } from "./common";
import type { Change } from "./Materials";
import {
  careerCriteria,
  impactRange,
  leadChanges,
  ranking,
  topQuestions,
  valueAt,
  weightLines,
  weightTrial,
} from "./career.ts";
import "./analysis.css";

type CompareProps = {
  i: Input;
  change: Change;
  onAsk?: (optionId: string, target: string, question: string) => void;
};
type Scores = ReturnType<typeof compute>;
const letter = (n: number) => String.fromCharCode(65 + n);
const percent = (n: number) => Number(n.toFixed(3)) + "%";
const points = (n: number) =>
  Math.abs(n) > 1e-9 && Math.abs(n) < 0.05 ? n.toFixed(3) : n.toFixed(1);
const interval = (lo: number, hi: number) =>
  Math.abs(lo - hi) < 1e-8 ? points(lo) : points(lo) + " – " + points(hi);

function showAdjustment() {
  const heading = document.getElementById("ds-adjust");
  heading?.focus({ preventScroll: true });
  heading?.scrollIntoView({ block: "start" });
}

function Scoreboard({
  results,
  preview,
}: {
  results: Scores;
  preview: boolean;
}) {
  return (
    <div className="ds-score">
      <div className="ds-score-top">
        <div className="ds-overline">
          {preview ? "试算中 · 暂未采用" : "当前偏好指数"}　/　100
        </div>
        <button onClick={showAdjustment}>
          <SlidersHorizontal aria-hidden="true" /> 试调权重
        </button>
      </div>
      <h3 aria-live="polite">{ranking(results)}</h3>
      {results.rows.map((r, n) => (
        <div className={"ds-stripe ds-tone-" + n} key={r.id}>
          <div>
            <span>
              <Code n={n} /> {r.name}{" "}
              <small>
                {r.status === "合格"
                  ? r.complete
                    ? ""
                    : "评分待核实"
                  : r.status === "不满足"
                    ? "未通过硬条件"
                    : "硬条件待核实"}
              </small>
            </span>
            <strong>
              {r.status === "不满足" ? "退出比较" : interval(r.low, r.high)}
            </strong>
          </div>
          {r.status !== "不满足" && (
            <div className="ds-track" aria-hidden="true">
              <i style={{ transform: "scaleX(" + r.low / 100 + ")" }} />
              <i
                className="ds-unknown"
                style={{ left: r.low + "%", width: r.high - r.low + "%" }}
              />
            </div>
          )}
        </div>
      ))}
      <p className="ds-note">
        偏好指数反映你设定的评分与权重，无法预测成功概率。
        {results.rows.some((r) => !r.complete) &&
          "斜纹表示未知项可能带来的变化。"}
        {results.trial && "权重或评分尺度尚未确认，数值仅供试算。"}
      </p>
    </div>
  );
}

function Difference({
  i,
  results,
  simulate,
}: {
  i: Input;
  results: Scores;
  simulate: (id: string) => void;
}) {
  const [pair, setPair] = useState("01");
  const rows = results.rows;
  const opts = rows.flatMap((r, a) =>
    rows
      .slice(a + 1)
      .map(
        (o, n) =>
          [String(a) + String(a + 1 + n), r.name + " / " + o.name] as [
            string,
            string,
          ],
      ),
  );
  const left = Number(pair[0]),
    right = Number(pair[1]);
  const a = rows[left],
    b = rows[right];
  const parts = a.parts.map((p, n) => ({
    ...impactRange(p, b.parts[n]),
    p,
    q: b.parts[n],
    criterion: i.criteria[n],
  }));
  const scale =
    50 /
    Math.max(
      ...parts.map(({ low, high }) => Math.max(Math.abs(low), Math.abs(high))),
      1,
    );
  return (
    <section className="ds-diff">
      <h3>分差从哪里来？</h3>
      {opts.length > 1 && (
        <Choice
          label="查看哪两个方案"
          items={opts}
          value={pair}
          onChange={setPair}
        />
      )}
      {[a, b].some((r) => r.status === "不满足") && (
        <p className="ds-attention">
          有方案未通过硬条件。这里只比较偏好，无法用分数弥补硬条件。
        </p>
      )}
      <p className="ds-note">
        向左代表 {letter(left)} 占优，向右代表 {letter(right)}{" "}
        占优。展开一项，查看依据与加权贡献。
      </p>
      <div className="ds-ends">
        <span>
          <Code n={left} /> {a.name}
        </span>
        <span>
          {b.name} <Code n={right} />
        </span>
      </div>
      {parts.map(({ p, q, low, high, criterion: c }) => {
        const uncertain = high - low > 1e-8;
        const sign = low > 1e-8 ? left : high < -1e-8 ? right : null;
        const delta =
          sign === left
            ? interval(low, high)
            : sign === right
              ? interval(-high, -low)
              : "";
        return (
          <details key={c.id} className="ds-dimension">
            <summary>
              <span className="ds-dimline">
                <span>
                  {p.label} <small>权重 {percent(p.weight * 100)}</small>
                </span>
                <strong>
                  {sign !== null
                    ? letter(sign) + " 多 " + delta + " 分"
                    : uncertain
                      ? "差距待核实"
                      : "贡献相同"}
                </strong>
              </span>
              <span className="ds-axis" aria-hidden="true">
                <i
                  className={uncertain ? "ds-unknown" : "ds-tone-" + sign}
                  style={
                    uncertain
                      ? {
                          left: 50 - high * scale + "%",
                          width: (high - low) * scale + "%",
                        }
                      : { transform: "scaleX(" + (-low * scale) / 50 + ")" }
                  }
                />
              </span>
            </summary>
            <div className="ds-evidence">
              {[p, q].map((entry, index) => {
                const id = index ? b.id : a.id,
                  r = c.ratings[id];
                const fact = i.facts.find((f) => f.id === r.factId);
                return (
                  <div key={id}>
                    <Code n={index ? right : left} />{" "}
                    {interval(entry.low, entry.high)} 分 ×{" "}
                    {percent(entry.weight * 100)}
                    <p>
                      贡献{" "}
                      <strong>
                        {interval(
                          entry.low * entry.weight,
                          entry.high * entry.weight,
                        )}{" "}
                        分
                      </strong>
                    </p>
                    <p>{r.basis || "尚未记录评分依据"}</p>
                    {fact && (
                      <small>
                        「{fact.text}」 {fact.source}{" "}
                        {fact.page > 0 ? "第 " + fact.page + " 页" : ""}
                      </small>
                    )}
                  </div>
                );
              })}
            </div>
            <p className="ds-note">评分尺度　{c.anchors || "待补充"}</p>
            <button onClick={() => simulate(c.id)}>试调这一项权重</button>
          </details>
        );
      })}
    </section>
  );
}

function WeightChart({
  lines,
  baseline,
  current,
  changes,
  adjust,
  outcome,
}: {
  changes: { from: number; to: number }[];
  lines: ReturnType<typeof weightLines>;
  baseline: number;
  current: number;
  adjust: (value: string) => void;
  outcome: string;
}) {
  const crossings = leadChanges(lines);
  const preview = Math.abs(current - baseline) > 1e-9;
  const plot = useRef<HTMLDivElement>(null);

  // Animate the lines once when the reader reaches this figure, not on each drag.
  useEffect(() => {
    const el = plot.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.dataset.drawn = "true";
        observer.disconnect();
      },
      { threshold: 0.25 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // The area between two lines shows their margin. With three options
  // the lines alone avoid obscuring the difference between any pair.
  const boundaries = [0, ...crossings.filter((v) => v > 0 && v < 100), 100];
  return (
    <figure className="ds-chart">
      <figcaption>
        <span>
          偏好指数　<small>虚线为原权重 {percent(baseline)}</small>
        </span>
        <span className="ds-drag-hint">
          <MoveHorizontal aria-hidden="true" /> 左右拖动
          <strong>
            {preview ? "试算 " : "当前 "}
            {percent(current)}
          </strong>
        </span>
      </figcaption>
      <div className="ds-plot" ref={plot}>
        {[0, 25, 50, 75, 100].map((v) => (
          <span key={v} aria-hidden="true" style={{ bottom: v + "%" }}>
            {v}
          </span>
        ))}
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          {lines.length === 2 &&
            boundaries.slice(1).map((end, n) => {
              const start = boundaries[n],
                mid = (start + end) / 2;
              const leading =
                valueAt(lines[0], mid) > valueAt(lines[1], mid)
                  ? lines[0]
                  : lines[1];
              const points = (line: typeof leading, p: number) =>
                p + "," + (100 - valueAt(line, p));
              return (
                <polygon
                  key={n}
                  className={"ds-tone-" + leading.index}
                  points={[
                    points(lines[0], start),
                    points(lines[0], end),
                    points(lines[1], end),
                    points(lines[1], start),
                  ].join(" ")}
                />
              );
            })}
          {lines.map((l) => (
            <line
              key={l.id}
              x1={0}
              y1={100 - l.from}
              x2={100}
              y2={100 - l.to}
              pathLength="100"
              className={"ds-tone-" + l.index}
            />
          ))}
        </svg>
        <b
          aria-hidden="true"
          className="ds-origin"
          style={{ left: baseline + "%" }}
        />
        {crossings.map((v) => (
          <div
            key={v}
            aria-hidden="true"
            className="ds-cross-mark"
            data-hit={Math.abs(current - v) < 1e-8}
            style={{
              left: v + "%",
              bottom: Math.max(...lines.map((l) => valueAt(l, v))) + "%",
            }}
          />
        ))}
        <b
          aria-hidden="true"
          className="ds-needle"
          style={{ left: current + "%" }}
        >
          <span className="ds-grip">
            <GripVertical />
          </span>
        </b>
        {lines.map((l) => (
          <i
            aria-hidden="true"
            key={l.id}
            className={"ds-tone-" + l.index}
            style={{ bottom: valueAt(l, current) + "%", left: current + "%" }}
          />
        ))}
        <input
          className="ds-drag"
          type="range"
          min="0"
          max="100"
          step=".5"
          value={current}
          aria-label="试调此维权重占比（%）"
          aria-valuetext={percent(current)}
          onChange={(e) => adjust(e.target.value)}
        />
      </div>
      <div className="ds-labels" aria-hidden="true">
        {[0, 25, 50, 75, 100].map((n) => (
          <span key={n}>{n}%</span>
        ))}
      </div>
      <div className="ds-legend">
        {lines.map((l) => (
          <span key={l.id} className={"ds-tone-" + l.index}>
            <i />
            {letter(l.index)}　{l.name}{" "}
            <strong>{points(valueAt(l, current))}</strong>
          </span>
        ))}
      </div>
      <div className="ds-adjust-out">
        <strong key={outcome}>{outcome}</strong>
        {preview && <small>尚未采用</small>}
      </div>
      <div className="ds-cross-info">
        <span>
          {changes.length
            ? "领先变化位于 " +
              changes
                .map((c) => percent(c.from) + " 至 " + percent(c.to))
                .join("、") +
              "。"
            : "本次扫描点未发现领先变化。"}
        </span>
        {crossings.map((v) => (
          <button
            key={v}
            onClick={() => adjust(String(v))}
            data-hit={Math.abs(current - v) < 1e-8}
          >
            <Crosshair aria-hidden="true" />
            定位并列点 {percent(v)}
          </button>
        ))}
      </div>
      <p className="ds-note">
        每隔 1 个百分点检查一次，另计原权重。
        {crossings.length > 0 && "并列点按当前评分计算，显示值经四舍五入。"}
        {lines.length > 2 && "区间内也可能有第三个方案领先。"}
      </p>
    </figure>
  );
}

function Questions({
  i,
  results,
  onAsk,
}: Pick<CompareProps, "i" | "onAsk"> & { results?: Scores }) {
  const gaps = topQuestions(i, results);
  const [all, expand] = useState(false);
  if (!gaps.length) return null;
  return (
    <section className="ds-gaps">
      <h3>先核实什么</h3>
      {(all ? gaps : gaps.slice(0, 2)).map(
        ({ optionId, target, label, question, impact }) => (
          <div key={optionId + target}>
            <div>
              <strong>
                {i.options.find((o) => o.id === optionId)?.name} · {label}
              </strong>
              <p>{question}</p>
              <small>
                {impact === null
                  ? "硬条件，优先确认"
                  : "可能影响偏好指数 " + points(impact) + " 分"}
              </small>
            </div>
            {onAsk && (
              <button
                onClick={() => onAsk(optionId, target, question.slice(0, 1000))}
              >
                加入行动
              </button>
            )}
          </div>
        ),
      )}
      {gaps.length > 2 && (
        <button onClick={() => expand(!all)} aria-expanded={all}>
          {all ? "收起" : "查看全部 " + gaps.length + " 项"}
        </button>
      )}
    </section>
  );
}

function Comparison({ i, change, onAsk }: CompareProps) {
  const [focus, setFocus] = useState(i.criteria[0].id);
  const [raw, setRaw] = useState<string | null>(null);
  const [message, send] = useState("");
  const [error, setError] = useState("");
  const selected = i.criteria.find((c) => c.id === focus) ?? i.criteria[0];
  const sum = i.criteria.reduce((t, c) => t + c.weight, 0);
  const baseline = sum ? (selected.weight / sum) * 100 : 0;
  const adjustable = i.criteria.some(
    (c) => c.id !== selected.id && c.weight > 0,
  );
  const valid =
    raw === null || (!!raw.trim() && Number(raw) >= 0 && Number(raw) <= 100);
  const current =
    raw === null || !valid || !adjustable ? baseline : Number(raw);
  const preview = Math.abs(current - baseline) > 1e-9;
  const trial = preview ? weightTrial(i, selected.id, current) : i;
  let results: Scores | undefined,
    warning = "";
  try {
    results = compute(trial);
  } catch (e) {
    warning = (e as Error).message;
  }
  // The full sweep depends on saved scores, never on a pointer position.
  const canScan = !!results && adjustable;
  const sweep = useMemo(
    () => (canScan ? scan(i, selected.id) : null),
    [canScan, i, selected.id],
  );
  const lines = useMemo(
    () => (sweep ? weightLines(i, selected.id) : []),
    [sweep, i, selected.id],
  );
  function reset(id: string) {
    setRaw(null);
    send("");
    setFocus(id);
  }
  function adjust(v: string) {
    setRaw(v);
    send("");
  }
  function adopt() {
    if (!preview) return;
    change(
      (x) => {
        x.criteria.forEach((c, n) => (c.weight = trial.criteria[n].weight));
      },
      "采用" + selected.label + "的权重 " + percent(current),
    );
    setRaw(null);
    send("已采用试算权重。");
  }
  return (
    <div className="ds-compare">
      <header className="ds-head">
        <h2>看清取舍</h2>
        <p>先看哪些方案符合硬条件，再判断什么值得更多权重。</p>
      </header>
      {warning && (
        <p role="alert" className="ds-attention">
          {warning}
        </p>
      )}
      {!error && results && <Scoreboard results={results} preview={preview} />}
      {i.criteria.some((c) => !c.confirmed || !c.anchors.trim()) && (
        <p className="ds-attention">
          待确认权重或尺度　
          {i.criteria
            .filter((c) => !c.confirmed || !c.anchors.trim())
            .map((c) => c.label)
            .join("、")}
        </p>
      )}
      <Editors
        i={i}
        change={(fn, note) => {
          reset(selected.id);
          change(fn, note);
        }}
        results={results}
        error={error}
        setError={setError}
      />
      {results && !error && (
        <>
          <Difference
            i={i}
            results={results}
            simulate={(id) => {
              reset(id);
              showAdjustment();
            }}
          />
          <section className="ds-simulator">
            <h3 tabIndex={-1} id="ds-adjust">
              什么变化会让排序翻转？
            </h3>
            <p className="ds-note">
              试调一项权重，其余维度保持原有比例。采用后才写入记录。
            </p>
            <div className="ds-adjust">
              <Choice
                label="调整维度"
                value={selected.id}
                onChange={reset}
                items={i.criteria.map((c) => [c.id, c.label])}
              />
              {adjustable && (
                <label className="field">
                  <span>直接输入占比（%）</span>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="any"
                    aria-invalid={!valid}
                    value={raw ?? Number(baseline.toFixed(4))}
                    onChange={(e) => adjust(e.target.value)}
                  />
                </label>
              )}
            </div>
            {!valid && (
              <p role="alert" className="ds-attention">
                占比需在 0 到 100 之间。
              </p>
            )}
            {!adjustable ? (
              <p className="ds-note">
                其余维度的权重均为零，先在上方调整一项。
              </p>
            ) : (
              <>
                {sweep && lines.length > 1 ? (
                  <WeightChart
                    key={selected.id}
                    changes={sweep.changes}
                    lines={lines}
                    baseline={baseline}
                    current={current}
                    adjust={adjust}
                    outcome={ranking(results)}
                  />
                ) : (
                  <>
                    <p className="ds-note">
                      至少两个方案满足硬条件，并确认所有硬条件、权重、尺度和合格方案的评分后，可以查看交点。
                    </p>
                    <label className="ds-range">
                      <span>
                        原权重 {percent(baseline)}{" "}
                        <strong>
                          {preview ? "试算 " : "当前 "}
                          {percent(current)}
                        </strong>
                      </span>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step=".5"
                        value={current}
                        aria-label="试调此维权重占比（%）"
                        onChange={(e) => adjust(e.target.value)}
                      />
                    </label>
                    <div className="ds-adjust-out">
                      <strong key={ranking(results)}>{ranking(results)}</strong>
                      {preview ? " · 尚未采用" : ""}
                      {preview && (
                        <div className="ds-legend">
                          {results.rows.map((r, n) => (
                            <span key={r.id} className={"ds-tone-" + n}>
                              <i />
                              {r.name}{" "}
                              <strong>
                                {r.status === "不满足"
                                  ? "未通过硬条件"
                                  : interval(r.low, r.high)}
                              </strong>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}
                <div className="ds-toolbar">
                  <button
                    onClick={() => adjust(String(Math.max(0, current - 5)))}
                    disabled={!valid || current <= 0}
                  >
                    − 5 个百分点
                  </button>
                  <button
                    onClick={() => adjust(String(Math.min(100, current + 5)))}
                    disabled={!valid || current >= 100}
                  >
                    ＋ 5 个百分点
                  </button>
                  <button
                    disabled={raw === null}
                    onClick={() => reset(selected.id)}
                  >
                    恢复原值
                  </button>
                  <button
                    className="primary"
                    disabled={!preview || !valid}
                    onClick={adopt}
                  >
                    采用试算权重
                  </button>
                </div>
                {message && <p role="status">{message}</p>}
              </>
            )}
          </section>
        </>
      )}
      <Questions i={i} results={results} onAsk={onAsk} />
    </div>
  );
}
export function Compare(props: CompareProps) {
  return (
    <Comparison key={props.i.options.map((o) => o.id).join("/")} {...props} />
  );
}

function Editors({
  i,
  change,
  results,
  error,
  setError,
}: {
  i: Input;
  change: Change;
  results?: Scores;
  error: string;
  setError: (message: string) => void;
}) {
  const [opt, setOpt] = useState(i.options[0].id);
  const [resetKey, refresh] = useState(0);
  const active = i.options.some((o) => o.id === opt) ? opt : i.options[0].id;
  const rows = results?.rows ?? [];
  function addDimension(label: string, anchors = "") {
    if (i.criteria.length >= 8) return;
    change((x) => {
      const c = criterion(label, x.options);
      c.anchors = anchors;
      x.criteria.push(c);
    }, "增加比较维度");
  }
  function number(
    v: string,
    low: number,
    high: number,
    apply: (n: number) => void,
  ) {
    const n = Number(v);
    if (!v.trim() || !Number.isFinite(n) || n < low || n > high) {
      setError("请输入 " + low + " 至 " + high + " 的有效数值。");
      return;
    }
    setError("");
    apply(n);
  }

  return (
    <div className="ds-editors" key={resetKey}>
      {error && (
        <div className="ds-attention" role="alert">
          {error}{" "}
          <button
            onClick={() => {
              setError("");
              refresh((v) => v + 1);
            }}
          >
            恢复有效数值
          </button>
        </div>
      )}
      <Section title={"不可退让的硬条件 · " + i.hard.length + " 项"}>
        <p className="ds-note">
          任一条件不通过就退出比较。更改条件内容后，需重新确认每个选项。
        </p>
        {i.hard.map((h, j) => (
          <div className="entry" key={h.id}>
            <Field
              label="条件"
              value={h.label}
              onSave={(v) =>
                change((x) => {
                  x.hard[j].label = v;
                  for (const o of x.options) x.hard[j].states[o.id] = "未知";
                }, "调整硬条件")
              }
            />
            <div className="twocol">
              {i.options.map((o) => (
                <Choice
                  key={o.id}
                  label={o.name}
                  value={h.states[o.id]}
                  items={["通过", "不通过", "未知"].map((v) => [v, v])}
                  onChange={(v) =>
                    change((x) => {
                      x.hard[j].states[o.id] = v as "通过" | "未知" | "不通过";
                    }, "调整硬条件状态")
                  }
                />
              ))}
            </div>
            <button
              onClick={() =>
                change((x) => {
                  x.hard.splice(j, 1);
                }, "移除硬条件")
              }
            >
              移除条件
            </button>
          </div>
        ))}
        <button
          disabled={i.hard.length >= 50}
          onClick={() =>
            change((x) => {
              x.hard.push({
                id: uid(),
                label: "我的必要条件",
                states: Object.fromEntries(
                  x.options.map((o) => [o.id, "未知"]),
                ),
              });
            }, "添加硬条件")
          }
        >
          ＋ 添加硬条件
        </button>
      </Section>
      <Section title="权重、尺度与分项评分">
        <p className="ds-note">
          相对权重会自动换算为占比。权重、尺度或依据变更时，请确认它们仍然适用。可直接添加职业维度，也可以自定义。
        </p>
        <div className="ds-toolbar">
          {careerCriteria.map((p) => (
            <button
              key={p.label}
              disabled={
                i.criteria.length >= 8 ||
                i.criteria.some((c) => c.label === p.label)
              }
              onClick={() => addDimension(p.label, p.anchors)}
            >
              ＋ {p.label}
            </button>
          ))}
        </div>
        {i.criteria.length >= 8 && (
          <p className="ds-note">已达到 8 个维度，移除后可再添加。</p>
        )}
        <Choice
          label="编辑哪个方案的表现"
          value={active}
          onChange={setOpt}
          items={i.options.map((o) => [o.id, o.name])}
        />
        {i.criteria.map((c, j) => {
          const r = c.ratings[active];
          return (
            <div className="entry" key={c.id}>
              <div className="twocol">
                <Field
                  label="比较维度"
                  value={c.label}
                  onSave={(v) =>
                    change((x) => {
                      x.criteria[j].label = v;
                      x.criteria[j].confirmed = false;
                      for (const rr of Object.values(x.criteria[j].ratings))
                        rr.confirmed = false;
                    }, "修改比较维度")
                  }
                />
                <Field
                  label="相对权重"
                  value={c.weight}
                  type="number"
                  min={0}
                  onSave={(v) =>
                    number(v, 0, 100000, (n) =>
                      change((x) => {
                        x.criteria[j].weight = n;
                        x.criteria[j].confirmed = false;
                      }, "调整权重"),
                    )
                  }
                />
              </div>
              <Field
                label="我的评分尺度"
                value={c.anchors}
                placeholder="例如：到岗 1 天为 100 分，5 天为 0 分"
                onSave={(v) =>
                  change((x) => {
                    x.criteria[j].anchors = v;
                    for (const rr of Object.values(x.criteria[j].ratings))
                      rr.confirmed = false;
                    x.criteria[j].confirmed = false;
                  }, "修改评分尺度")
                }
              />
              <label>
                <input
                  type="checkbox"
                  disabled={!c.anchors.trim()}
                  checked={c.confirmed}
                  onChange={(e) =>
                    change((x) => {
                      x.criteria[j].confirmed = e.target.checked;
                    }, "确认权重与尺度")
                  }
                />{" "}
                我确认这个权重和尺度
              </label>
              <div className="twocol">
                <Field
                  label="表现分（留空为未知）"
                  type="number"
                  min={0}
                  maxNum={100}
                  value={r.value ?? ""}
                  onSave={(v) => {
                    if (!v.trim()) {
                      change((x) => {
                        delete x.criteria[j].ratings[active].factId;
                        Object.assign(x.criteria[j].ratings[active], {
                          value: null,
                          min: 0,
                          max: 100,
                          confirmed: false,
                        });
                      }, "评分改为未知");
                      return;
                    }
                    number(v, 0, 100, (n) =>
                      change((x) => {
                        delete x.criteria[j].ratings[active].factId;
                        Object.assign(x.criteria[j].ratings[active], {
                          value: n,
                          min: n,
                          max: n,
                          confirmed: true,
                        });
                      }, "确认表现分"),
                    );
                  }}
                />
                <Field
                  label="这样打分的依据"
                  value={r.basis}
                  onSave={(v) =>
                    change((x) => {
                      const current = x.criteria[j].ratings[active];
                      current.basis = v;
                      if (!v.trim() && current.value === null)
                        current.confirmed = false;
                    }, "修改评分依据")
                  }
                />
              </div>
              {r.value !== null && !r.confirmed && (
                <button
                  disabled={
                    !!r.factId &&
                    !i.facts.some((f) => f.id === r.factId && f.confirmed)
                  }
                  onClick={() =>
                    change((x) => {
                      x.criteria[j].ratings[active].confirmed = true;
                    }, "重新确认表现分")
                  }
                >
                  重新确认 {points(r.value)} 分
                </button>
              )}
              {r.value === null && (
                <div className="twocol">
                  {(["min", "max"] as const).map((k) => (
                    <Field
                      key={k}
                      label={k === "min" ? "可能下界" : "可能上界"}
                      type="number"
                      value={r[k]}
                      onSave={(v) =>
                        number(
                          v,
                          k === "min" ? 0 : r.min,
                          k === "min" ? r.max : 100,
                          (n) => {
                            if (!r.basis.trim()) {
                              setError("先填写缩窄区间的依据。");
                              return;
                            }
                            change((x) => {
                              x.criteria[j].ratings[active][k] = n;
                              x.criteria[j].ratings[active].confirmed = true;
                            }, "确认有依据的范围");
                          },
                        )
                      }
                    />
                  ))}
                </div>
              )}
              {r.value === null &&
                !r.confirmed &&
                r.basis.trim() &&
                (r.min > 0 || r.max < 100) && (
                  <button
                    onClick={() =>
                      change((x) => {
                        x.criteria[j].ratings[active].confirmed = true;
                      }, "确认有依据的范围")
                    }
                  >
                    重新确认评分范围
                  </button>
                )}
              <Scale
                key={active + c.id}
                i={i}
                cid={c.id}
                oid={active}
                change={change}
              />
              <small>
                分项贡献{" "}
                {rows
                  .find((row) => row.id === active)
                  ?.parts.filter((p) => p.id === c.id)
                  .map(
                    (p) =>
                      (p.low * p.weight).toFixed(1) +
                      " – " +
                      (p.high * p.weight).toFixed(1),
                  )}
              </small>{" "}
              <button
                disabled={i.criteria.length <= 2}
                onClick={() =>
                  change((x) => {
                    x.criteria.splice(j, 1);
                  }, "移除比较维度")
                }
              >
                移除维度
              </button>
            </div>
          );
        })}
        <button
          disabled={i.criteria.length >= 8}
          onClick={() => addDimension("新增维度")}
        >
          ＋ 添加维度
        </button>
      </Section>
    </div>
  );
}
