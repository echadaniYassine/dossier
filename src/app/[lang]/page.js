// Temporary Home: proves the dictionaries, fonts and color tokens work.
// The real Home (from the Figma frames) is built in milestone 1.
import { getDictionary } from "@/i18n/get-dictionary";

export default async function HomePage() {
  const dict = await getDictionary();
  return (
    <main className="mx-auto max-w-3xl px-5 py-14 md:px-20">
      <p className="inline-block rounded-full bg-brand-soft px-4 py-2 text-sm font-medium text-brand">
        {dict.home.pill}
      </p>
      <h1 className="mt-6 text-5xl font-bold tracking-tight text-balance">{dict.home.title}</h1>
      <p className="mt-4 text-lg text-muted">{dict.home.subtitle}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <span className="rounded-full bg-brand px-7 py-4 font-medium text-brand-ink">
          {dict.home.ctaPrimary}
        </span>
        <span className="rounded-full border border-line bg-surface px-7 py-4 font-medium">
          {dict.home.ctaSecondary}
        </span>
        <span className="flex size-14 items-center justify-center rounded-full bg-highlight font-heading font-bold">
          1
        </span>
      </div>
    </main>
  );
}