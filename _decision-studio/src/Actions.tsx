import { useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  CalendarPlus,
  CheckCheck,
  ClipboardPenLine,
  HardDriveDownload,
  PenLine,
  Stamp,
} from "lucide-react";
import { AI, type Update } from "./AI";
import { Choice, Section } from "./common";
import {
  blankAction,
  confirmStance,
  now,
  snapshot,
  stance,
  targets,
  uid,
  type Doc,
  type Stance,
  type Action,
  type Input,
} from "./domain";
import {
  diff,
  evidenceDraft,
  positionName,
  purposes,
  results,
  roles,
  script,
  taskScope,
  verify,
  type Verification,
} from "./journal";
import { calendar } from "./storage";
import "./journal.css";

type Props = { d: Doc; update: Update };
type SetDraft = (change: (s: Stance) => void) => void;

function write(update: Update, records: Record<string, string>) {
  update((doc) => ({ ...doc, answers: { ...doc.answers, ...records } }));
}
function fieldItems(i: Input): [string, string][] {
  return targets(i).map((t) => {
    const group =
      t.id === "doubt"
        ? "关键未知"
        : i.hard.some((h) => h.id === t.id)
          ? "必要条件"
          : i.criteria.some((c) => c.id === t.id)
            ? "维度"
            : "材料";
    const label = t.label.trim().slice(0, 90);
    return [t.id, !label || label === group ? group : group + " · " + label];
  });
}
function options(i: Input): [string, string][] {
  return [
    ["", "共同"],
    ...i.options.map((o) => [o.id, o.name] as [string, string]),
  ];
}
function choices(i: Input): [string, string][] {
  return [
    ...i.options.map((o) => [o.id, "倾向 " + o.name] as [string, string]),
    ["先核实", "先核实"],
    ["暂缓", "暂缓"],
  ];
}
function Prompt({
  label,
  value,
  change,
  placeholder,
  type = "text",
  area = false,
  max = 1000,
}: {
  label: string;
  value: string;
  change: (v: string) => void;
  placeholder?: string;
  type?: "date" | "number" | "text";
  area?: boolean;
  max?: number;
}) {
  const props = {
    "aria-label": label,
    maxLength: max,
    value,
    placeholder,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      change(e.target.value),
  };
  return (
    <label className="field">
      <span>{label}</span>
      {area ? (
        <textarea {...props} rows={3} />
      ) : (
        <input
          {...props}
          type={type}
          min={type === "number" ? 0 : undefined}
          max={type === "number" ? 100 : undefined}
        />
      )}
    </label>
  );
}
function dateLabel(iso: string) {
  return new Date(iso).toLocaleString("zh-CN", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// The stamp acknowledges the user's choice only. Storage and verification
// have separate, explicit controls.
function Imprint() {
  return (
    <svg
      className="j-imprint"
      aria-hidden="true"
      viewBox="0 0 112 112"
      fill="none"
    >
      <g stroke="currentColor">
        <circle
          cx="56"
          cy="56"
          r="50"
          strokeWidth="2.2"
          strokeDasharray="112 1 28 0.7 41 0.8 119 1 9 1"
        />
        <circle cx="56" cy="56" r="46" strokeDasharray="1.5 2.5" />
        <circle cx="56" cy="56" r="42" strokeWidth="1.1" />
        <path d="M20 43h72M20 69h72M30 40h52M30 72h52" />
        <path
          d="M46 26q5 -1 10 2 5 -3 10 -2v10q-5 -1 -10 2 -5 -3 -10 -2ZM56 28v10"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M31 32h10m30 0h10M37 80h11m16 0h11" strokeWidth="1.2" />
      </g>
      <g fill="currentColor" textAnchor="middle">
        <text x="56" y="63" fontSize="19" fontWeight="700" letterSpacing="2">
          已确认
        </text>
        <path d="M56 74q1 5 6 6-5 1-6 6-1-5-6-6 5-1 6-6" />
        <circle cx="40" cy="86" r="1.4" />
        <circle cx="72" cy="86" r="1.4" />
      </g>
    </svg>
  );
}

function PenSketch() {
  return (
    <svg
      className="j-sketch"
      aria-hidden="true"
      viewBox="0 0 192 92"
      fill="none"
    >
      <path
        className="j-sign"
        d="M6 67q42-5 62-26C88 19 26 48 36 66s47-15 38-15q-8 0-12 25c13-13 30-40 24-27-20 42 22 6 30 11Q132 71 56 78q31-9 72-7"
        pathLength="1"
        stroke="#275441"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <g
        className="j-pen"
        strokeLinejoin="round"
        stroke="#184238"
        strokeWidth="1.1"
        transform="translate(122 68) rotate(-38)"
      >
        <path d="M-3 0Q6 -2 14 -7L22 -4V4L14 7Q6 2-3 0Z" fill="#e5b973" />
        <path
          d="M0 0H11m3-6 4 1-3 2m-1 9 4-1-3-2M21 -5h14V5H21Z"
          fill="#396554"
        />
        <circle cx="11" cy="0" r="1.6" fill="#184238" />
        <path d="M33 -7H71Q84-7 85 0Q84 7 71 7H33Z" fill="#194539" />
        <path d="M34 -7h3V7H34ZM74 -6h2V6H74Z" fill="#efc27c" />
        <path d="M40 -4H72M24 -2H32" stroke="#9ab1a1" />
        <path d="M54 -1h20v2H54Z" stroke="#efc27c" />
      </g>
    </svg>
  );
}

function ActionMark({ status }: Pick<Action, "status">) {
  return (
    <svg
      key={status}
      aria-hidden="true"
      className="j-mark"
      viewBox="0 0 28 28"
      fill="none"
      data-status={status}
    >
      <circle cx="14" cy="14" r="11" stroke="currentColor" strokeWidth="1.4" />
      {status === "待办" ? (
        <path
          d="M14 7V14L18 17"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="1.8"
          pathLength="1"
        />
      ) : (
        <path
          d={status === "已完成" ? "M7 14l5 5Q18 9 26 3" : "M9 14.5H18"}
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2.6"
          pathLength="1"
        />
      )}
    </svg>
  );
}

function Ledger({ actions }: Pick<Stance, "actions">) {
  const pending = actions.filter((a) => a.status === "待办").length;
  const done = actions.filter((a) => a.status === "已完成").length;
  const dropped = actions.length - pending - done;
  return (
    <div className="j-ledger">
      <small>
        待办 {pending} 项{done > 0 && " · 已完成 " + done + " 项"}
        {dropped > 0 && " · 放弃 " + dropped + " 项"}
      </small>
      <span aria-hidden="true">
        {actions.map(({ id, status }) => (
          <i key={id} data-status={status} />
        ))}
      </span>
    </div>
  );
}

function Scripts({ d, update, a }: { a: Action } & Props) {
  const key = "message/" + a.id;
  const guess = /招聘|HR|猎头/i.test(a.who)
    ? roles[0]
    : /主管|经理|领导|直属/.test(a.who)
      ? roles[1]
      : /同事|同学/.test(a.who)
        ? roles[2]
        : /家|伴侣|爱人/.test(a.who)
          ? roles[3]
          : roles[4];
  const role = d.answers[key] || guess;
  const purpose = d.answers[key + "/purpose"] || purposes[0];
  const messageKey = key + "/" + role + "/" + purpose;
  const manual = script(role, a.question, purpose);
  function updateMessage(k: string, v: string) {
    update((doc) => ({
      ...doc,
      ...(!doc.stance && !doc.draft
        ? { draft: { ...stance(doc), actions: [a] } }
        : {}),
      answers: { ...doc.answers, [k]: v },
    }));
    setFeedback("");
  }
  const text = d.answers[messageKey] ?? manual;
  const [feedback, setFeedback] = useState("");
  const insert = (v: string) => {
    if (v.length > 1000) {
      setFeedback("草稿最多保留 1000 字，请先缩短问题。");
      return;
    }
    updateMessage(messageKey, v);
  };
  return (
    <details className="j-script">
      <summary>准备沟通话术</summary>
      <div className="twocol">
        <Choice
          label="沟通对象"
          value={role}
          items={roles.map((r) => [r, r])}
          onChange={(v) => updateMessage(key, v)}
        />
        <Choice
          label="沟通目的"
          value={purpose}
          items={purposes.map((r) => [r, r])}
          onChange={(v) => updateMessage(key + "/purpose", v)}
        />
      </div>
      <Prompt label="可以直接发送的文字" value={text} change={insert} area />
      <div className="buttons">
        <button
          disabled={!text.trim()}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              setFeedback("已复制，请在发送前核对细节。");
            } catch {
              setFeedback("浏览器未允许复制，请选中上方文字手动复制。");
            }
          }}
        >
          复制话术
        </button>
        <button disabled={manual === text} onClick={() => insert(manual)}>
          恢复本地模板
        </button>
      </div>
      <small role="status">
        {feedback || "按对象和目的分别保留草稿，只会复制到剪贴板。"}
      </small>
      {a.question.trim() && a.who.trim() && (
        <AI
          d={d}
          task="communication"
          update={update}
          position={JSON.stringify({
            role,
            purpose,
            question: a.question,
            change: a.change,
            optionId: a.optionId || "",
          })}
          onMessage={insert}
        />
      )}
    </details>
  );
}

