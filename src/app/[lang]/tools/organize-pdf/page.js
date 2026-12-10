// Route segment: /en/tools/organize-pdf and /fr/tools/organize-pdf.
import { getDictionary, getLocale } from "@/i18n/get-dictionary";
import ToolHeader from "@/components/workspace/ToolHeader";
import OrganizeTool from "@/components/tools/OrganizeTool";

export async function generateMetadata() {
  const dict = await getDictionary();
  return { title: `${dict.organize.title} · Dossier`, description: dict.organize.description };
}

export default async function OrganizePage() {
  const locale = await getLocale();
  const dict = await getDictionary();
  return (
    <main className="mx-auto w-full max-w-360 px-5 md:px-20">
      <ToolHeader locale={locale} backLabel={dict.workspace.backToTools} title={dict.organize.title} description={dict.organize.description} />
      <OrganizeTool locale={locale} ws={dict.workspace} labels={dict.organize} job={dict.job} />
    </main>
  );
}