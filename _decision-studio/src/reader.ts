export type PageText = {
  page: number;
  text: string;
  preview: string;
  selected: boolean;
  issue?: string;
};
type Status = (s: string) => void;
const readerBase = () => import.meta.env.BASE_URL + "reader/";

// One local worker per file. Abort also settles the outstanding page read:
// tesseract.terminate() by itself can leave recognize() pending.
function createOcr(status: Status, signal: AbortSignal) {
  let worker: import("tesseract.js").Worker | undefined;
  async function close() {
    const previous = worker;
    worker = undefined;
    if (previous) await previous.terminate();
  }
  async function recognize(image: HTMLCanvasElement | Blob) {
    status("正在本机识别中英文…");
    signal.throwIfAborted();
    const { createWorker, OEM } = await import("tesseract.js");
    signal.throwIfAborted();
    const base = readerBase();
    worker ??= await createWorker(["chi_sim", "eng"], OEM.LSTM_ONLY, {
      workerPath: base + "worker.min.js",
      corePath: base,
      langPath: base,
      workerBlobURL: false,
    });
    signal.throwIfAborted();
    let onStop: () => void;
    const cancellation = new Promise<never>((_, reject) => {
      onStop = () => reject(signal.reason);
      signal.addEventListener("abort", onStop, { once: true });
    });
    try {
      const ret = await Promise.race([worker.recognize(image), cancellation]);
      signal.throwIfAborted();
      return ret.data.text.trim();
    } finally {
      signal.removeEventListener("abort", onStop!);
    }
  }
  return { recognize, close };
}

export async function recognizePage(
  preview: string,
  status: Status,
  signal: AbortSignal,
) {
  if (!preview.startsWith("blob:")) throw Error("原件已释放，请重新选择文件。");
  const image = await (await fetch(preview, { signal })).blob();
  const ocr = createOcr(status, signal);
  try {
    return await ocr.recognize(image);
  } finally {
    await ocr.close();
  }
}

export async function readMaterial(
  file: File,
  onPage: (p: PageText) => void,
  status: Status,
  signal: AbortSignal,
) {
  if (file.size > 25 * 1024 * 1024)
    throw Error("单个文件上限 25 MB，请按页拆分或手动摘录。");
  const base = readerBase();
  const ocr = createOcr(status, signal);
  async function emit(
    page: number,
    image: File | HTMLCanvasElement,
    text = "",
  ) {
    let issue = "";
    if (text.length < 8) {
      try {
        text = (await ocr.recognize(image)) || text;
      } catch {
        signal.throwIfAborted();
        await ocr.close();
        issue = "本页识别失败，可重试或手动摘录。";
      }
    }
    signal.throwIfAborted();
    const blob =
      image instanceof File
        ? image
        : await new Promise<Blob | null>((ok) =>
            image.toBlob(ok, "image/jpeg", 0.88),
          );
    signal.throwIfAborted();
    const preview = blob ? URL.createObjectURL(blob) : "";
    try {
      onPage({ page, text, preview, selected: !!text, issue });
    } catch (error) {
      if (preview) URL.revokeObjectURL(preview);
      throw error;
    }
  }
  try {
    if (
      /image\/(png|jpeg)/.test(file.type) ||
      /\.(png|jpe?g)$/i.test(file.name)
    ) {
      await emit(1, file);
      return;
    }
    if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf")
      throw Error("请选择 PNG、JPEG 或 PDF");
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = (
      await import("pdfjs-dist/build/pdf.worker.min.mjs?url")
    ).default;
    signal.throwIfAborted();
    const task = pdfjs.getDocument({
      data: await file.arrayBuffer(),
      cMapUrl: base + "cmaps/",
      cMapPacked: true,
      standardFontDataUrl: base + "standard_fonts/",
      wasmUrl: base + "wasm/",
      isEvalSupported: false,
    });
    try {
      const pdf = await task.promise;
      if (pdf.numPages > 40) throw Error("单份 PDF 上限 40 页，请拆分后导入。");
      for (let n = 1; n <= pdf.numPages; n++) {
        signal.throwIfAborted();
        status("正在读取第 " + n + " / " + pdf.numPages + " 页");
        const p = await pdf.getPage(n),
          vp = p.getViewport({ scale: 1 }),
          v = p.getViewport({
            scale: Math.min(2, 1700 / Math.max(vp.width, vp.height)),
          });
        const canvas = document.createElement("canvas");
        try {
          canvas.width = Math.ceil(v.width);
          canvas.height = Math.ceil(v.height);
          await p.render({ canvas, viewport: v }).promise;
          const content = await p.getTextContent();
          const text = content.items
            .map((x) => ("str" in x ? x.str + (x.hasEOL ? "\n" : " ") : ""))
            .join("")
            .trim();
          await emit(n, canvas, text);
        } finally {
          canvas.width = 0;
          p.cleanup();
        }
      }
    } finally {
      await task.destroy();
    }
  } finally {
    await ocr.close();
  }
}
