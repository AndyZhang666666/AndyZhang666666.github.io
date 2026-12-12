import { useMemo, useRef, useState } from "react";
import {
  Archive,
  Download,
  Eye,
  FileText,
  Printer,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { Doc } from "./domain";
import { download } from "./storage";
import { readout, sharingDefaults, type Sharing } from "./journalExport";
import "./journal.css";

const tooLong = "内容较长，请在预览中精简文字，或下载文字版保留全部内容。";
function renderCard(text: string) {
  if (text.length > 14000) throw Error(tooLong);
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw Error("当前浏览器不支持生成长图，请选择文字或 PDF。");
  const body = '30px "PingFang SC","Microsoft YaHei",sans-serif';
  const heading = 'bold 46px "Songti SC","Noto Serif CJK SC",serif';
  const subhead = 'bold 33px "PingFang SC","Microsoft YaHei",sans-serif';
  const blocks: {
    value: string;
    y: number;
    font: string;
    color: string;
    divider: boolean;
  }[] = [];
  let y = 192;
  for (const [index, raw] of text.split("\n").entries()) {
    const isLabel = /^(立场|比较|行动|依据)  ·  /.test(raw);
    if (!raw) {
      y += 22;
      continue;
    }
    const font = index === 0 ? heading : isLabel ? subhead : body;
    const lineHeight = index === 0 ? 68 : 51;
    const color = index === 0 || isLabel ? "#143b31" : "#303f38";
    context.font = font;
    let divider = isLabel;
    if (divider) y += 20;
    function record(value: string) {
      blocks.push({ value, y, font, color, divider });
      divider = false;
      y += lineHeight;
    }
    let line = "";
    for (const char of raw) {
      if (context.measureText(line + char).width > 910) {
        record(line);
        line = "";
      }
      line += char;
    }
    record(line);
    y += 12;
    if (y > 14800) throw Error(tooLong);
  }
  if (y > 14800) throw Error(tooLong);
  canvas.width = 1080;
  canvas.height = y + 80;
  const paper = context.createLinearGradient(0, 0, 1080, 850);
  paper.addColorStop(0, "#faf6e9");
  paper.addColorStop(0.6, "#fffef8");
  paper.addColorStop(1, "#fcfaf1");
  context.fillStyle = paper;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#183f35";
  context.fillRect(0, 0, canvas.width, 12);
  context.fillRect(80, 53, 54, 54);
  context.strokeStyle = "#fffdf6";
  context.lineWidth = 2;
  context.stroke(
    new Path2D(
      "M91 68 Q99 66 107 71 Q115 66 123 68 V91 Q115 89 107 94 Q99 89 91 91 Z M107 71 V94",
    ),
  );
  context.font = 'bold 25px "PingFang SC",sans-serif';
  context.fillText("决 策 演 练 室    /    决 策 手 记", 158, 90);
  context.fillStyle = "#906329";
  context.font = '22px "IBM Plex Mono",monospace';
  context.textAlign = "right";
  context.fillText("DECISION STUDIO", 1000, 89);
  context.textAlign = "left";
  context.fillStyle = "#d8ae65";
  context.fillRect(114, 63, 5, 15);
  context.fillRect(80, 131, 920, 2);
  context.fillRect(80, y + 12, 920, 2);
  for (const b of blocks) {
    if (b.divider) {
      context.fillStyle = "#d6d8c8";
      context.fillRect(80, b.y - 58, 920, 2);
      context.fillStyle = "#b98538";
      context.fillRect(80, b.y - 60, 72, 5);
    }
    context.font = b.font;
    context.fillStyle = b.color;
    context.fillText(b.value, 80, b.y);
  }
  return canvas;
}

async function longImage(canvas: HTMLCanvasElement) {
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (!blob) throw Error("生成图片失败，请精简预览后重试。");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "决策手记.png";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 3000);
}

