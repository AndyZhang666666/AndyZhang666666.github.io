import { useEffect, useState } from "react";
import type { Doc } from "./domain";
import { download } from "./storage";
import {
  append,
  changedSteps,
  eraseStudy,
  readStudy,
  researchExport,
  summarize,
  type Step,
  type Study,
} from "./research";

const key = "decision-lab-study-v2";
let storageFailure = false;
function get() {
  try {
    return readStudy(localStorage.getItem(key));
  } catch {
    storageFailure = true;
    return null;
  }
}
function record(fn: (s: Study) => void) {
  const study = get();
  if (!study) return;
  try {
    fn(study);
    localStorage.setItem(key, JSON.stringify(study));
  } catch {
    storageFailure = true;
  }
}
export function note(d: Doc, step: Step) {
  if (d.mode === "personal") record((study) => append(study, d, step));
}
export function noteChange(before: Doc, after: Doc) {
  const steps = changedSteps(before, after);
  if (steps.length)
    record((study) => {
      for (const step of steps) append(study, after, step);
    });
}
export function forgetStudy(id: string) {
  record((study) => eraseStudy(study, id));
}
function ratio(n: number, total: number) {
  return total
    ? n + " / " + total + "（" + ((n / total) * 100).toFixed(1) + "%）"
    : "暂无分母";
}
export function StudyPanel() {
  const [study, setStudy] = useState(get);
  const [error, setError] = useState("");
  useEffect(() => {
    const refresh = () => setStudy(get());
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);
  function consent(enabled: boolean) {
    try {
      // The old consent did not cover due dates. Never reuse that permission.
      localStorage.removeItem("decision-lab-study-v1");
      if (enabled)
        localStorage.setItem(
          key,
          JSON.stringify({ consent: true, decisions: {}, events: [] }),
        );
      else localStorage.removeItem(key);
      storageFailure = false;
      setError("");
    } catch {
      setError("浏览器未能更新记录权限，请检查本机存储设置。");
    }
    setStudy(get());
  }
  const m = study && summarize(study.events);
  return (
    <details
      className="fold"
      onToggle={(e) => {
        if (e.currentTarget.open) setStudy(get());
      }}
    >
      <summary>自愿参加试用记录</summary>
      <p>
        开启后，仅在当前浏览器记录新建的个人选择。用随机编号在本机关联同一决定。导出只含随机编号、版本、模式、步骤、时间、是否需要核实及最早回看日期，不含正文和原始决定编号。不会自动上传。
      </p>
      <p>不参加也可使用全部功能。关闭会清除本机试用统计，保留你的手记。</p>
      <label className="checkrow">
        <input
          type="checkbox"
          checked={!!study}
          onChange={(e) => consent(e.target.checked)}
        />
        允许在本机记录试用进度
      </label>
      {(error || storageFailure) && (
        <p role="alert">{error || "本机统计存储异常，记录可能不完整。"}</p>
      )}
      {m && (
        <>
          <h3>本周有效推进 {m.progressed} 个决定</h3>
          <p className="hint">
            从 {m.week}{" "}
            周一零点起，按北京时间计。先确认关键未知或取舍、保存行动，再自报完成或带新信息确认立场。同一决定每周最多计一次。
          </p>
          <p>
            累计样本为本机自愿记录的 {m.started} 个个人决定。以下按决定去重。
          </p>
          <dl>
            <dt>确认关键未知或取舍 / 启动</dt>
            <dd>{ratio(m.key, m.started)}</dd>
            <dt>确认立场和行动 / 启动</dt>
            <dd>{ratio(m.saved, m.started)}</dd>
            <dt>自报至少完成一项行动 / 已到期</dt>
            <dd>{ratio(m.completed, m.due)}</dd>
            <dt>带新信息重新确认立场 / 曾需核实</dt>
            <dd>{ratio(m.updated, m.needs)}</dd>
          </dl>
          <p className="hint">
            到期按最新确认的行动中最早的有效回看日期计算。未设日期 {m.undated}{" "}
            个，不计入到期率。到期后仍无回访或推进记录 {m.noSignal}{" "}
            个，实际失访人数未知。
          </p>
          <p className="hint">
            只记录产品内的自报，无法核实外部行动。仅打开手记或填写复盘不计为有效推进。跨设备留存、全体用户覆盖率、理解与负担反馈、实际模型账单均无法从这些记录推断。
          </p>
          <button
            onClick={() => {
              const current = get();
              if (!current) {
                setStudy(null);
                return;
              }
              download(
                "自愿试用记录.json",
                JSON.stringify(researchExport(current), null, 2),
                "application/json",
              );
            }}
          >
            导出研究事件
          </button>
        </>
      )}
    </details>
  );
}
