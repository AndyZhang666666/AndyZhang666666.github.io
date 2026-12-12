import { useEffect, useRef, useState } from "react";
import { readMaterial, recognizePage } from "./reader";
import { edit, now, uid, type Doc, type Fact, type Input } from "./domain";
import { Choice, Field, Section } from "./common";
import type { Update } from "./AI";
import { clauses, guessTerm, possibleConflicts, terms } from "./offerTerms";
import "./materials.css";

export type Change = (fn: (i: Input) => void, note: string) => void;
type Pending = NonNullable<Doc["pendingMaterials"]>[number];
type Items = [string, string][];
const kindItems: Items = ["摘录", "陈述", "假设", "未知"].map((v) => [v, v]);
const MANUAL = "manual-entry";
function TermSelect({
  term,
  onChange,
  auto,
}: {
  term: string;
  onChange: (s: string) => void;
  auto?: string;
}) {
  const records = term && !terms.includes(term) ? [term, ...terms] : terms;
  return (
    <Choice
      label="Offer 条款"
      value={term}
      items={[
        ["", auto ? "建议归入 · " + auto : "未分类"],
        ...records.map((s): [string, string] => [s, s]),
      ]}
      onChange={onChange}
    />
  );
}

function PagePreview({
  url,
  label,
  onClose,
}: {
  url: string;
  label: string;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [scale, setScale] = useState(100);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className="material-viewer"
      ref={dialog}
      aria-label={label}
      onCancel={onClose}
    >
      <div className="buttons">
        <button disabled={scale <= 50} onClick={() => setScale((v) => v - 25)}>
          缩小
        </button>
        <button aria-label="恢复原始尺寸" onClick={() => setScale(100)}>
          {scale}%
        </button>
        <button disabled={scale >= 300} onClick={() => setScale((v) => v + 25)}>
          放大
        </button>
        <button className="primary" onClick={onClose}>
          关闭
        </button>
      </div>
      <div tabIndex={0} role="region" aria-label="可滚动的原件">
        <img style={{ width: scale + "%" }} src={url} alt={label} />
      </div>
    </dialog>
  );
}

