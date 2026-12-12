import { useState } from "react";
import { Choice } from "./common";
import { scaleValue, type Input } from "./domain";
import type { Change } from "./Materials";
export function Scale({
  i,
  cid,
  oid,
  change,
}: {
  i: Input;
  cid: string;
  oid: string;
  change: Change;
}) {
  const [ref, setRef] = useState(""),
    [unit, setUnit] = useState("天 / 周"),
    [raw, setRaw] = useState(""),
    [bad, setBad] = useState("5"),
    [good, setGood] = useState("1");
  const facts = i.facts.filter(
    (f) => f.confirmed && f.kind !== "未知" && (!f.option || f.option === oid),
  );
  const chosen = facts.find((f) => f.id === ref),
    valid =
      !!chosen &&
      !!unit.trim() &&
      [raw, bad, good].every(
        (s) =>
          s.trim() &&
          Number.isFinite(Number(s)) &&
          Math.abs(Number(s)) <= Number.MAX_SAFE_INTEGER,
      ) &&
      Number(bad) !== Number(good);
  const value = valid
    ? scaleValue(Number(raw), Number(bad), Number(good))
    : null;
  const anchors =
    bad +
    " " +
    unit +
    " = 0 分，" +
    good +
    " " +
    unit +
    " = 100 分，区间内线性换算";
  const changed = i.criteria.find((c) => c.id === cid)?.anchors !== anchors;
  return (
    <details className="fold">
      <summary>从材料中的数字换算表现分</summary>
      <p>
        例如每周到岗 1 天最合心意，5
        天最难接受。先确认单位与口径，再指定两端之间的线性尺度。
      </p>
      <Choice
        label="作为依据的摘录"
        value={ref}
        onChange={setRef}
        items={[
          ["", "选一条已确认的材料"],
          ...facts.map((f) => [f.id, f.text.slice(0, 80)] as [string, string]),
        ]}
      />
      {chosen ? (
        <div className="ds-source">
          <span>
            {chosen.kind} · {chosen.source || "本人确认"}{" "}
            {chosen.page ? "第 " + chosen.page + " 页" : ""}
          </span>
          <p>{chosen.text}</p>
        </div>
      ) : !facts.length ? (
        <p className="ds-note">
          暂无可用摘录。可以先添加并确认材料，或直接手动评分。
        </p>
      ) : null}
      <div className="ds-two">
        {(
          [
            [unit, setUnit, "同一口径和单位"],
            [raw, setRaw, "原文中的数值"],
            [bad, setBad, "0 分对应的数值"],
            [good, setGood, "100 分对应的数值"],
          ] as const
        ).map(([v, set, label], n) => (
          <label className="field" key={label}>
            <span>{label}</span>
            <input
              type={n ? "number" : "text"}
              value={v}
              onChange={(e) => set(e.target.value)}
              maxLength={80}
            />
          </label>
        ))}
      </div>
      {value !== null && (
        <div className="ds-source">
          换算结果 {value.toFixed(1)} 分，超出两端时限定在 0 至 100。
          <div className="ds-track">
            <i style={{ width: value + "%" }} />
          </div>
          {changed && <p>采用新尺度后，该维度的其他方案需重新确认评分。</p>}
        </div>
      )}
      <button
        disabled={!valid}
        onClick={() => {
          if (!valid || !chosen || value === null) return;
          change((x) => {
            const c = x.criteria.find((c) => c.id === cid)!;
            if (c.anchors !== anchors) {
              for (const r of Object.values(c.ratings)) r.confirmed = false;
              c.confirmed = false;
            }
            c.anchors = anchors;
            c.ratings[oid] = {
              value,
              min: value,
              max: value,
              confirmed: true,
              factId: chosen.id,
              basis:
                "原文数值 " +
                raw.slice(0, 50) +
                " " +
                unit +
                "；" +
                anchors +
                "。来源：" +
                (chosen.source || "本人确认的摘录").slice(0, 300) +
                (chosen.page ? " 第 " + chosen.page + " 页" : ""),
            };
          }, "从已确认的材料换算评分");
        }}
      >
        采用此尺度与表现分
      </button>
    </details>
  );
}