function canSeal(d: Doc, s: Stance) {
  return !!d.input.question.trim() && s.actions.every((a) => a.question.trim());
}

function Editor({
  d,
  update,
  s,
  setDraft,
  finish,
  cancel,
}: {
  s: Stance;
  setDraft: SetDraft;
  finish: () => void;
  cancel: () => void;
} & Props) {
  const [removed, setRemoved] = useState<{ a: Action; j: number }>();
  return (
    <div className="j-editor">
      <Choice
        label="当前立场"
        value={s.choice}
        items={choices(d.input)}
        onChange={(v) =>
          setDraft((x) => {
            x.choice = v;
          })
        }
      />
      <div className="twocol">
        <Prompt
          label="主要理由"
          area
          value={s.reason}
          change={(v) =>
            setDraft((x) => {
              x.reason = v;
            })
          }
          placeholder="最打动我的是……"
        />
        <Prompt
          label="愿意承担的代价"
          area
          value={s.cost}
          change={(v) =>
            setDraft((x) => {
              x.cost = v;
            })
          }
          placeholder="即使这意味着……"
        />
      </div>
      <Prompt
        label="什么会改变我的立场"
        area
        value={s.change}
        change={(v) =>
          setDraft((x) => {
            x.change = v;
          })
        }
        placeholder="如果核实后发现……"
      />
      <div className="j-ruler">
        <h3>接下来做什么</h3>
        <small>{s.actions.length} / 3</small>
      </div>
      {s.actions.map((a, j) => {
        const patch = (changes: Partial<Action>) =>
          setDraft((x) => {
            Object.assign(x.actions[j], changes);
          });
        const linked = d.input.facts.find((f) => f.id === a.target)?.option;
        return (
          <section className="j-editor-action" key={a.id}>
            <div className="j-ruler">
              <strong>
                <ActionMark status={a.status} />
                行动 0{j + 1}
              </strong>
              {s.actions.length > 1 && (
                <button
                  onClick={() => {
                    setRemoved({ a, j });
                    setDraft((x) => {
                      x.actions.splice(j, 1);
                    });
                  }}
                >
                  移除此行动
                </button>
              )}
            </div>
            <div className="twocol">
              <Choice
                label="关联哪个问题"
                value={a.target}
                items={fieldItems(d.input)}
                onChange={(v) =>
                  patch({
                    target: v,
                    optionId:
                      d.input.facts.find((f) => f.id === v)?.option ||
                      a.optionId,
                  })
                }
              />
              <Choice
                label="关联选项"
                value={linked || a.optionId || ""}
                items={options(d.input).filter(
                  ([id]) => !linked || id === linked,
                )}
                onChange={(v) => patch({ optionId: v || undefined })}
              />
            </div>
            <Prompt
              label="具体要问什么或做什么"
              value={a.question}
              change={(v) => patch({ question: v })}
              placeholder="例如，试用期每周需要到办公室几天？"
              area
            />
            <div className="twocol">
              <Prompt
                label="向谁核实"
                value={a.who}
                change={(v) => patch({ who: v })}
                placeholder="HR、未来主管或自己"
              />
              <Prompt
                label="回看日期"
                type="date"
                value={a.date}
                change={(v) => patch({ date: v })}
              />
            </div>
            <Prompt
              label="什么答案会影响判断"
              area
              value={a.change}
              change={(v) => patch({ change: v })}
              placeholder="例如，每周到岗超过三天，就需要考虑搬家"
            />
            <div className="j-flex">
              <Choice
                label="进展"
                value={a.status}
                items={["待办", "已完成", "放弃"].map((v) => [v, v])}
                onChange={(v) => patch({ status: v as Action["status"] })}
              />
              {a.date && (
                <button onClick={() => calendar(a.date, a.question)}>
                  <CalendarPlus aria-hidden="true" />
                  下载日历提醒
                </button>
              )}
            </div>
            {a.status !== "待办" && (
              <Prompt
                label="得到的答案、证据或放弃原因"
                value={a.evidence}
                area
                max={14000}
                change={(v) => patch({ evidence: v })}
              />
            )}
            {a.question.trim() && <Scripts d={d} update={update} a={a} />}
          </section>
        );
      })}
      {removed && s.actions.length < 3 && (
        <button
          onClick={() => {
            setDraft((x) => {
              x.actions.splice(removed.j, 0, removed.a);
            });
            setRemoved(undefined);
          }}
        >
          撤销移除
        </button>
      )}
      <div className="buttons">
        <button
          className="primary"
          onClick={finish}
          data-foley={canSeal(d, s) ? "stamp" : undefined}
        >
          <Stamp aria-hidden="true" />
          确认立场与行动
        </button>
        {s.actions.length < 3 && (
          <button
            onClick={() => {
              const action = { ...blankAction(d), question: "" };
              setDraft((x) => {
                x.actions.push(action);
              });
            }}
          >
            ＋ 添加行动
          </button>
        )}
        {d.stance && <button onClick={cancel}>放弃本次修改</button>}
      </div>
    </div>
  );
}

