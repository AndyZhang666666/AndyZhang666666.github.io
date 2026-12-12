import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowUpRight,
  ArrowRight,
  BookOpen,
  NotebookPen,
  NotebookTabs,
  FolderOpen,
  Calculator,
  Scale,
  Sun,
  MessagesSquare,
  History,
  Save,
  Download,
  Plus,
  X,
  PenLine,
  FileText,
} from "lucide-react";
import {
  addOption,
  removeOption,
  edit,
  empty,
  blankAction,
  stance,
  targets,
  type Doc,
} from "./domain";
import { cases, makeCase } from "./cases";
import { Notebook } from "./Post";
import { Home, Guide } from "./Guide";
import { listDocs, writeDoc, dropDoc } from "./storage";
import { readDoc } from "./schema";
import { Field, Code, Section } from "./common";
import { Materials, type Change } from "./Materials";
import { Compare } from "./Compare";
import { CareerTools } from "./Career.tsx";
import { AI, cancelRuns, type Update } from "./AI";
import { ExperienceView, Challenge } from "./Experience";
import { Actions } from "./Actions";
import { Exporter } from "./Exporter";
import { noteChange, note, forgetStudy, StudyPanel } from "./study";
import { Stationery, DeskControls, FilmButton } from "./Studio";
import "./style.css";
import "./studio.css";
const sections = [
  ["看清差异", 0, 5, 1],
  ["试一试", 2, 6],
  ["做决定", 3, 4],
] as const;
const nav = [
  "选择与材料",
  "偏好比较",
  "平行生活",
  "决策手记",
  "回访复盘",
  "收入与时间",
  "挑战我的选择",
];
const icons = [
  FolderOpen,
  Scale,
  Sun,
  NotebookPen,
  History,
  Calculator,
  MessagesSquare,
];
function Setup({
  d,
  change,
  update,
  go,
}: {
  d: Doc;
  change: Change;
  update: Update;
  go: (n: number) => void;
}) {
  const i = d.input;
  return (
    <>
      <div className="heading setup-heading">
        <Notebook />
        <h2>把选择摆在一起</h2>
        <p>官网仅提供本机演练。截图、PDF 和手记在当前浏览器处理，不会上传。</p>
      </div>
      <Field
        label="我面临的选择"
        max={2000}
        value={i.question}
        placeholder="接下新岗位，还是等一次内部转岗？"
        onSave={(v) =>
          change((x) => {
            x.question = v;
          }, "修改问题")
        }
      />
      <div className="optionlist">
        {i.options.map((o, j) => (
          <div key={o.id} className="option">
            <Code n={j} />
            <Field
              label={"选项 " + "ABC"[j]}
              value={o.name}
              max={180}
              onSave={(v) =>
                change((x) => {
                  x.options[j].name = v.trim() || o.name;
                }, "修改选项")
              }
            />
            {i.options.length > 2 && (
              <button
                aria-label={"移除" + o.name}
                onClick={() => {
                  if (
                    confirm(
                      "将移除这个选项及其相关材料和评分。之前的版本仍会保留。",
                    )
                  )
                    change((x) => removeOption(x, o.id), "移除选项");
                }}
              >
                <X />
              </button>
            )}
          </div>
        ))}
      </div>
      <div className="line">
        {i.options.length < 3 && (
          <button
            className="textbutton"
            onClick={() => change(addOption, "加入第三选项")}
          >
            <Plus />
            加入第三个选项
          </button>
        )}
        <button className="textbutton" onClick={() => go(3)}>
          先记下行动
          <ArrowRight />
        </button>
      </div>
      <h3 className="rule">录用材料与沟通记录</h3>
      <Materials i={i} change={change} d={d} update={update} />
      <Section title="补充各选项的背景">
        {i.options.map((o, j) => (
          <Field
            key={o.id}
            label={o.name + " · 我知道的情况"}
            area
            value={o.detail}
            onSave={(v) =>
              change((x) => {
                x.options[j].detail = v;
              }, "补充选项描述")
            }
          />
        ))}
      </Section>
      <div className="fields">
        <Field
          label="眼下最想弄清的一件事"
          value={i.doubt}
          placeholder="哪条信息可能让你改主意？"
          onSave={(v) =>
            change((x) => {
              x.doubt = v;
            }, "更新关键未知")
          }
        />
        <Field
          label="决定期限（可选）"
          type="date"
          value={i.deadline}
          onSave={(v) =>
            change((x) => {
              x.deadline = v;
            }, "更新期限")
          }
        />
      </div>
      <AI d={d} task="draft" update={update} />
      <div className="buttons">
        <button className="primary" onClick={() => go(5)}>
          算收入与时间 <ArrowRight />
        </button>
        <button onClick={() => go(1)}>直接比较偏好</button>
      </div>
    </>
  );
}
function App() {
  const [page, setPage] = useState<"home" | "work" | "records">("home"),
    [d, setD] = useState<Doc | null>(null),
    [step, setStep] = useState(0),
    [docs, setDocs] = useState<Doc[]>([]),
    [msg, setMsg] = useState(""),
    [saving, setSaving] = useState(false),
    [exporting, setExport] = useState(false),
    [del, setDel] = useState<string | null>(null);
  const current = useRef<Doc | null>(null),
    versions = useRef(new Map<string, string>()),
    queue = useRef(Promise.resolve()),
    pendingWrites = useRef(0),
    enabled = useRef(new Set<string>()),
    head = useRef<HTMLElement>(null);
  async function refresh() {
    try {
      const groups = await Promise.all([
        listDocs("personal"),
        listDocs("demo"),
      ]);
      setDocs(groups.flat().sort((a, b) => b.updated.localeCompare(a.updated)));
    } catch (e) {
      setMsg((e as Error).message);
    }
  }
  useEffect(() => {
    const m = location.hash.match(
      /^#(personal|demo)\/([a-zA-Z0-9-]+)\/([0-6])$/,
    );
    if (m)
      void listDocs(m[1] as Doc["mode"])
        .then((all) => {
          const doc = all.find((x) => x.id === m[2]);
          if (doc && !current.current) open(doc, Number(m[3]), true);
        })
        .catch(() => {});
    else {
      const query = new URLSearchParams(location.search),
        pre = query.get("pick");
      if (query.get("mode") === "personal") open(empty());
      else if (pre === "A" || pre === "B") pick(pre === "A" ? 0 : 1);
    }
    void refresh();
  }, []);
  useEffect(() => {
    if (page !== "work" || !d || !enabled.current.has(d.id)) {
      history.replaceState(null, "", location.pathname + location.search);
      return;
    }
    history.replaceState(null, "", "#" + d.mode + "/" + d.id + "/" + step);
  }, [page, d, step, saving]);
  function enqueue(doc: Doc) {
    pendingWrites.current++;
    setSaving(true);
    queue.current = queue.current
      .then(async () => {
        if (!enabled.current.has(doc.id)) return;
        await writeDoc(doc, versions.current.get(doc.id) || null);
        versions.current.set(doc.id, doc.updated);
      })
      .catch((e) => {
        enabled.current.delete(doc.id);
        setMsg((e as Error).message);
      })
      .finally(() => {
        if (--pendingWrites.current === 0) {
          setSaving(false);
          void refresh();
        }
      });
  }
  function open(doc: Doc, n = 0, stored = false, imported = false) {
    if (stored) note(doc, "returned");
    else if (!imported) note(doc, "decision_started");
    current.current = doc;
    setD(doc);
    setPage("work");
    setStep(n);
    setExport(false);
    setMsg("");
    setDel(null);
    if (stored) {
      enabled.current.add(doc.id);
      versions.current.set(doc.id, doc.updated);
    }
    window.scrollTo(0, 0);
  }
  const update: Update = (fn) => {
    const prev = current.current;
    if (!prev) return;
    const fresh = fn(prev);
    if (fresh === prev) return;
    noteChange(prev, fresh);
    const doc = {
      ...fresh,
      updated: new Date(
        Math.max(Date.now(), Date.parse(prev.updated) + 1),
      ).toISOString(),
    };
    current.current = doc;
    setD(doc);
    if (enabled.current.has(doc.id)) enqueue(doc);
  };
  const change: Change = (fn, note) => update((doc) => edit(doc, fn, note));
  function save() {
    const doc = current.current;
    if (!doc) return;
    if (!enabled.current.has(doc.id)) {
      enabled.current.add(doc.id);
      enqueue(doc);
    }
    setMsg("记录会自动保存在当前浏览器。导出完整备份后可换设备恢复。");
  }
  function go(n: number) {
    setExport(false);
    setStep(n);
    if (current.current && n !== step && (n === 1 || n === 2))
      note(current.current, n === 1 ? "comparison_viewed" : "scenario_viewed");
    window.scrollTo(0, 0);
    setTimeout(() => {
      if (n < 7) head.current?.focus({ preventScroll: true });
      else
        (document.querySelector(".guide h1") as HTMLElement | null)?.focus({
          preventScroll: true,
        });
    }, 0);
  }
  function home() {
    history.replaceState(
      null,
      "",
      location.pathname + "?case=" + cases[n].slug,
    );
    setPage("home");
    setExport(false);
    setMsg("");
    setDel(null);
  }
  function records() {
    setPage("records");
    setMsg("");
    setDel(null);
    void refresh();
  }
  async function erase(doc: Doc) {
    enabled.current.delete(doc.id);
    await queue.current;
    cancelRuns(doc.id);
    try {
      await dropDoc(doc);
      forgetStudy(doc.id);
      versions.current.delete(doc.id);
      if (current.current?.id === doc.id) {
        current.current = null;
        setD(null);
      }
      setDel(null);
      records();
      await refresh();
      setMsg("本机记录及其所有版本已删除。");
    } catch (e) {
      setMsg((e as Error).message);
    }
  }
  async function importFile(f: File) {
    try {
      if (f.size > 20 * 1024 * 1024) throw Error("备份超过 20 MB");
      const doc = readDoc(JSON.parse(await f.text()));
      await queue.current;
      const existing = (await listDocs(doc.mode)).find((x) => x.id === doc.id);
      if (existing) {
        if (JSON.stringify(existing) === JSON.stringify(doc)) {
          open(existing, 4, true);
          return;
        }
        throw Error(
          "本机已存在同一决定的其他版本。请先备份并删除本机版本，再恢复。",
        );
      }
      open(doc, 0, false, true);
      setMsg("备份已恢复到本次会话，可选择保存在本机。");
    } catch (e) {
      setMsg((e as Error).message);
    }
  }
  const [n, setN] = useState(() =>
    Math.max(
      0,
      cases.findIndex(
        (c) => c.slug === new URLSearchParams(location.search).get("case"),
      ),
    ),
  );
  const chooseCase = (idx: number) => {
    setN(idx);
    history.replaceState(null, "", "?case=" + cases[idx].slug);
  };
  const saved = !!d && enabled.current.has(d.id);
  const guide = page === "work" && d && step >= 7 && d.mode === "demo";
  const resume = () => {
    setPage("work");
    setMsg("");
    window.scrollTo(0, 0);
  };
  function discard() {
    const prev = current.current;
    if (
      prev &&
      prev.mode === "personal" &&
      !enabled.current.has(prev.id) &&
      (prev.history.length ||
        prev.draft ||
        prev.stance ||
        prev.pendingMaterials?.length ||
        Object.keys(prev.answers).length)
    ) {
      if (!confirm("这份个人草稿还没有保存。要放弃草稿，开始新的选择吗？"))
        return false;
    }
    if (prev && !enabled.current.has(prev.id)) cancelRuns(prev.id);
    return true;
  }
  const personal = () => {
    if (discard()) open(empty());
  };
  const pick = (j: number) => {
    if (!discard()) return;
    const doc = makeCase(n);
    doc.answers.initial = doc.input.options[j]?.id || "先核实";
    open(doc, 7);
  };
  const ask = (optionId: string, target: string, question: string) => {
    if (!d) return;
    const draft = structuredClone(d.draft ?? d.stance ?? stance(d));
    const q = question.slice(0, 1000);
    if (
      !draft.actions.some((a) => a.question === q && a.optionId === optionId)
    ) {
      const a = {
        ...blankAction(d),
        question: q,
        target: targets(d.input).some((t) => t.id === target)
          ? target
          : "doubt",
        ...(optionId ? { optionId } : {}),
      };
      const k = draft.actions.findIndex((x) => !x.question.trim());
      if (!d.draft && !d.stance) draft.actions = [a];
      else if (k !== -1) draft.actions[k] = a;
      else if (draft.actions.length >= 3) {
        setMsg("手记中已有三项行动。请先移除一项再加入。");
        return;
      } else draft.actions.push(a);
      update((doc) => ({ ...doc, draft }));
    }
    go(3);
  };
  const work = page === "work" && d && step < 7;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);
  useEffect(() => {
    function warn(e: BeforeUnloadEvent) {
      const doc = current.current;
      if (
        saving ||
        (doc?.mode === "personal" &&
          !enabled.current.has(doc.id) &&
          (doc.history.length ||
            doc.stance ||
            doc.draft ||
            doc.pendingMaterials?.length))
      ) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [saving]);
  return (
    <>
      <a className="skip" href="#main">
        跳到内容
      </a>
      <Stationery />
      <header className="top">
        <div className="topinner">
          <button className="brand" aria-label="首页" onClick={home}>
            <span className="logo">
              <BookOpen />
              <i />
            </span>
            决策演练室 <span>Decision Studio</span>
          </button>
          <nav>
            {page === "home" && <FilmButton />}
            <DeskControls />
            {page === "records" && d ? (
              <button className="back-desk" onClick={resume}>
                返回工作区
              </button>
            ) : (
              <button className="library" onClick={records}>
                <NotebookTabs />
                我的手记{docs.length > 0 && <b>{docs.length}</b>}
              </button>
            )}
            {work ? (
              <>
                <button className="tool" onClick={save} disabled={saved}>
                  <Save />
                  {saving ? "保存中" : saved ? "已保存" : "保存到本机"}
                </button>
                <button
                  className="primary"
                  onClick={() => {
                    setExport(!exporting);
                    window.scrollTo(0, 0);
                  }}
                >
                  <Download />
                  {exporting ? "返回" : "导出 / 备份"}
                </button>
              </>
            ) : (
              <button className="primary" onClick={personal}>
                开始我的选择
                <ArrowUpRight />
              </button>
            )}
          </nav>
        </div>
      </header>
      {msg && (
        <div className="message" role="status">
          {msg}
          <button aria-label="关闭提示" onClick={() => setMsg("")}>
            <X />
          </button>
        </div>
      )}
      {page === "home" && (
        <Home
          n={n}
          select={chooseCase}
          pick={pick}
          personal={personal}
          resume={
            d
              ? resume
              : docs[0]
                ? () => open(docs[0], docs[0].stance ? 4 : 0, true)
                : undefined
          }
        />
      )}
      {guide && d && (
        <Guide
          key={d.id}
          d={d}
          update={update}
          go={go}
          step={step}
          home={home}
          personal={personal}
        />
      )}
      {page === "records" && (
        <main className="records" id="main">
          <div className="heading">
            <h1>我的手记</h1>
            <p>只在当前浏览器里保存。换设备前，可以导出一份完整备份。</p>
          </div>
          <div className="buttons">
            <button className="primary" onClick={personal}>
              <Plus />
              开始我的选择
            </button>
            <label className="filepick">
              恢复 JSON 备份
              <input
                type="file"
                accept=".json"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f && discard()) void importFile(f);
                  e.target.value = "";
                }}
              />
            </label>
            {d && !saved && (
              <button onClick={resume}>返回本次未保存的草稿</button>
            )}
          </div>
          {!docs.length && (
            <div className="empty">
              <Notebook />
              <h2>还没有保存在本机的决定</h2>
              <p>在工作区点击「保存到本机」，下次就能从这里继续。</p>
            </div>
          )}
          {docs.map((doc) => (
            <article className="record" key={doc.id}>
              <small>
                {doc.mode === "demo" ? "虚构案例" : "个人选择"} ·{" "}
                {new Date(doc.updated).toLocaleString("zh-CN")} ·{" "}
                {doc.history.length + 1} 版
              </small>
              <h3>{doc.input.question || "未命名的选择"}</h3>
              <p>
                {(doc.draft || doc.stance)?.actions.find(
                  (a) => a.status === "待办",
                )?.question || doc.input.doubt}
              </p>
              <div className="buttons">
                <button
                  onClick={() => {
                    if (doc.id === d?.id || discard())
                      open(
                        doc.id === d?.id ? d : doc,
                        doc.stance && !doc.draft ? 4 : 0,
                        true,
                      );
                  }}
                >
                  {doc.stance && !doc.draft ? "继续回访" : "继续整理"}
                </button>
                <button onClick={() => setDel(doc.id)}>删除</button>
              </div>
              {del === doc.id && (
                <p role="alert">
                  将删除此决定的全部历史。{" "}
                  <button onClick={() => void erase(doc)}>
                    确认删除此决定
                  </button>{" "}
                  <button onClick={() => setDel(null)}>保留</button>
                </p>
              )}
            </article>
          ))}
          <StudyPanel />
        </main>
      )}
      {work && d && (
        <main className="workspace" id="main" key={d.id}>
          <aside className="side">
            <small>
              {d.mode === "demo" ? "虚构案例" : "个人选择"} ·{" "}
              {saved ? "本机保存" : "仅本次会话"}
            </small>
            <h3>{d.input.question || "新的职业选择"}</h3>
            <nav>
              {sections.map(([group, ...ids]) => (
                <div key={group}>
                  <small>{group}</small>
                  {ids.map((id) => {
                    const Icon = icons[id];
                    return (
                      <button
                        key={id}
                        aria-current={
                          !exporting && step === id ? "page" : undefined
                        }
                        onClick={() => go(id)}
                      >
                        <Icon />
                        {nav[id]}
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>
            {d.mode === "demo" && (
              <button className="textbutton" onClick={personal}>
                <PenLine />
                换成我的选择
              </button>
            )}
          </aside>
          <div className="main-paper">
            <div className="tiny-nav">
              <select
                aria-label="切换工具"
                value={step}
                onChange={(e) => go(Number(e.target.value))}
              >
                {sections.map(([name, ...ids]) => (
                  <optgroup key={name} label={name}>
                    {ids.map((id) => (
                      <option value={id} key={id}>
                        {nav[id]}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <small>
                {d.mode === "demo" ? "虚构案例" : "个人选择"} ·{" "}
                {saved ? "本机保存" : "仅本次会话"}
              </small>
            </div>
            <section
              tabIndex={-1}
              ref={head}
              className="workbody"
              key={exporting ? "export" : step}
            >
              {exporting ? (
                <Exporter d={d} onClose={() => setExport(false)} />
              ) : (
                <>
                  {d.mode === "demo" && (
                    <div className="demo-label">
                      虚构案例 · 数据与生活片段仅供演练{" "}
                      {d.revealed &&
                        d.answers.branch &&
                        d.draft &&
                        !d.stance &&
                        d.history.length === 1 &&
                        d.input.options.length === 2 && (
                          <button className="textbutton" onClick={() => go(10)}>
                            返回再选择
                            <ArrowRight />
                          </button>
                        )}
                    </div>
                  )}
                  {step === 0 && (
                    <Setup d={d} change={change} update={update} go={go} />
                  )}
                  {step === 1 && (
                    <Compare i={d.input} change={change} onAsk={ask} />
                  )}
                  {step === 5 && <CareerTools i={d.input} change={change} />}
                  {step === 2 && (
                    <ExperienceView
                      onSkip={() => go(3)}
                      d={d}
                      update={update}
                      onAsk={ask}
                    />
                  )}
                  {step === 6 && (
                    <Challenge d={d} update={update} onAsk={ask} />
                  )}
                  {(step === 3 || step === 4) && (
                    <Actions
                      d={d}
                      update={update}
                      returning={step === 4}
                      persist={save}
                    />
                  )}
                  {step !== 0 && step !== 4 && (
                    <div className="after">
                      <button onClick={() => go(0)}>返回材料</button>
                      <button
                        className="primary"
                        onClick={() => go([5, 2, 6, 4, 0, 1, 3][step])}
                      >
                        {nav[[5, 2, 6, 4, 0, 1, 3][step]]}
                        <ArrowRight />
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>
          </div>
          <nav className="dock">
            {sections.map(([s, ...ids]) => (
              <button
                key={s}
                aria-pressed={ids.some((id) => id === step)}
                onClick={() => go(ids[0])}
              >
                {s}
              </button>
            ))}
            <button onClick={() => go(3)}>
              <NotebookPen />
              手记
            </button>
          </nav>
        </main>
      )}
      <footer>
        <span>
          Decision Studio <span> / </span> 职业选择演练
        </span>
        <div>
          <a href="method.html" target="_blank" rel="noopener">
            <FileText />
            设计过程
          </a>
          <a href="method.html#replay" target="_blank" rel="noopener">
            AI 演示 <ArrowUpRight />
          </a>
        </div>
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
