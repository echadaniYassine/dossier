// Route segment: /en/tools/convert-images and /fr/tools/convert-images.
import { getDictionary, getLocale } from "@/i18n/get-dictionary";
import ToolHeader from "@/components/workspace/ToolHeader";
import ConvertTool from "@/components/tools/ConvertTool";

export async function generateMetadata() {
  const dict = await getDictionary();
  return { title: `${dict.convert.title} · Dossier`, description: dict.convert.description };
}

export default async function ConvertPage() {
  const locale = await getLocale();
  const dict = await getDictionary();
  return (
    <main className="mx-auto w-full max-w-360 px-5 md:px-20">
      <ToolHeader locale={locale} backLabel={dict.workspace.backToTools} title={dict.convert.title} description={dict.convert.description} />
      <ConvertTool locale={locale} ws={dict.workspace} labels={dict.convert} job={dict.job} />
    </main>
  );
}