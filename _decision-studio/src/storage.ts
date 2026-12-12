import type { Doc } from "./domain";
import { readDoc } from "./schema";
const database = new Promise<IDBDatabase>((resolve, reject) => {
  const r = indexedDB.open("decision-rehearsal-v1", 1);
  r.onupgradeneeded = () => {
    for (const name of ["demo", "personal"])
      r.result.createObjectStore(name, { keyPath: "id" });
  };
  r.onsuccess = () => resolve(r.result);
  r.onerror = () => reject(Error("本机存储不可用"));
});
void database.catch(() => {});
export async function listDocs(mode: Doc["mode"]): Promise<Doc[]> {
  const db = await database;
  return new Promise((ok, no) => {
    const r = db.transaction(mode).objectStore(mode).getAll();
    r.onsuccess = () => {
      try {
        ok(
          r.result
            .map(readDoc)
            .sort((a, b) => b.updated.localeCompare(a.updated)),
        );
      } catch (e) {
        no(e);
      }
    };
    r.onerror = () => no(r.error);
  });
}
export async function writeDoc(d: Doc, expected: string | null) {
  readDoc(d);
  const db = await database;
  return new Promise<void>((ok, no) => {
    const t = db.transaction(d.mode, "readwrite"),
      s = t.objectStore(d.mode),
      r = s.get(d.id);
    r.onsuccess = () => {
      if ((r.result?.updated ?? null) !== expected) {
        t.abort();
        return;
      }
      s.put(d);
    };
    t.oncomplete = () => ok();
    t.onabort = () =>
      no(Error("另一窗口已修改或删除此记录，请先导出备份并刷新。"));
    t.onerror = () => no(Error("本机保存失败，可下载 JSON 备份。"));
  });
}
export async function dropDoc(d: Doc) {
  const db = await database;
  return new Promise<void>((ok, no) => {
    const t = db.transaction(d.mode, "readwrite");
    t.objectStore(d.mode).delete(d.id);
    t.oncomplete = () => ok();
    t.onerror = () => no(t.error);
  });
}
export function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type })),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
export function calendar(date: string, question: string) {
  const esc = (s: string) =>
    s
      .replaceAll("\\", "\\\\")
      .replaceAll("\n", "\\n")
      .replaceAll(",", "\\,")
      .replaceAll(";", "\\;")
      .replaceAll("\r", "");
  download(
    "决策回看.ics",
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Decision Lab//ZH",
      "BEGIN:VEVENT",
      "UID:" + crypto.randomUUID() + "@decision-lab",
      "DTSTAMP:" +
        new Date()
          .toISOString()
          .replace(/[-:]/g, "")
          .replace(/\.\d{3}/, ""),
      "DTSTART;VALUE=DATE:" + date.replaceAll("-", ""),
      "SUMMARY:" + esc(question),
      "END:VEVENT",
      "END:VCALENDAR",
      "",
    ].join("\r\n"),
    "text/calendar",
  );
}