// Only the edited text enters this document. The main UI and backup text are
// never sent to the print renderer, even when the app is embedded.
function printSheet(frame: HTMLIFrameElement, text: string) {
  if (text.length > 14000) throw Error(tooLong);
  const doc = frame.contentDocument;
  const win = frame.contentWindow;
  if (!doc || !win) throw Error("当前浏览器无法打开打印预览。");
  doc.title = "决策手记";
  const style = doc.createElement("style");
  style.textContent =
    "@page{size:A4 portrait;margin:14mm}*{box-sizing:border-box}html,body{margin:0;padding:0}body{width:181mm;font:15px/1.58 'PingFang SC','Microsoft YaHei',sans-serif;color:#183f35;white-space:pre-wrap;overflow-wrap:anywhere}header{font-size:0.88em;border-block:2px solid #183f35;padding:.6em 0;letter-spacing:.18em;margin-bottom:1.2em}h1{font:bold 1.8em/1.35 'Songti SC',serif;margin:0 0 .5em}";
  doc.head.replaceChildren(style);
  const header = doc.createElement("header"),
    title = doc.createElement("h1");
  header.textContent = "决策演练室  /  决策手记";
  const [heading, ...body] = text.split("\n");
  title.textContent = heading;
  doc.body.replaceChildren(header, title, doc.createTextNode(body.join("\n")));
  let size = 16;
  while (doc.body.offsetHeight > 995 && size > 10)
    doc.body.style.fontSize = --size + "px";
  if (doc.body.offsetHeight > 995) throw Error(tooLong);
  win.print();
}

