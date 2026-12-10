// Route segment: /en/tools/pdf-to-images and /fr/tools/pdf-to-images.
import { getDictionary, getLocale } from "@/i18n/get-dictionary";
import ToolHeader from "@/components/workspace/ToolHeader";
import PdfToImagesTool from "@/components/tools/PdfToImagesTool";

export async function generateMetadata() {
  const dict = await getDictionary();
  return { title: `${dict.pdfToImages.title} · Dossier`, description: dict.pdfToImages.description };
}

export default async function PdfToImagesPage() {
  const locale = await getLocale();
  const dict = await getDictionary();
  return (
    <main className="mx-auto w-full max-w-360 px-5 md:px-20">
      <ToolHeader locale={locale} backLabel={dict.workspace.backToTools} title={dict.pdfToImages.title} description={dict.pdfToImages.description} />
      <PdfToImagesTool locale={locale} ws={dict.workspace} labels={dict.pdfToImages} job={dict.job} />
    </main>
  );
}