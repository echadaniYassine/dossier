// Web Worker for "Organize PDF": keep, reorder and rotate pages with pdf-lib.
// Pages are copied as they are (text stays selectable, nothing is
// re-compressed); only their order and rotation change.
// mode "single": one PDF. mode "split": one PDF per page, sent one by one.
import { PDFDocument, degrees } from "pdf-lib";
import { baseName, loadPdfLib } from "./lib/load-pdf-lib";

async function buildPdf(source, pages) {
  const output = await PDFDocument.create();
  output.setProducer("Dossier");
  output.setCreator("Dossier");
  const copied = await output.copyPages(source, pages.map((page) => page.index));
  copied.forEach((page, i) => {
    // Add our turn to the rotation the page already had.
    const angle = (page.getRotation().angle + pages[i].rotation + 360) % 360;
    page.setRotation(degrees(angle));
    output.addPage(page);
  });
  return output.save();
}

self.onmessage = async (event) => {
  const { file, pages, mode } = event.data;
  const post = (message, transfer) => self.postMessage(message, transfer ?? []);
  try {
    const source = await loadPdfLib(await file.arrayBuffer());
    const base = baseName(file);

    if (mode === "split") {
      for (let i = 0; i < pages.length; i += 1) {
        post({ type: "progress", phase: "split", current: i + 1, total: pages.length });
        const bytes = await buildPdf(source, [pages[i]]);
        const name = `${base}-page-${pages[i].index + 1}.pdf`;
        post({ type: "file", name, bytes, mime: "application/pdf", pages: 1 }, [bytes.buffer]);
      }
    } else {
      post({ type: "progress", phase: "organize", current: pages.length, total: pages.length });
      const bytes = await buildPdf(source, pages);
      post({ type: "file", name: `${base}-edited.pdf`, bytes, mime: "application/pdf", pages: pages.length }, [bytes.buffer]);
    }
    post({ type: "done-all" });
  } catch (error) {
    post({ type: "error", code: error.code ?? "unknown", fileName: file.name });
  }
};