function Sheet({
  d,
  update,
  s,
  edit,
  persist,
  sealed,
}: {
  s: Stance;
  edit: () => void;
  persist: () => void;
  sealed: boolean;
} & Props) {
  const [open, setOpen] = useState("");
  const [receipt, setReceipt] = useState<{ rev: string; id: string }>();
  const recorded = receipt?.rev === d.rev ? receipt.id : undefined;
  const completed = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    if (recorded) {
      completed.current?.focus({ preventScroll: true });
      completed.current?.scrollIntoView({ block: "nearest" });
    }
  }, [recorded]);
  const latest = d.history
    .slice()
    .reverse()
    .find((e) => e.stance);
  return (
    <>
      <article className="j-paper" data-sealed={sealed}>
        <div className="j-ruler">
          <small>我的决定 · 第 {d.history.length + 1} 版</small>
          <button onClick={edit}>
            <PenLine aria-hidden="true" />
            编辑手记
          </button>
        </div>
        <div className="j-choice">
          <h3>{positionName(d.input, s.choice)}</h3>
          <Imprint />
        </div>
        {latest?.stance && (
          <p className="hint">
            上次确认的立场为「{positionName(latest.input, latest.stance.choice)}
            」
          </p>
        )}
        <dl>
          <dt>主要理由</dt>
          <dd>{s.reason || "暂未记录"}</dd>
          <dt>愿意承担的代价</dt>
          <dd>{s.cost || "暂未记录"}</dd>
          <dt>改变立场的条件</dt>
          <dd>{s.change || "暂未记录"}</dd>
          {d.input.doubt && (
            <>
              <dt>关键未知</dt>
              <dd>{d.input.doubt}</dd>
            </>
          )}
          {d.input.deadline && (
            <>
              <dt>决定日期</dt>
              <dd>{d.input.deadline}</dd>
            </>
          )}
        </dl>
        <div className="j-ruler">
          <h4>行动清单</h4>
          <Ledger actions={s.actions} />
        </div>
        {s.actions.map((a, j) => (
          <div key={a.id} className="j-task" data-status={a.status}>
            <div className="j-task-note">
              <ActionMark status={a.status} />
              <small>
                0{j + 1}　{a.status}　{a.date && "回看 " + a.date}
              </small>
              <h4 tabIndex={-1} ref={recorded === a.id ? completed : undefined}>
                {a.question}
              </h4>
              <p>
                {[a.who && "向 " + a.who + " 核实", a.change]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {a.evidence && <blockquote>{a.evidence}</blockquote>}
              {(a.target !== "doubt" || a.optionId) && (
                <small>{taskScope(d.input, a)}</small>
              )}
            </div>
            {a.status === "待办" && (
              <>
                <div className="buttons">
                  <button
                    aria-expanded={open === a.id}
                    onClick={() => {
                      setReceipt(undefined);
                      setOpen(open === a.id ? "" : a.id);
                    }}
                  >
                    <ClipboardPenLine aria-hidden="true" />
                    {open === a.id ? "收起回访" : "记录答案"}
                  </button>
                  {a.date && (
                    <button onClick={() => calendar(a.date, a.question)}>
                      <CalendarPlus aria-hidden="true" />
                      下载日历提醒
                    </button>
                  )}
                </div>
                {open === a.id && (
                  <FollowUp
                    d={d}
                    update={update}
                    s={s}
                    inline={a}
                    onRecorded={(rev) => {
                      setReceipt({ rev, id: a.id });
                      setOpen("");
                    }}
                  />
                )}
                <Scripts d={d} update={update} a={a} />
              </>
            )}
          </div>
        ))}
        <p role="status">
          {recorded &&
          s.actions.some((a) => a.id === recorded && a.status === "已完成")
            ? "已完成这项行动，答案和立场可在修订历史中查看。"
            : ""}
        </p>
      </article>
      <div className="buttons">
        <button className="primary" onClick={persist}>
          <HardDriveDownload aria-hidden="true" />
          保存到本机以便回访
        </button>
      </div>
    </>
  );
}

