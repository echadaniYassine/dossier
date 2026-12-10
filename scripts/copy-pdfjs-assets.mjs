// pdf.js needs two folders at runtime: standard fonts (for PDFs that use
// Helvetica, Times… without embedding them) and wasm image decoders.
// This copies them from node_modules to public/pdfjs, so they're served from
// our own site. Runs before `dev` and `build`; the copy is git-ignored.
import { cpSync, rmSync } from "node:fs";

const from = new URL("../node_modules/pdfjs-dist/", import.meta.url);
const to = new URL("../public/pdfjs/", import.meta.url);

rmSync(to, { recursive: true, force: true });
for (const folder of ["standard_fonts", "wasm"]) {
  cpSync(new URL(folder, from), new URL(folder, to), { recursive: true });
}
console.log("pdf.js assets copied to public/pdfjs");