function FactLedger({
  i,
  change,
  options,
}: {
  i: Input;
  change: Change;
  options: Items;
}) {
  const [filter, setFilter] = useState("*");
  const [query, setQuery] = useState("");
  const name = (id: string) =>
    options.find(([key]) => key === id)?.[1] || "共同材料";
  const groups = possibleConflicts(i.facts);
  const display = i.facts.filter(
    (f) =>
      (filter === "*" || filter === f.option) &&
      [f.term, f.source, f.kind, f.text]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  function modify(f: Fact, patch: Partial<Fact>) {
    change(
      (x) => {
        const item = x.facts.find((other) => other.id === f.id);
        if (!item) return;
        Object.assign(item, { confirmed: false }, patch);
        // A common source can become option-specific when corrected.
        for (const c of x.criteria)
          for (const [key, r] of Object.entries(c.ratings)) {
            if (r.factId === item.id && item.option && item.option !== key) {
              delete r.factId;
              r.confirmed = false;
            }
          }
      },
      patch.confirmed ? "重新确认材料" : "修改材料，待重新确认",
    );
  }
  return (
    <>
      {groups.map((group) => {
        const first = group[0];
        const doubt =
          name(first.option) +
          "的" +
          first.term +
          "有不同说法，请问以哪份书面约定为准？";
        return (
          <div className="notice material-conflict" key={first.id}>
            <strong>
              {name(first.option)} · {first.term} 有 {group.length} 种表述
            </strong>
            <p className="hint">请核对适用时间、单位和条件，确认是否冲突。</p>
            {group.map((f) => (
              <p key={f.id}>
                <b>
                  {f.source || "本人填写"}
                  {f.page ? " · 第 " + f.page + " 页" : ""}
                </b>
                　{f.text}
              </p>
            ))}
            <button
              disabled={i.doubt === doubt}
              onClick={() =>
                change((x) => {
                  x.doubt = doubt;
                }, "把条款分歧列为待核实问题")
              }
            >
              {i.doubt === doubt
                ? "已列为关键未知"
                : i.doubt
                  ? "替换当前关键未知"
                  : "设为关键未知"}
            </button>
          </div>
        );
      })}
      <Section title={"已加入的材料（" + i.facts.length + "）"}>
        <div className="twocol">
          <Choice
            value={filter}
            onChange={setFilter}
            items={[["*", "全部归属"], ["", "共同材料"], ...options.slice(1)]}
            label="筛选选项"
          />
          <label className="field">
            <span>搜索材料</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="条款、原文或来源"
            />
          </label>
        </div>
        {!display.length && (
          <p className="hint">没有匹配的条目。可以更换筛选条件。</p>
        )}
        {display.map((f) => (
          <div className="entry" key={f.id}>
            <small>
              {f.confirmed ? "已确认" : "待确认"} · {name(f.option)} · {f.kind}{" "}
              · {f.term || "未分类"} · {f.source || "本人填写"}{" "}
              {f.page ? "第 " + f.page + " 页" : ""}
            </small>
            <Field
              label="内容"
              value={f.text}
              area
              max={14000}
              onSave={(text) => modify(f, { text })}
            />
            <Section title="调整归属、来源与条款">
              <div className="twocol">
                <Choice
                  label="材料归属"
                  value={f.option}
                  items={options}
                  onChange={(option) => modify(f, { option })}
                />
                <Choice
                  label="材料性质"
                  value={f.kind}
                  items={kindItems}
                  onChange={(kind) => modify(f, { kind: kind as Fact["kind"] })}
                />
                <TermSelect
                  term={f.term || ""}
                  onChange={(term) => modify(f, { term })}
                />
                <Field
                  label="来源"
                  value={f.source}
                  onSave={(source) => modify(f, { source })}
                />
              </div>
            </Section>
            <div className="buttons">
              <label>
                <input
                  type="checkbox"
                  disabled={!f.text.trim()}
                  checked={f.confirmed}
                  onChange={(e) => modify(f, { confirmed: e.target.checked })}
                />{" "}
                本人确认
              </label>
              <button
                onClick={() =>
                  change((x) => {
                    x.facts = x.facts.filter((other) => other.id !== f.id);
                  }, "移除材料")
                }
              >
                移除
              </button>
            </div>
          </div>
        ))}
      </Section>
    </>
  );
}

export function Materials({
  i,
  change,
  d,
  update,
}: {
  i: Input;
  change: Change;
  d?: Doc;
  update?: Update;
}) {
  const [local, setLocal] = useState<Pending[]>([]),
    [view, setView] = useState(""),
    [msg, setMsg] = useState(""),
    [warnings, setWarnings] = useState<string[]>([]),
    [retry, setRetry] = useState<{ id: string; text: string } | null>(null),
    [busy, setBusy] = useState(false);
  const controller = useRef<AbortController | null>(null),
    urls = useRef(new Map<string, string>());
  const pending = d && update ? (d.pendingMaterials ?? []) : local;
  const pages = pending.filter((p) => p.id !== MANUAL);
  const manualEntry = pending.find((p) => p.id === MANUAL);
  const {
    source = "",
    text = "",
    term = "",
    kind = "摘录",
    option: opt = "",
  } = manualEntry ?? {};
  const selected = pages.filter((p) => p.selected);
  const viewer = pages.find((p) => p.id === view);
  const options: Items = [
    ["", "所有选项"],
    ...i.options.map((o): [string, string] => [o.id, o.name]),
  ];
  const option = i.options.some((o) => o.id === opt) ? opt : "";
  const split = clauses(text);
  const auto = split.length === 1 ? guessTerm(text) : "";
  const review = (fn: (ps: Pending[]) => Pending[]) => {
    if (d && update)
      update((doc) =>
        doc.id === d.id
          ? {
              ...doc,
              pendingMaterials: fn(doc.pendingMaterials ?? []).map((p) =>
                !p.option || doc.input.options.some((o) => o.id === p.option)
                  ? p
                  : { ...p, option: "", selected: false },
              ),
              updated: now(),
            }
          : doc,
      );
    else setLocal(fn);
  };
  const patch = (id: string, fields: Partial<Pending>) =>
    review((ps) => ps.map((p) => (p.id === id ? { ...p, ...fields } : p)));
  function writeEntry(fields: Partial<Pending>) {
    review((ps) => {
      const row = ps.find((p) => p.id === MANUAL) ?? {
        id: MANUAL,
        page: 0,
        source: "",
        text: "",
        term: "",
        option: "",
        selected: false,
      };
      const rest = ps.filter((p) => p.id !== MANUAL);
      return rest.length < 200 ? [...rest, { ...row, ...fields }] : rest;
    });
  }
  function release(key: string) {
    const url = urls.current.get(key);
    urls.current.delete(key);
    if (url && ![...urls.current.values()].includes(url))
      URL.revokeObjectURL(url);
  }
  useEffect(() => {
    const previews = urls.current;
    return () => {
      controller.current?.abort();
      for (const url of new Set(previews.values())) URL.revokeObjectURL(url);
      previews.clear();
    };
  }, [d?.id]);
  function begin() {
    controller.current?.abort();
    controller.current = new AbortController();
    setBusy(true);
    setWarnings([]);
    return controller.current.signal;
  }
  function end(signal: AbortSignal) {
    if (controller.current?.signal === signal) setBusy(false);
  }
  async function load(files: File[]) {
    const signal = begin();
    setMsg("正在读取材料…");
    let count = pending.length;
    const problems: string[] = [];
    try {
      for (const [j, file] of files.entries()) {
        if (signal.aborted) break;
        if (count >= 200) {
          problems.push(
            "待校对最多 200 条，请先确认已读材料，再导入剩余文件。",
          );
          break;
        }
        const prefix = j + 1 + " / " + files.length + " · " + file.name + "　";
        const status = (s: string) => {
          if (!signal.aborted) setMsg(prefix + s);
        };
        status("正在打开…");
        try {
          await readMaterial(
            file,
            (p) => {
              signal.throwIfAborted();
              if (count >= 200)
                throw Error("待校对最多 200 条，请先确认已读材料。");
              const id = uid();
              if (p.preview) urls.current.set(id, p.preview);
              const line = prefix + "第 " + p.page + " 页";
              const long = p.text.length > 14000;
              if (long)
                problems.push(
                  line + " 超过 14,000 字。仅保留开头，请对照原件补录。",
                );
              if (p.issue) problems.push(line + " " + p.issue);
              const row: Pending = {
                id,
                option,
                kind,
                source: (source && files.length === 1
                  ? source
                  : file.name
                ).slice(0, 1000),
                page: p.page,
                text: p.text.slice(0, 14000),
                selected: p.selected && !long,
                term:
                  term ||
                  (clauses(p.text).length === 1 ? guessTerm(p.text) : ""),
              };
              count++;
              review((ps) => [...ps, row]);
            },
            status,
            signal,
          );
        } catch (e) {
          if (!signal.aborted)
            problems.push(
              file.name +
                " · " +
                ((e as Error).message || "文件无法打开，可手动摘录。"),
            );
        }
      }
      if (!signal.aborted) {
        setWarnings(problems);
        setMsg(
          count > pending.length
            ? "已读取 " +
                (count - pending.length) +
                " 页，请核对数字、单位与归属。"
            : "没有可读取的页，可改用粘贴文字。",
        );
      }
    } finally {
      end(signal);
    }
  }
  async function retryPage(id: string) {
    const url = urls.current.get(id);
    if (!url) return;
    const signal = begin();
    setRetry(null);
    try {
      const result = await recognizePage(url, setMsg, signal);
      if (signal.aborted) return;
      if (!result || result.length > 14000)
        throw Error(
          "本页未识别到可用文字，或超过 14,000 字。原校对文字已保留。",
        );
      setRetry({ id, text: result });
      setMsg("识别完成，请对照后决定是否替换。");
    } catch (e) {
      if (!signal.aborted)
        setMsg("重试未完成，原校对文字已保留。可对照原件手动摘录。");
    } finally {
      end(signal);
    }
  }
  function confirm(rows: Pending[], fromFile = false) {
    if (!rows.length || rows.some((p) => !p.text.trim())) {
      setMsg("请勾选有内容的条目，先补全空白摘录。");
      return;
    }
    if (i.facts.length + rows.length > 200) {
      setMsg("每个决定最多 200 条材料，请减少选择。");
      return;
    }
    const facts: Fact[] = rows.map((p) => ({
      id: uid(),
      option: p.option,
      source: p.source,
      page: p.page,
      term: p.term,
      kind: p.kind ?? "摘录",
      text: p.text.trim(),
      confirmed: true,
    }));
    const ids = new Set(rows.map((p) => p.id));
    const append = (input: Input) => {
      input.facts.push(...facts);
    };
    const note = "本人核对并加入 " + rows.length + " 条材料";
    if (d && update) {
      update((doc) =>
        doc.id === d.id
          ? {
              ...edit(doc, append, note),
              pendingMaterials: (doc.pendingMaterials ?? []).filter(
                (p) => !ids.has(p.id),
              ),
            }
          : doc,
      );
    } else {
      change(append, note);
      setLocal((ps) => ps.filter((p) => !ids.has(p.id)));
    }
    if (fromFile) for (const id of ids) release(id);
    setMsg(
      "已加入 " +
        rows.length +
        " 条材料" +
        (fromFile && pages.length > rows.length
          ? "，未选条目保留在校对区。"
          : "。"),
    );
  }
  function separate(row: Pending) {
    const pieces = clauses(row.text);
    if (!pieces.length) {
      setMsg("请粘贴至少一条有内容的材料。");
      return;
    }
    if (pending.length + pieces.length - 1 > 200) {
      setMsg("分拆后超过 200 条，请缩短文字后再试。");
      return;
    }
    const next = pieces.map((p) => ({
      ...row,
      id: uid(),
      text: p.text,
      term: p.term || row.term,
    }));
    const url = urls.current.get(row.id);
    if (url) for (const piece of next) urls.current.set(piece.id, url);
    release(row.id);
    review((ps) => ps.flatMap((p) => (p.id === row.id ? next : p)));
    setMsg(
      "已按原文分成 " +
        pieces.length +
        " 条，条款分类由本机关键词建议，请逐项核对。",
    );
  }
  const manual = (): Pending => ({
    id: MANUAL,
    source,
    text,
    term: term || auto,
    option,
    kind,
    page: 0,
    selected: true,
  });
  return (
    <div className="materials">
      <div className="material-loader">
        <label className="filepick">
          从截图或 PDF 读取
          <input
            type="file"
            multiple
            accept=".pdf,.png,.jpg,.jpeg"
            disabled={busy || pending.length >= 200}
            onChange={(e) => {
              const fs = Array.from(e.target.files ?? []);
              if (fs.length) void load(fs);
              e.target.value = "";
            }}
          />
        </label>
        <small>支持多选 · 每份上限 25 MB、40 页</small>
      </div>
      <p className="hint">
        浏览器本机识别，多文件分别以文件名为来源。原件仅在本次校对时保留，草稿只含文字和来源。可先删去姓名、电话和证件号。
      </p>
      {pending.length >= 200 && (
        <p className="notice">已到校对上限，请先确认或移除部分材料。</p>
      )}
      <fieldset
        className="material-form"
        disabled={busy || pages.length >= 200}
      >
        <div className="twocol">
          <Choice
            label="材料属于"
            value={option}
            items={options}
            onChange={(option) => writeEntry({ option })}
          />
          <Choice
            label="材料性质"
            value={kind}
            items={kindItems}
            onChange={(v) => writeEntry({ kind: v as Fact["kind"] })}
          />
          <label className="field">
            <span>来源名称或链接</span>
            <input
              value={source}
              maxLength={1000}
              onChange={(e) => writeEntry({ source: e.target.value })}
              placeholder="录用邮件、主管口述等"
            />
          </label>
          <TermSelect
            term={term}
            onChange={(term) => writeEntry({ term })}
            auto={auto}
          />
        </div>
        <label className="field">
          <span>粘贴文字</span>
          <textarea
            aria-label="粘贴文字"
            maxLength={14000}
            value={text}
            onChange={(e) => writeEntry({ text: e.target.value })}
            placeholder="例如，试用期三个月。每周到岗两天。"
          />
        </label>
        <div className="buttons">
          <button disabled={!text.trim()} onClick={() => confirm([manual()])}>
            确认并加入摘录
          </button>
          <button
            disabled={!text.trim() || busy}
            onClick={() => separate(manual())}
          >
            {split.length > 1
              ? "分成 " + split.length + " 条校对"
              : "加入待校对"}
          </button>
        </div>
      </fieldset>
      {busy && (
        <button
          onClick={() => {
            controller.current?.abort();
            setBusy(false);
            setMsg("已停止，已读条目仍可校对。");
          }}
        >
          停止读取
        </button>
      )}
      <p role="status">{msg}</p>
      {!!warnings.length && (
        <div className="notice" role="alert">
          {warnings.map((w, k) => (
            <p key={k}>{w}</p>
          ))}
        </div>
      )}
      {!!pages.length && (
        <>
          <div className="line">
            <strong>
              待校对 · 已选 {selected.length} / {pages.length}
            </strong>
            <button
              disabled={busy}
              onClick={() =>
                review((ps) =>
                  ps.map((p) => ({
                    ...p,
                    selected: selected.length !== pages.length,
                  })),
                )
              }
            >
              {selected.length === pages.length ? "取消全选" : "全部选中"}
            </button>
          </div>
          <p className="hint">
            分类由本机关键词建议，不会自动填入评分。未选条目留在草稿，只有本人确认的内容会加入材料。
          </p>
          {pages.map((p, j) => {
            const preview = urls.current.get(p.id),
              parts = clauses(p.text);
            return (
              <section className="pageproof" key={p.id}>
                <div>
                  <label>
                    <input
                      type="checkbox"
                      checked={p.selected}
                      onChange={(e) =>
                        patch(p.id, { selected: e.target.checked })
                      }
                    />{" "}
                    {p.page ? "第 " + p.page + " 页" : "文字 " + (j + 1)}
                  </label>
                  {preview ? (
                    <>
                      <button
                        className="material-thumb"
                        onClick={() => setView(p.id)}
                      >
                        <img
                          src={preview}
                          loading="lazy"
                          alt={p.source + " 第 " + p.page + " 页"}
                        />
                        放大对照
                      </button>
                      <button
                        disabled={busy}
                        onClick={() => void retryPage(p.id)}
                      >
                        重试识别
                      </button>
                    </>
                  ) : (
                    p.page > 0 && (
                      <p className="hint">原件已释放，仍可校对文字。</p>
                    )
                  )}
                </div>
                <div>
                  <div className="twocol">
                    <label className="field">
                      <span>来源</span>
                      <input
                        value={p.source}
                        maxLength={1000}
                        onChange={(e) =>
                          patch(p.id, { source: e.target.value })
                        }
                      />
                    </label>
                    <Choice
                      label="归属"
                      value={p.option}
                      items={options}
                      onChange={(option) => patch(p.id, { option })}
                    />
                    <TermSelect
                      term={p.term}
                      onChange={(term) => patch(p.id, { term })}
                    />
                    <Choice
                      label="性质"
                      value={p.kind ?? "摘录"}
                      items={kindItems}
                      onChange={(v) => patch(p.id, { kind: v as Fact["kind"] })}
                    />
                  </div>
                  <label className="field">
                    <span>校对文字</span>
                    <textarea
                      rows={4}
                      value={p.text}
                      maxLength={14000}
                      onChange={(e) => patch(p.id, { text: e.target.value })}
                    />
                  </label>
                  {retry?.id === p.id && (
                    <div className="notice">
                      <b>新识别结果</b>
                      <p>{retry.text}</p>
                      <div className="buttons">
                        <button
                          onClick={() => {
                            patch(p.id, { text: retry.text });
                            setRetry(null);
                          }}
                        >
                          替换校对文字
                        </button>
                        <button onClick={() => setRetry(null)}>保留原文</button>
                      </div>
                    </div>
                  )}
                  <div className="buttons">
                    {parts.length > 1 && (
                      <button disabled={busy} onClick={() => separate(p)}>
                        分成 {parts.length} 条校对
                      </button>
                    )}
                    <button
                      disabled={busy}
                      onClick={() => {
                        review((ps) => ps.filter((row) => row.id !== p.id));
                        release(p.id);
                        setMsg("已移除此条校对草稿。");
                      }}
                    >
                      移除此条
                    </button>
                  </div>
                </div>
              </section>
            );
          })}
          {!busy && (
            <button
              className="primary"
              disabled={!selected.length}
              onClick={() => confirm(selected, true)}
            >
              确认选中页并释放原件
            </button>
          )}
        </>
      )}
      {viewer && urls.current.has(view) && (
        <PagePreview
          label={viewer.source + " · 第 " + viewer.page + " 页"}
          url={urls.current.get(view)!}
          onClose={() => setView("")}
        />
      )}
      {!!i.facts.length && (
        <FactLedger i={i} change={change} options={options} />
      )}
    </div>
  );
}
