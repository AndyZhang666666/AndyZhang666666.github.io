import { useState, type CSSProperties } from "react";
import { Banknote, Clock3, Coins, TramFront } from "lucide-react";
import { compute, type Input } from "./domain";
import { Choice, Code } from "./common";
import type { Change } from "./Materials";
import {
  adoptTerms,
  careerSchema,
  known,
  linkedMetrics,
  ranking,
  scoreTerms,
  type Metric,
  matchMonthly,
  projection,
  type Bonus,
  type Career,
} from "./career.ts";
import "./analysis.css";

type AmountKey = {
  [K in keyof Career]-?: Exclude<Career[K], undefined> extends number
    ? K
    : never;
}[keyof Career];
type FieldSpec = [AmountKey, string, number?];
const sections: { title: string; fields: FieldSpec[]; hint: string }[] = [
  {
    title: "固定薪资",
    fields: [
      ["monthly", "税前月薪"],
      ["months", "保证发薪月数", 36],
      ["allowance", "每月固定津贴"],
    ],
    hint: "只填有保证的发薪月数。明确没有津贴时填 0。",
  },
  {
    title: "奖金与一次性收入",
    fields: [
      ["bonusLow", "保守年奖金"],
      ["bonusBase", "基准年奖金"],
      ["bonusHigh", "积极年奖金"],
      ["signing", "首年签字费及一次性补贴"],
    ],
    hint: "奖金按税前全年实收假设填写。股权单独记录，未来价值待确认。",
  },
  {
    title: "生活开销",
    fields: [
      ["netMonthly", "平均每月到手收入"],
      ["rent", "月租"],
      ["transport", "每月交通"],
      ["food", "每月餐饮"],
      ["other", "每月其他支出"],
      ["relocation", "首年搬迁费用"],
    ],
    hint: "到手收入按自己的税后口径填写，用于核算结余。一次性搬迁费用单列。",
  },
  {
    title: "工作与通勤",
    fields: [
      ["weeks", "每年工作周数", 53],
      ["workDays", "每周工作天数", 7],
      ["hours", "每天工时", 24],
      ["days", "每周到岗天数", 7],
      ["commute", "单程通勤分钟数", 1440],
      ["weekends", "每月周末工作天数", 10],
    ],
    hint: "请将周末工作计入平均工作天数，避免重复相加。单程时间按常用出行方式填写。",
  },
];

type Estimates = ReturnType<typeof projection>;
const formatter = new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 2 });
const fmt = (value: number | undefined) =>
  known(value) ? formatter.format(value) : "待补充";
const compact = (value: number) =>
  value >= 10000 ? fmt(value / 10000) + " 万" : fmt(value);
const money = (value: number | undefined, c: Career) =>
  known(value) ? fmt(value) + " " + (c.currency || "币种待填") : "待补充";
const scenarioLabels: [Bonus, string][] = [
  ["bonusLow", "保守"],
  ["bonusBase", "基准"],
  ["bonusHigh", "积极"],
];

function AmountField({
  field,
  raw,
  setRaw,
}: {
  field: FieldSpec;
  raw: Partial<Record<AmountKey, string>>;
  setRaw: (k: AmountKey, v: string) => void;
}) {
  const [key, label, max = 1e9] = field;
  return (
    <label className="field">
      <span>{label}</span>
      <input
        type="number"
        aria-label={label}
        placeholder="待确认"
        min={0}
        max={max}
        step="any"
        value={raw[key] ?? ""}
        onChange={(e) => setRaw(key, e.target.value)}
      />
    </label>
  );
}

