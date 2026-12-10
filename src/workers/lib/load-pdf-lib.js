// Opens a PDF with pdf-lib and turns its errors into our error codes.
// pdf-lib refuses encrypted PDFs: copying their pages would produce a broken
// file, so we report "password" instead of guessing.
import { PDFDocument } from "pdf-lib";

export async function loadPdfLib(bytes) {
  try {
    return await PDFDocument.load(bytes);
  } catch (error) {
    const encrypted = error?.constructor?.name === "EncryptedPDFError" || /encrypt/i.test(error?.message);
    throw Object.assign(new Error(encrypted ? "password" : "corrupt"), { code: encrypted ? "password" : "corrupt" });
  }
}

export function baseName(file) {
  return file.name.replace(/\.[^.]+$/, "");
}