function ScoreChanges({ before, after }: { before: Input; after: Input }) {
  const rows = results(before);
  return (
    <div className="j-changes">
      {results(after).map((r) => {
        const prior = rows.find((p) => p.id === r.id)?.text;
        return (
          <div key={r.id}>
            <strong>{r.name}</strong>
            <span>
              {prior && r.text !== prior ? prior + " → " : ""}
              {r.text}
              {prior === r.text ? "（不变）" : ""}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function FollowUp({
  d,
  update,
  s,
  inline,
  onRecorded,
}: { s: Stance; inline?: Action; onRecorded?: (rev: string) => void } & Props) {
  const [id, select] = useState("");
  const [preview, setPreview] = useState<{
    doc: Doc;
    from: string;
    action: string;
  }>();
  const [choice, choose] = useState("");
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState("");
  const [recorded, setRecorded] = useState("");
  const notice = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => {
    if (recorded && recorded === d.rev) {
      notice.current?.focus({ preventScroll: true });
      notice.current?.scrollIntoView({ block: "start" });
    }
  }, [recorded, d.rev]);
  const a =
    inline ||
    s.actions.find((a) => a.id === id) ||
    s.actions.find((a) => a.status === "待办") ||
    s.actions[0];
  const draft = evidenceDraft(d, a);
  const hard = d.input.hard.find((h) => h.id === draft.target);
  const criterion = d.input.criteria.find((c) => c.id === draft.target);
  const fact = d.input.facts.find((f) => f.id === draft.target);
  const proposed =
    preview?.from === d.rev && preview.action === a.id
      ? preview.doc
      : undefined;
  function patch(changes: Partial<Verification>) {
    setPreview(undefined);
    setMsg("");
    write(
      update,
      Object.fromEntries(
        Object.entries(changes).map(([key, v]) => [
          "verification/" + a.id + "/" + key,
          v,
        ]),
      ),
    );
  }
  function stage() {
    try {
      const doc = verify(d, a.id, draft);
      setPreview({ doc, from: d.rev, action: a.id });
      setReason(s.reason);
      choose("");
      setMsg("");
    } catch (err) {
      setMsg((err as Error).message);
    }
  }
  function apply() {
    if (!choice || !proposed?.stance) return;
    const next = {
      ...proposed,
      stance: { ...proposed.stance, choice, reason: reason.trim() },
    };
    update((doc) => {
      if (doc.rev !== d.rev || doc.draft) return doc;
      const answers = { ...doc.answers };
      for (const field of Object.keys(draft))
        delete answers["verification/" + a.id + "/" + field];
      return {
        ...doc,
        input: next.input,
        history: next.history,
        rev: next.rev,
        stance: next.stance,
        answers,
      };
    });
    setPreview(undefined);
    select("");
    setRecorded(next.rev);
    onRecorded?.(next.rev);
  }
  return (
    <section className="j-follow">
      {!inline && (
        <>
          {recorded === d.rev && (
            <p className="j-recorded" role="status" ref={notice} tabIndex={-1}>
              <ActionMark status="已完成" />
              已记录新答案和立场，可在修订历史中查看或恢复上一版。
            </p>
          )}
          <div className="j-ruler">
            <small>上次立场 · {positionName(d.input, s.choice)}</small>
            <Ledger actions={s.actions} />
          </div>
          <h3>{a.question}</h3>
          {a.change && <p>上次设定的判断条件为「{a.change}」</p>}
        </>
      )}
      {!inline && s.actions.length > 1 && (
        <Choice
          label="更新哪一项行动"
          value={a.id}
          items={s.actions.map((a) => [a.id, a.status + " · " + a.question])}
          onChange={(v) => {
            select(v);
            setPreview(undefined);
            setMsg("");
            setRecorded("");
          }}
        />
      )}
      {a.evidence && <blockquote>{a.evidence}</blockquote>}
      <Prompt
        label="核实结果或新增材料"
        value={draft.answer}
        area
        change={(v) => patch({ answer: v })}
        placeholder="记录原话、文件内容或自己的实际观察。"
      />
      <div className="twocol">
        <Prompt
          label="答案来源"
          value={draft.source}
          change={(v) => patch({ source: v })}
          placeholder="例如，主管的邮件"
        />
        <Choice
          label="更新到哪里"
          value={draft.target}
          items={[["", "仅追加材料"], ...fieldItems(d.input)]}
          onChange={(v) =>
            patch({
              target: v,
              value: "",
              optionId:
                d.input.facts.find((f) => f.id === v)?.option || draft.optionId,
            })
          }
        />
        <Choice
          label="适用选项"
          value={draft.optionId}
          items={options(d.input)
            .filter(([id]) => !fact?.option || id === fact.option)
            .map(([id, label]) => [
              id,
              !id && (criterion || hard) ? "请指定一个选项" : label,
            ])}
          onChange={(v) => patch({ optionId: v, value: "" })}
        />
        {hard && (
          <Choice
            label="核实后的条件状态"
            value={draft.value}
            items={[
              ["", "请确认"],
              ["通过", "通过"],
              ["不通过", "不通过"],
              ["未知", "仍然未知"],
            ]}
            onChange={(v) => patch({ value: v })}
          />
        )}
        {criterion && (
          <Prompt
            type="number"
            label="新评分（0–100）"
            value={draft.value}
            change={(v) => patch({ value: v })}
          />
        )}
        {draft.target === "doubt" && (
          <Prompt
            label="下一个关键未知"
            value={draft.nextDoubt}
            change={(v) => patch({ nextDoubt: v })}
            placeholder="留空即解决原问题"
          />
        )}
      </div>
      {criterion && (
        <p className="hint">
          原尺度 · {criterion.anchors || "尚未设置尺度，建议先仅追加材料。"}
        </p>
      )}
      {!proposed ? (
        <button
          className="primary"
          disabled={!draft.answer.trim()}
          onClick={stage}
        >
          预览这次变化
        </button>
      ) : (
        <div className="j-preview">
          <h4>确认后会发生什么</h4>
          <p>
            把这条答案记为已确认的个人陈述，并将该行动标为已完成。之前的记录仍可查看。
          </p>
          {diff(d, proposed).map((v, j) => (
            <p key={j}>{v}</p>
          ))}
          <ScoreChanges before={d.input} after={proposed.input} />
          <Choice
            label="得到答案后，我目前的立场"
            value={choice}
            items={[["", "请亲自选择"], ...choices(d.input)]}
            onChange={choose}
          />
          <Prompt
            label="现在的理由"
            area
            value={reason}
            change={setReason}
            placeholder="新信息怎样影响了我的判断？"
          />
          <div className="buttons">
            <button
              className="primary"
              disabled={!choice}
              onClick={apply}
              data-foley="check"
            >
              <CheckCheck aria-hidden="true" />
              确认新答案与立场
            </button>
            <button onClick={() => setPreview(undefined)}>取消预览</button>
          </div>
        </div>
      )}
      <p role="status">{msg}</p>
    </section>
  );
}

function History({ d, update }: Props) {
  const [show, setShow] = useState(5);
  const [restore, setRestore] = useState("");
  const versions = [
    ...d.history,
    {
      id: d.rev,
      time: d.updated,
      input: d.input,
      stance: d.stance,
      note: "当前修订",
    },
  ];
  return (
    <Section title={"立场、事实与修订历史 · " + versions.length + " 版"}>
      <ol className="j-history">
        {versions
          .slice(-show)
          .reverse()
          .map((entry, j) => {
            const index = versions.length - j - 1,
              old = versions[index - 1];
            return (
              <li key={entry.id}>
                <small>
                  第 {index + 1} 版 · {dateLabel(entry.time)}
                </small>
                <h4>{positionName(entry.input, entry.stance?.choice)}</h4>
                <p>{old?.note || "初始记录"}</p>
                {old && (
                  <details>
                    <summary>查看本版变化</summary>
                    {diff(old, entry).map((v, k) => (
                      <p key={k}>{v}</p>
                    ))}
                    <ScoreChanges before={old.input} after={entry.input} />
                  </details>
                )}
                <details>
                  <summary>查看当时的依据</summary>
                  <p>
                    {entry.input.question}　{entry.input.doubt}
                  </p>
                  {entry.stance && (
                    <>
                      <p>
                        {[
                          entry.stance.reason,
                          entry.stance.cost,
                          entry.stance.change,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      {entry.stance.actions.map((a) => (
                        <p key={a.id}>
                          {a.status} · {a.question}　{a.evidence}
                        </p>
                      ))}
                    </>
                  )}
                  {entry.input.facts.map((f) => (
                    <p key={f.id}>
                      {f.kind} · {f.text}　{f.source}
                    </p>
                  ))}
                </details>
                {j > 0 &&
                  !d.draft &&
                  (restore !== entry.id ? (
                    <button onClick={() => setRestore(entry.id)}>
                      恢复这一版
                    </button>
                  ) : (
                    <>
                      <p>
                        恢复本版的材料、选项、尺度与立场，当前版本和复盘仍将保留。
                      </p>
                      <div className="buttons">
                        <button
                          onClick={() => {
                            update((doc) =>
                              doc.rev !== d.rev || doc.draft
                                ? doc
                                : {
                                    ...doc,
                                    input: structuredClone(entry.input),
                                    pendingMaterials: doc.pendingMaterials?.map(
                                      (p) =>
                                        p.option &&
                                        !entry.input.options.some(
                                          (o) => o.id === p.option,
                                        )
                                          ? {
                                              ...p,
                                              option: "",
                                              selected: false,
                                            }
                                          : p,
                                    ),
                                    stance: structuredClone(entry.stance),
                                    history: [
                                      ...doc.history,
                                      snapshot(
                                        doc,
                                        "恢复第 " + (index + 1) + " 版",
                                      ),
                                    ],
                                    rev: uid(),
                                  },
                            );
                            setRestore("");
                          }}
                        >
                          确认恢复
                        </button>
                        <button onClick={() => setRestore("")}>取消</button>
                      </div>
                    </>
                  ))}
              </li>
            );
          })}
      </ol>
      {versions.length > show && (
        <button onClick={() => setShow(show + 5)}>更早的记录</button>
      )}
    </Section>
  );
}

export function Actions({
  d,
  update,
  returning,
  persist,
}: Props & { returning: boolean; persist: () => void }) {
  const fallback = useMemo(() => stance(d), [d.id, d.rev]);
  const [msg, setMsg] = useState("");
  const [sealed, setSealed] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const s = d.draft || d.stance || fallback;
  const editing = !d.stance || !!d.draft;
  useLayoutEffect(() => {
    if (sealed && !editing) {
      top.current?.querySelector("h2")?.focus({ preventScroll: true });
      top.current?.scrollIntoView({ block: "start" });
    }
  }, [sealed, editing]);
  const review = d.answers["journal/review"] || "";
  const setDraft: SetDraft = (change) => {
    setSealed(false);
    update((doc) => {
      const draft = structuredClone(doc.draft || doc.stance || fallback);
      change(draft);
      return { ...doc, draft };
    });
    setMsg("");
  };
  function save() {
    if (!canSeal(d, s)) {
      setMsg("先填写决定的问题，并给每项行动写一个具体问题。");
      return;
    }
    update((doc) => confirmStance(doc, structuredClone(s)));
    setSealed(true);
    setMsg("");
  }
  return (
    <div className="journal" ref={top}>
      <div className="heading j-heading">
        <div>
          <h2 tabIndex={-1}>{returning ? "带着新信息回来" : "我的决策手记"}</h2>
          <p>{d.input.question || "还需要先写下这次想做的决定。"}</p>
        </div>
        {(editing || returning) && <PenSketch />}
      </div>
      {returning && editing && (
        <p className="notice">先确认下面的立场与行动，再记录这一次的答案。</p>
      )}
      {editing ? (
        <Editor
          d={d}
          update={update}
          s={s}
          setDraft={setDraft}
          finish={save}
          cancel={() => {
            update((doc) => ({ ...doc, draft: undefined }));
            setMsg("");
          }}
        />
      ) : returning ? (
        <FollowUp d={d} update={update} s={s} />
      ) : (
        <Sheet
          d={d}
          update={update}
          s={s}
          edit={() => setDraft(() => {})}
          persist={persist}
          sealed={sealed}
        />
      )}
      <p role="status">{msg}</p>
      {!returning && (
        <AI
          d={d}
          task="next-step"
          update={update}
          position={JSON.stringify({
            choice: s.choice,
            reason: s.reason,
            change: s.change,
          })}
          onAsk={(
            optionId: string,
            target: string,
            question: string,
            who = "",
            change = "",
          ) => {
            const action = {
              ...blankAction(d),
              question,
              target,
              who,
              change,
              optionId: optionId || undefined,
            };
            if (
              s.actions.length === 3 &&
              s.actions.every((a) => a.question.trim())
            ) {
              setMsg("最多保留三项行动，请先移除一项。");
              return;
            }
            setDraft((x) => {
              const empty = x.actions.findIndex((a) => !a.question.trim());
              if (empty >= 0) x.actions[empty] = action;
              else x.actions.push(action);
            });
            top.current?.scrollIntoView({ block: "start" });
          }}
        />
      )}
      {returning && (
        <>
          <div className="j-review">
            <Prompt
              label="事后复盘"
              value={review}
              area
              change={(v) => write(update, { "journal/review": v })}
              placeholder="实际发生了什么？当时哪个假设成立了？"
            />
            <button
              disabled={!review.trim()}
              onClick={() =>
                update((doc) => ({
                  ...doc,
                  answers: { ...doc.answers, "journal/review": "" },
                  reviews: [
                    ...doc.reviews,
                    { text: review.trim(), time: now(), revision: doc.rev },
                  ],
                }))
              }
            >
              <PenLine aria-hidden="true" />
              保存复盘
            </button>
            {d.reviews
              .slice()
              .reverse()
              .map((r, j) => (
                <blockquote key={r.time + "-" + (d.reviews.length - j)}>
                  <small>
                    {dateLabel(r.time)} · 第{" "}
                    {[...d.history.map((e) => e.id), d.rev].indexOf(
                      r.revision,
                    ) + 1}{" "}
                    版
                  </small>
                  <p>{r.text}</p>
                </blockquote>
              ))}
          </div>
        </>
      )}
      <History d={d} update={update} />
    </div>
  );
}