function ProjectionChart({
  i,
  careers,
  values,
  metric,
  title,
  moneyUnit,
}: {
  i: Input;
  careers: Career[];
  values: Estimates[];
  metric: keyof Estimates;
  title: string;
  moneyUnit?: boolean;
}) {
  const validCurrencies = careers.every(
    (c) => c.currency && c.currency === careers[0].currency,
  );
  const compare = !moneyUnit || validCurrencies;
  const maximum = Math.max(0, ...values.map((v) => v[metric] ?? 0));
  const unit = moneyUnit
    ? validCurrencies
      ? careers[0].currency
      : "逐项展示"
    : "小时 / 年";
  const Icon =
    metric === "fixed"
      ? Banknote
      : metric === "recurring"
        ? Coins
        : metric === "time"
          ? Clock3
          : TramFront;
  return (
    <figure className="ds-bars">
      <figcaption>
        <div>
          <Icon aria-hidden="true" /> {title}
        </div>
        <span>{unit}</span>
      </figcaption>
      {i.options.map((o, n) => {
        const value = values[n][metric];
        return (
          <div className={"ds-stripe ds-tone-" + n} key={o.id}>
            <div>
              <span>
                <Code n={n} /> {o.name}
              </span>
              <strong>
                {known(value)
                  ? moneyUnit
                    ? validCurrencies
                      ? compact(value)
                      : money(value, careers[n])
                    : fmt(value)
                  : "待补充"}
              </strong>
            </div>
            {compare && (
              <div
                className={"ds-track" + (!known(value) ? " ds-unknown" : "")}
              >
                <i
                  style={{
                    transform:
                      "scaleX(" +
                      (maximum && known(value) ? value / maximum : 0) +
                      ")",
                  }}
                />
              </div>
            )}
          </div>
        );
      })}
    </figure>
  );
}

