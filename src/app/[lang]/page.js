// Home (section 7.1): hero, "Choose a tool", "How it works".
// Server Component: all text comes from the dictionary on the server.
import { Image as ImageIcon, Images, LayoutGrid, Layers, Lock, Repeat, Shrink } from "lucide-react";
import { getDictionary, getLocale } from "@/i18n/get-dictionary";
import ButtonLink from "@/components/ui/ButtonLink";
import Pill from "@/components/ui/Pill";
import HeroCard from "@/components/home/HeroCard";
import ToolCard from "@/components/home/ToolCard";

export default async function HomePage() {
  const locale = await getLocale();
  const dict = await getDictionary();
  const home = dict.home;

  const tools = [
    { slug: "images-to-pdf", icon: ImageIcon, ...home.tools.imagesToPdf },
    { slug: "merge-pdfs", icon: Layers, ...home.tools.merge },
    { slug: "shrink", icon: Shrink, ...home.tools.shrink },
    { slug: "convert-images", icon: Repeat, ...home.tools.convert },
    { slug: "organize-pdf", icon: LayoutGrid, ...home.tools.organize },
    { slug: "pdf-to-images", icon: Images, ...home.tools.pdfToImages },
  ];
  const steps = [home.steps.add, home.steps.size, home.steps.download];

  return (
    <main className="mx-auto w-full max-w-360 px-5 md:px-20">
      {/* Hero */}
      <section className="grid items-center gap-10 py-8 md:py-14 lg:grid-cols-[1fr_auto] lg:gap-16">
        <div>
          <Pill icon={Lock}>{home.pill}</Pill>
          <h1 className="mt-6 max-w-3xl text-hero-sm font-bold tracking-hero text-balance md:text-hero">
            {home.title}
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-muted md:text-xl">{home.subtitle}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href={`/${locale}/tools/images-to-pdf`}>{home.ctaPrimary}</ButtonLink>
            <ButtonLink href={`/${locale}#how-it-works`} variant="ghost">
              {home.ctaSecondary}
            </ButtonLink>
          </div>
        </div>
        <HeroCard dict={home.heroCard} locale={locale} />
      </section>

      {/* Choose a tool */}
      <section id="tools" aria-labelledby="tools-title" className="scroll-mt-6 py-8 md:py-14">
        <h2 id="tools-title" className="text-section font-bold tracking-section">
          {home.toolsTitle}
        </h2>
        <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool) => (
            <li key={tool.slug}>
              <ToolCard href={`/${locale}/tools/${tool.slug}`} icon={tool.icon} title={tool.title} body={tool.body} />
            </li>
          ))}
        </ul>
      </section>

      {/* How it works */}
      <section id="how-it-works" aria-labelledby="how-title" className="scroll-mt-6 py-8 md:py-14">
        <h2 id="how-title" className="text-section font-bold tracking-section">
          {home.howTitle}
        </h2>
        <ol className="mt-6 grid gap-6 md:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step} className="flex items-center gap-4 rounded-3xl border border-line bg-surface p-6">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-highlight font-heading text-xl font-bold text-highlight-ink">
                <span className="sr-only">{home.howStepLabel} </span>
                {index + 1}
              </span>
              <span className="text-lg font-medium">{step}</span>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}