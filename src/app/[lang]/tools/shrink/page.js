// Route segment: /en/tools/shrink and /fr/tools/shrink.
import { getDictionary, getLocale } from "@/i18n/get-dictionary";
import ToolHeader from "@/components/workspace/ToolHeader";
import ShrinkTool from "@/components/tools/ShrinkTool";

export async function generateMetadata() {
  const dict = await getDictionary();
  return {
    title: `${dict.shrink.title} · Dossier`,
    description: dict.shrink.description,
  };
}

export default async function ShrinkPage() {
  const locale = await getLocale();
  const dict = await getDictionary();

  return (
    <main className="mx-auto w-full max-w-360 px-5 md:px-20">
      <ToolHeader
        locale={locale}
        backLabel={dict.workspace.backToTools}
        title={dict.shrink.title}
        description={dict.shrink.description}
      />
      <ShrinkTool
        locale={locale}
        ws={dict.workspace}
        labels={dict.shrink}
        targetLabels={dict.imagesToPdf}
        job={dict.job}
      />
    </main>
  );
}