function PayStatement({
  i,
  careers,
  scenario,
  values,
}: {
  i: Input;
  careers: Career[];
  scenario: Bonus;
  values: Estimates[];
}) {
  const rows: [string, keyof Estimates, boolean?][] = [
    ["税前基本工资 / 年", "base"],
    ["固定收入含津贴 / 年", "fixed"],
    [scenarioLabels.find(([k]) => k === scenario)?.[1] + "年奖金", "bonus"],
    ["首年税前现金", "first"],
    ["稳定年度税前现金", "recurring"],
    ["生活开销 / 月", "living"],
    ["到手结余 / 月", "remainder"],
    ["首年总开销含搬迁", "firstSpend"],
    ["通勤小时 / 年", "commute", true],
    ["工作小时 / 年", "work", true],
    ["总用时 / 年（小时）", "time", true],
  ];
  return (
    <div className="ds-accounts">
      <div
        className="ds-pair"
        style={{ "--ds-count": i.options.length } as CSSProperties}
      >
        {i.options.map((o, n) => (
          <div key={o.id}>
            <Code n={n} /> <strong>{o.name}</strong>
            <small>
              {careers[n].city || "城市待定"} ·{" "}
              {careers[n].currency || "币种待填"}
            </small>
          </div>
        ))}
      </div>
      {rows.map(([label, key, isTime]) => (
        <div className="ds-ledger" key={key}>
          <span>{label}</span>
          <div
            className="ds-pair"
            style={{ "--ds-count": i.options.length } as CSSProperties}
          >
            {values.map((v, n) => (
              <div key={i.options[n].id} className={"ds-tone-" + n}>
                <b>{String.fromCharCode(65 + n)}</b>
                {known(v[key]) ? fmt(v[key]) : "待补充"}
                {!isTime && known(v[key]) && (
                  <small>{careers[n].currency || "币种待填"}</small>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
      <div className="ds-ledger">
        <span>含奖金的稳定年度区间</span>
        <div
          className="ds-pair"
          style={{ "--ds-count": i.options.length } as CSSProperties}
        >
          {values.map((v, n) => (
            <div key={i.options[n].id} className={"ds-tone-" + n}>
              <b>{String.fromCharCode(65 + n)}</b>
              {known(v.lower) && known(v.upper)
                ? fmt(v.lower) + " – " + fmt(v.upper)
                : "待补充"}
              <small>{careers[n].currency || "币种待填"}</small>
            </div>
          ))}
        </div>
      </div>
      {careers.map((c, n) =>
        c.equity || c.bonusTerms || known(c.weekends) || c.responsibility ? (
          <div key={i.options[n].id} className="ds-memo">
            <strong>{i.options[n].name}</strong>
            {c.bonusTerms && <p>奖金条件　{c.bonusTerms}</p>}
            {c.equity && <p>股权安排　{c.equity}</p>}
            {known(c.weekends) && <p>每月周末工作　{c.weekends} 天</p>}
            {c.responsibility && <p>职责安排　{c.responsibility}</p>}
          </div>
        ) : null,
      )}
    </div>
  );
}
function formValues(c: Career): Partial<Record<AmountKey, string>> {
  const result: Partial<Record<AmountKey, string>> = {};
  for (const { fields } of sections)
    for (const [key] of fields) if (known(c[key])) result[key] = String(c[key]);
  return result;
}
type Terms = Pick<
  Career,
  "city" | "currency" | "equity" | "bonusTerms" | "responsibility"
>;
function formTerms(c: Career): Terms {
  return {
    city: c.city,
    currency: c.currency,
    equity: c.equity,
    bonusTerms: c.bonusTerms,
    responsibility: c.responsibility,
  };
}
function CareerPanel({ i, change }: { i: Input; change: Change }) {
  const [scenario, setScenario] = useState<Bonus>("bonusBase");
  const [selected, pick] = useState(
    i.options.some((o) => o.career) ? i.options[1].id : i.options[0].id,
  );
  const [reference, selectRef] = useState(i.options[0].id);
  const [simulation, setSimulation] = useState<
    Record<string, { values: Partial<Record<AmountKey, string>>; terms: Terms }>
  >({});
  const [saved, setSaved] = useState("");
  const [dimension, setDimension] = useState(""),
    [metric, setMetric] = useState<Metric>("fixed");
  const [bad, setBad] = useState(""),
    [good, setGood] = useState("");
  const [sync, setSync] = useState(false);
  const active = i.options.find((o) => o.id === selected) ?? i.options[0];
  const peers = i.options.filter((o) => o.id !== active.id);
  const benchmark = peers.find((o) => o.id === reference) ?? peers[0];
  const base = active.career || {};
  const values = simulation[active.id]?.values ?? formValues(base);
  const terms = simulation[active.id]?.terms ?? formTerms(base);
  function updateDraft(raw: Partial<Record<AmountKey, string>>, meta: Terms) {
    setSaved("");
    setSync(false);
    setSimulation((cache) => ({
      ...cache,
      [active.id]: { values: raw, terms: meta },
    }));
  }
  function put(key: AmountKey, val: string) {
    updateDraft({ ...values, [key]: val }, terms);
  }
  function writeTerm(key: keyof Terms, val: string) {
    updateDraft(values, { ...terms, [key]: val || undefined });
  }
  function select(id: string) {
    if (id === reference) selectRef(active.id);
    pick(id);
  }
  const errors: string[] = [];
  const careers = i.options.map((o) => {
    const row = simulation[o.id];
    if (!row) return o.career || {};
    const numeric = Object.fromEntries(
      Object.entries(row.values)
        .filter(([, v]) => v !== "")
        .map(([k, v]) => [k, Number(v)]),
    );
    const data = careerSchema.safeParse({ ...row.terms, ...numeric });
    if (!data.success) {
      const issue = data.error.issues[0],
        field = sections
          .flatMap((s) => s.fields)
          .find((f) => f[0] === issue.path[0]);
      errors.push(
        o.name +
          " · " +
          (field ? field[1] + "超出允许范围，检查数值和单位。" : issue.message),
      );
      return o.career || {};
    }
    return data.data;
  });
  const draft = careers[i.options.indexOf(active)],
    ref = careers[i.options.indexOf(benchmark)];
  const metrics = careers.map((c) => projection(c, scenario));
  const expected = matchMonthly(draft, ref);
  const changed = Object.keys(simulation).length > 0 || !!dimension;
  let conversion: ReturnType<typeof scoreTerms> | undefined;
  let projected: ReturnType<typeof compute> | undefined;
  let issue = "";
  if (dimension && !errors.length) {
    try {
      if (!bad.trim() || !good.trim())
        throw Error("请填写 0 分和 100 分各自对应的数值。");
      conversion = scoreTerms(i, careers, {
        metric,
        id: dimension,
        bad: Number(bad),
        good: Number(good),
      });
      const copy = structuredClone(i);
      adoptTerms(copy, careers, conversion);
      projected = compute(copy);
    } catch (e) {
      issue = (e as Error).message;
    }
  }
  const invalid =
    !!errors.length || (!!dimension && (!conversion || !sync || !!issue));
  function reset() {
    setDimension("");
    setSync(false);
    setBad("");
    setGood("");
    setSimulation({});
  }
  const multiple = careers.some(
    (c) =>
      c.currency &&
      careers.some((o) => o.currency && o.currency !== c.currency),
  );
  const before = projection(base, scenario),
    after = projection(draft, scenario);
  function apply() {
    if (invalid || !changed) return;
    change(
      (input) => adoptTerms(input, careers, conversion),
      conversion
        ? "采用条款并换算" + conversion.label + "评分"
        : "采用薪资与时间试算",
    );
    reset();
    setSaved(
      conversion
        ? "已采用条款和评分，请复核其他维度。"
        : "已采用本次条款。请按你的接受程度复核相关评分。",
    );
  }
  const noPay = !metrics.some(
    (v) =>
      known(v.fixed) || known(v.time) || known(v.commute) || known(v.living),
  );
  const currencies = Array.from(
    new Set([
      "CNY",
      "USD",
      "HKD",
      "EUR",
      "GBP",
      "JPY",
      "SGD",
      "CAD",
      "AUD",
      "TWD",
      ...careers.map((c) => c.currency).filter((v): v is string => !!v),
    ]),
  );
  const allTerms: [keyof Terms, string][] = [
    ["bonusTerms", "奖金兑现条件"],
    ["equity", "股权与归属条件"],
    ["responsibility", "职责与权限安排"],
  ];
  return (
    <div className="ds-career">
      <header className="ds-head">
        <h2>算一笔工作的账</h2>
        <p>固定收入、全年时间与生活结余分开看。所有数值都可以先试算。</p>
      </header>
      <div className="ds-scenarios" role="group" aria-label="年奖金假设">
        <span>奖金情景</span>
        {scenarioLabels.map(([k, label]) => (
          <button
            key={k}
            aria-pressed={scenario === k}
            onClick={() => setScenario(k)}
          >
            {label}
          </button>
        ))}
      </div>
      {errors.length > 0 ? (
        <div role="alert" className="ds-attention">
          {errors.join(" ")}
        </div>
      ) : (
        <>
          {multiple && (
            <p className="ds-attention">
              币种不同，收入按各自币种展示。统一口径后再比较金额。
            </p>
          )}
          {noPay ? (
            <p className="ds-attention">
              先填税前月薪、保证月数和固定津贴。空白表示待核实，确定没有的项目填
              0。
            </p>
          ) : (
            <div className="ds-graphs">
              <ProjectionChart
                i={i}
                careers={careers}
                values={metrics}
                metric="fixed"
                title="固定年收入"
                moneyUnit
              />
              <ProjectionChart
                i={i}
                careers={careers}
                values={metrics}
                metric="recurring"
                title="含奖金的年度收入"
                moneyUnit
              />
              <ProjectionChart
                i={i}
                careers={careers}
                values={metrics}
                metric="time"
                title="工作和通勤"
              />
              <ProjectionChart
                i={i}
                careers={careers}
                values={metrics}
                metric="commute"
                title="其中通勤用时"
              />
            </div>
          )}
          <details className="ds-fold">
            <summary>年度明细与生活结余</summary>
            <PayStatement
              i={i}
              careers={careers}
              scenario={scenario}
              values={metrics}
            />
          </details>
        </>
      )}
      <div className="ds-edit-head">
        <h3>调整工作条件</h3>
        <div className="ds-picker" role="group" aria-label="编辑方案">
          {i.options.map((o, n) => (
            <button
              key={o.id}
              aria-pressed={o.id === active.id}
              onClick={() => select(o.id)}
            >
              <Code n={n} /> {o.name}
              {simulation[o.id] ? " · 试算" : ""}
            </button>
          ))}
        </div>
      </div>
      <div className="ds-toolbar" role="group" aria-label="条件试算">
        <button
          disabled={!known(draft.monthly)}
          onClick={() => put("monthly", String(draft.monthly! + 2000))}
        >
          月薪加 2,000
        </button>
        <button
          disabled={!known(draft.workDays)}
          onClick={() => put("days", String(Math.max(0, draft.workDays! - 2)))}
        >
          每周远程 2 天
        </button>
        <button
          disabled={!known(draft.commute)}
          onClick={() => put("commute", String(draft.commute! + 30))}
        >
          单程多 30 分钟
        </button>
        <button
          disabled={!known(draft[scenario])}
          onClick={() => {
            const row = { ...values };
            for (const [key] of scenarioLabels) {
              if (known(draft[key])) row[key] = String(draft[key]! / 2);
            }
            updateDraft(row, terms);
          }}
        >
          三档奖金减半
        </button>
        <button
          onClick={() =>
            writeTerm("responsibility", "假设入职半年后才评估独立负责的范围")
          }
        >
          半年后再评估独立负责
        </button>
      </div>
      {terms.responsibility && (
        <p className="ds-note">
          {terms.responsibility}。请在偏好比较里判断这项安排是否满足你的条件。
        </p>
      )}
      {simulation[active.id] && !errors.length && (
        <div role="status" className="ds-impact">
          <span>本次试算 · {active.name}</span>
          {(
            [
              ["固定年收入", "fixed"],
              ["稳定年度现金", "recurring"],
              ["工作与通勤小时", "time"],
              ["月结余", "remainder"],
            ] as const
          ).map(([label, k]) => (
            <p key={k}>
              {label}
              <strong>
                {fmt(before[k])} → {fmt(after[k])}
              </strong>
            </p>
          ))}
          {known(base.monthly) &&
            base.monthly !== draft.monthly &&
            base.netMonthly === draft.netMonthly && (
              <small>
                月薪已调整。请另行填写预计到手收入，月结余才会更新。
              </small>
            )}
          {base.currency !== draft.currency && base.currency && (
            <small>币种已更改，金额没有自动换汇，请逐项核对。</small>
          )}
        </div>
      )}
      <div className="ds-parity">
        <h3>谈薪要到多少才能持平？</h3>
        {peers.length > 1 && (
          <Choice
            label="比较基准"
            value={benchmark.id}
            onChange={selectRef}
            items={peers.map((o) => [o.id, o.name])}
          />
        )}
        {known(expected) ? (
          <>
            <p>
              要达到{benchmark.name}的固定年收入，{active.name}的税前月薪需至少{" "}
              <b>{money(expected, draft)}</b>。
            </p>
            {known(draft.monthly) && (
              <p>
                {draft.monthly >= expected
                  ? "已达到这条基准。"
                  : "距离基准还差 " +
                    money(expected - draft.monthly, draft) +
                    " / 月。"}
              </p>
            )}
            <button
              disabled={draft.monthly === expected}
              onClick={() => put("monthly", String(expected))}
            >
              将持平月薪代入试算
            </button>
          </>
        ) : (
          <p>
            补齐{benchmark.name}的固定收入，以及{active.name}
            的保证月数与津贴，确认两项币种一致后即可反推。
          </p>
        )}
      </div>
      <div className="ds-two">
        <Choice
          label="金额币种"
          value={terms.currency || ""}
          items={[
            ["", "请选择"],
            ...currencies.map((code) => [code, code] as [string, string]),
          ]}
          onChange={(v) => writeTerm("currency", v)}
        />
        <label className="field">
          <span>工作城市</span>
          <input
            maxLength={100}
            value={terms.city || ""}
            onChange={(e) => writeTerm("city", e.target.value)}
          />
        </label>
      </div>
      {sections.map((s, n) => (
        <details className="ds-fold" key={s.title} open={n === 0 || undefined}>
          <summary>{s.title}</summary>
          <p className="ds-note">{s.hint}</p>
          <div className="ds-two">
            {s.fields.map((f) => (
              <AmountField key={f[0]} field={f} raw={values} setRaw={put} />
            ))}
          </div>
          {n === 1 &&
            allTerms.slice(0, 2).map(([key, title]) => (
              <label key={key} className="field">
                <span>{title}</span>
                <input
                  maxLength={500}
                  value={terms[key] || ""}
                  onChange={(e) => writeTerm(key, e.target.value)}
                />
              </label>
            ))}
          {n === 3 && (
            <label className="field">
              <span>职责与权限安排</span>
              <input
                maxLength={500}
                value={terms.responsibility || ""}
                onChange={(e) => writeTerm("responsibility", e.target.value)}
              />
            </label>
          )}
        </details>
      ))}
      <details className="ds-fold">
        <summary>将试算结果换算成偏好分</summary>
        <p className="ds-note">
          可选。为所有方案设置同一把尺子，看看新条件会怎样改变偏好指数。开销或用时越少越好时，让
          100 分对应更小的数。
        </p>
        <div className="ds-two">
          <Choice
            label="要更新的维度"
            value={dimension}
            items={[
              ["", "只采用工作条款"],
              ...i.criteria.map((c) => [c.id, c.label] as [string, string]),
            ]}
            onChange={(v) => {
              setDimension(v);
              setSync(false);
              setSaved("");
            }}
          />
          <Choice
            label="用于换算的指标"
            value={metric}
            items={Object.entries(linkedMetrics)}
            onChange={(v) => {
              setMetric(v as Metric);
              setGood("");
              setBad("");
              setSync(false);
            }}
          />
        </div>
        {dimension && (
          <>
            <p className="ds-note">
              原尺度　
              {i.criteria.find((c) => c.id === dimension)?.anchors || "待设置"}
            </p>
            <div className="ds-two">
              <label className="field">
                <span>0 分对应数值</span>
                <input
                  type="number"
                  step="any"
                  value={bad}
                  onChange={(e) => {
                    setBad(e.target.value);
                    setSync(false);
                  }}
                />
              </label>
              <label className="field">
                <span>100 分对应数值</span>
                <input
                  type="number"
                  step="any"
                  value={good}
                  onChange={(e) => {
                    setGood(e.target.value);
                    setSync(false);
                  }}
                />
              </label>
            </div>
            {issue && <p className="ds-attention">{issue}</p>}
            {conversion && projected && (
              <div className="ds-impact">
                <strong>试算 · {ranking(projected)}</strong>
                {projected.rows.map((r) => (
                  <p key={r.id}>
                    {r.name} · 分项{" "}
                    {fmt(conversion?.ratings[r.id].value ?? undefined)}{" "}
                    <strong>
                      {r.status === "不满足"
                        ? "未通过硬条件"
                        : "总分 " +
                          fmt(r.low) +
                          (r.high > r.low ? " – " + fmt(r.high) : "")}
                    </strong>
                  </p>
                ))}
                <label>
                  <input
                    type="checkbox"
                    checked={sync}
                    onChange={(e) => setSync(e.target.checked)}
                  />{" "}
                  我确认新尺度会替换本维度所有方案的原评分及依据，保留硬条件和权重。
                </label>
              </div>
            )}
          </>
        )}
      </details>
      {changed && (
        <div className="ds-apply">
          <span>
            {errors.length
              ? errors[0]
              : dimension && !sync
                ? "待确认评分尺度"
                : "试算中 · 暂未采用"}
          </span>
          <button onClick={reset}>恢复原值</button>
          <button className="primary" disabled={invalid} onClick={apply}>
            采用试算
          </button>
        </div>
      )}
      {saved && (
        <p role="status" className="ds-note">
          {saved}
        </p>
      )}
      <details className="ds-fold">
        <summary>查看计算口径</summary>
        <p>
          固定年收入 = 税前月薪 × 保证发薪月数 + 月固定津贴 ×
          12。稳定年度现金另加选中档位的年奖金，首年再加一次性收入。
        </p>
        <p>
          月结余 = 平均月到手收入 −
          房租、交通、餐饮及其他月支出。首年总开销另加搬迁费用。跨年累计受奖金、房租与涨薪变化影响。
        </p>
        <p>
          全年用时 = 工作周数 ×（每周工作天数 × 日工时 + 每周到岗天数 ×
          单程通勤分钟 × 2 ÷ 60）。
        </p>
      </details>
    </div>
  );
}
export function CareerTools({ i, change }: { i: Input; change: Change }) {
  return (
    <CareerPanel
      key={i.options.map((o) => o.id).join("/")}
      i={i}
      change={change}
    />
  );
}
