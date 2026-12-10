// Web Worker: join several PDFs into one, in the order given, with pdf-lib.
// Pages are copied as they are: text stays selectable and nothing is
// re-compressed.
import { PDFDocument } from "pdf-lib";

self.onmessage = async (event) => {
  const { files } = event.data;
  const post = (message, transfer) => self.postMessage(message, transfer ?? []);

  try {
    const merged = await PDFDocument.create();
    merged.setProducer("Dossier");
    merged.setCreator("Dossier");

    for (let i = 0; i < files.length; i += 1) {
      post({ type: "progress", phase: "merge", current: i + 1, total: files.length });
      let source;
      try {
        source = await PDFDocument.load(await files[i].arrayBuffer());
      } catch (error) {
        // pdf-lib refuses encrypted PDFs: copying their pages would produce
        // a broken file, so we say so instead.
        const code = error?.constructor?.name === "EncryptedPDFError" || /encrypt/i.test(error?.message) ? "password" : "corrupt";
        post({ type: "error", code, fileName: files[i].name });
        return;
      }
      const pages = await merged.copyPages(source, source.getPageIndices());
      pages.forEach((page) => merged.addPage(page));
    }

    const bytes = await merged.save();
    post({ type: "done", bytes, pages: merged.getPageCount() }, [bytes.buffer]);
  } catch {
    post({ type: "error", code: "unknown" });
  }
};