// Route segment: /en/tools/images-to-pdf and /fr/tools/images-to-pdf.
// The folder path IS the URL. This page is a Server Component; the interactive
// tool inside it is a Client Component.
import { getDictionary, getLocale } from "@/i18n/get-dictionary";
import ToolHeader from "@/components/workspace/ToolHeader";
import ImagesToPdfTool from "@/components/tools/ImagesToPdfTool";

export async function generateMetadata() {
  const dict = await getDictionary();
  return {
    title: `${dict.imagesToPdf.title} · Dossier`,
    description: dict.imagesToPdf.description,
  };
}

export default async function ImagesToPdfPage() {
  const locale = await getLocale();
  const dict = await getDictionary();

  return (
    <main className="mx-auto w-full max-w-360 px-5 md:px-20">
      <ToolHeader
        locale={locale}
        backLabel={dict.workspace.backToTools}
        title={dict.imagesToPdf.title}
        description={dict.imagesToPdf.description}
      />
      <ImagesToPdfTool locale={locale} ws={dict.workspace} labels={dict.imagesToPdf} job={dict.job} />
    </main>
  );
}