// Route segment: /en/tools/merge-pdfs and /fr/tools/merge-pdfs.
import { getDictionary, getLocale } from "@/i18n/get-dictionary";
import ToolHeader from "@/components/workspace/ToolHeader";
import MergeTool from "@/components/tools/MergeTool";

export async function generateMetadata() {
  const dict = await getDictionary();
  return { title: `${dict.merge.title} · Dossier`, description: dict.merge.description };
}

export default async function MergePage() {
  const locale = await getLocale();
  const dict = await getDictionary();
  return (
    <main className="mx-auto w-full max-w-360 px-5 md:px-20">
      <ToolHeader locale={locale} backLabel={dict.workspace.backToTools} title={dict.merge.title} description={dict.merge.description} />
      <MergeTool locale={locale} ws={dict.workspace} labels={dict.merge} job={dict.job} />
    </main>
  );
}