export function Exporter({ d, onClose }: { d: Doc; onClose: () => void }) {
  const [share, setShare] = useState(() => sharingDefaults(d));
  const [edited, setEdited] = useState<string>();
  const [pending, setPending] = useState<Sharing>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [zoom, setZoom] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const proof = useRef<HTMLDialogElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const computed = useMemo(() => readout(d, share), [d, share]);
  const preview = edited ?? computed;
  const ready = !!preview.trim() && !pending && !busy;
  function inspect() {
    setMessage("");
    setZoom(false);
    try {
      const card = renderCard(preview);
      card.setAttribute("aria-label", preview);
      card.setAttribute("role", "img");
      page.current!.replaceChildren(card);
      proof.current!.showModal();
      page.current!.scrollTo(0, 0);
    } catch (error) {
      page.current?.replaceChildren();
      setMessage((error as Error).message);
    }
  }
  async function saveImage() {
    setBusy(true);
    try {
      const card = proof.current?.open && page.current?.querySelector("canvas");
      await longImage(card || renderCard(preview));
      setMessage("已生成长图，请查看浏览器下载。");
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setBusy(false);
      proof.current?.close();
    }
  }
  function change(options: Partial<Sharing>) {
    setMessage("");
    if (edited !== undefined && edited !== computed)
      setPending({ ...share, ...options });
    else {
      setShare({ ...share, ...options });
      setEdited(undefined);
    }
  }
  const checks = [
    ["names", "保留选项原名"],
    ["money", "保留金额"],
    ["sources", "包含来源摘录"],
  ] as const;
  return (
    <section className="journal-export">
      <div className="j-ruler">
        <h2>导出这份决定</h2>
        <button onClick={onClose}>关闭导出</button>
      </div>
      <p>
        文字、长图和 PDF
        都使用下面的预览。分享前，请逐行检查人名、公司简称和薪酬数字。
      </p>
      {!d.stance && (
        <p className="notice">
          当前还没有确认立场，手记草稿只包含在完整备份中。
        </p>
      )}
      {d.stance && d.draft && (
        <p className="notice">
          预览使用已确认的立场。编辑中的草稿会保留在完整备份中。
        </p>
      )}
      <div className="j-export-layout">
        <div>
          <div className="j-checks">
            {checks.map(([key, label]) => (
              <label className="checkrow" key={key}>
                <input
                  type="checkbox"
                  checked={share[key]}
                  disabled={!!pending}
                  onChange={(e) => change({ [key]: e.target.checked })}
                />
                {label}
              </label>
            ))}
          </div>
          {!share.names && (
            <details>
              <summary>自定义选项别名</summary>
              {share.aliases.map((alias, index) => (
                <label className="field" key={index}>
                  <span>{d.input.options[index].name}</span>
                  <input
                    type="text"
                    maxLength={50}
                    disabled={!!pending}
                    value={alias}
                    onChange={(e) =>
                      change({
                        aliases: share.aliases.map((v, j) =>
                          index === j ? e.target.value : v,
                        ),
                      })
                    }
                  />
                </label>
              ))}
            </details>
          )}
          {pending && (
            <div role="alert" className="notice">
              <p>更换导出设置会重建预览，覆盖你手动修改的文字。</p>
              <div className="buttons">
                <button
                  onClick={() => {
                    setShare(pending);
                    setEdited(undefined);
                    setPending(undefined);
                  }}
                >
                  重建预览
                </button>
                <button onClick={() => setPending(undefined)}>保留修改</button>
              </div>
            </div>
          )}
          <p className="hint">
            自动隐藏仅覆盖选项全名和常见金额写法。修改预览不会改动原记录。
          </p>
        </div>
        <div>
          <label className="field">
            <span>可读版预览</span>
            <textarea
              aria-label="可读版预览"
              rows={15}
              value={preview}
              onChange={(e) => {
                setEdited(e.target.value);
                setMessage("");
              }}
            />
          </label>
          <div className="buttons">
            <button className="primary" disabled={!ready} onClick={saveImage}>
              <Download aria-hidden="true" />
              {busy ? "正在生成…" : "下载长图 PNG"}
            </button>
            <button aria-haspopup="dialog" disabled={!ready} onClick={inspect}>
              <Eye aria-hidden="true" />
              预览长图
            </button>
            <button
              disabled={!ready}
              onClick={() => {
                setMessage("");
                try {
                  printSheet(frame.current!, preview);
                } catch (error) {
                  setMessage((error as Error).message);
                }
              }}
            >
              <Printer aria-hidden="true" />
              打印 / PDF
            </button>
            <button
              disabled={!ready}
              onClick={() =>
                download("决策手记.txt", preview, "text/plain;charset=utf-8")
              }
            >
              <FileText aria-hidden="true" />
              下载文字
            </button>
          </div>
          <p className="hint">在打印窗口选择“另存为 PDF”，纸张设为 A4。</p>
          <p role="status">{message}</p>
        </div>
      </div>
      <dialog
        ref={proof}
        className="j-proof"
        aria-label="手记长图预览"
        onClose={() => {
          if (!proof.current?.open) page.current?.replaceChildren();
        }}
      >
        <div className="j-proof-bar">
          <button onClick={() => proof.current?.close()}>
            <X aria-hidden="true" />
            关闭预览
          </button>
          <button
            className="j-zoom"
            aria-label={zoom ? "适应窗口" : "放大长图"}
            title={zoom ? "适应窗口" : "放大长图"}
            onClick={() => setZoom(!zoom)}
          >
            {zoom ? (
              <ZoomOut aria-hidden="true" />
            ) : (
              <ZoomIn aria-hidden="true" />
            )}
          </button>
          <button className="primary" onClick={saveImage} disabled={!ready}>
            <Download aria-hidden="true" />
            {busy ? "正在生成…" : "下载这张图"}
          </button>
        </div>
        <div
          className="j-proof-page"
          data-zoom={zoom}
          tabIndex={0}
          ref={page}
        />
      </dialog>
      <iframe
        className="j-print"
        ref={frame}
        tabIndex={-1}
        title="A4 打印版"
        aria-hidden="true"
      />
      <section className="j-backup">
        <h3>仅供自己恢复的完整备份</h3>
        <p>
          JSON
          含未隐藏的原文、材料摘录、草稿、历史版本与复盘。请妥善保管，不要直接转发。
        </p>
        <button
          onClick={() =>
            download(
              "决策备份.json",
              JSON.stringify(d, null, 2),
              "application/json",
            )
          }
        >
          <Archive aria-hidden="true" />
          下载含原文的 JSON
        </button>
      </section>
    </section>
  );
}
