import { mkdir, copyFile, cp, readFile, writeFile } from "node:fs/promises";
const out = "public/reader/";
await mkdir(out, { recursive: true });
for (const [src, name] of [
  ["tesseract.js/dist/worker.min.js", "worker.min.js"],
  ...["eng", "chi_sim"].map((l) => [
    "@tesseract.js-data/" + l + "/4.0.0_best_int/" + l + ".traineddata.gz",
    l + ".traineddata.gz",
  ]),
  ...["tesseract-core-lstm.wasm.js", "tesseract-core-simd-lstm.wasm.js"].map(
    (n) => ["tesseract.js-core/" + n, n],
  ),
])
  await copyFile("node_modules/" + src, out + name);
for (const dir of ["cmaps", "standard_fonts", "wasm"])
  await cp("node_modules/pdfjs-dist/" + dir, out + dir, { recursive: true });
let notices = "";
for (const pkg of [
  "react",
  "react-dom",
  "pdfjs-dist",
  "tesseract.js",
  "tesseract.js-core",
  "zod",
  "scheduler",
  "lucide-react",
  "@fontsource/ibm-plex-mono",
  "@fontsource-variable/instrument-sans",
]) {
  const file = pkg === "tesseract.js" ? "LICENSE.md" : "LICENSE";
  notices +=
    "\n\n" +
    pkg +
    "\n" +
    (await readFile("node_modules/" + pkg + "/" + file, "utf8"));
}
await writeFile(
  "public/THIRD_PARTY.txt",
  notices +
    "\nOCR language data: tessdata_best (Apache-2.0), eng and chi_sim.\n",
);

await writeFile(
  "public/THIRD_PARTY.txt",
  (await readFile("THIRD_PARTY_NOTICES.md", "utf8")) +
    "\n" +
    (await readFile("public/THIRD_PARTY.txt", "utf8")),
);
await copyFile(
  "node_modules/tesseract.js/dist/worker.min.js.LICENSE.txt",
  out + "worker.min.js.LICENSE.txt",
);
