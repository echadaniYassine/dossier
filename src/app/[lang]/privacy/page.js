// /en/privacy and /fr/privacy. A plain Server Component: static text only.
import { Cookie, Eye, Lock, Server, ShieldCheck, Info } from "lucide-react";
import { getDictionary } from "@/i18n/get-dictionary";

export async function generateMetadata() {
  const dict = await getDictionary();
  return { title: `${dict.privacy.title} · Dossier`, description: dict.privacy.description };
}

const SECTIONS = [
  { key: "s1", icon: Lock },
  { key: "s2", icon: Server },
  { key: "s3", icon: ShieldCheck },
  { key: "s4", icon: Cookie },
  { key: "s5", icon: Eye },
  { key: "s6", icon: Info },
];

export default async function PrivacyPage() {
  const { privacy } = await getDictionary();
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-8 md:py-14">
      <h1 className="text-hero-sm font-bold tracking-hero md:text-title">{privacy.title}</h1>
      <p className="mt-4 text-lg text-muted">{privacy.intro}</p>
      <div className="mt-8 space-y-4">
        {SECTIONS.map(({ key, icon: Icon }) => (
          <section key={key} aria-labelledby={`${key}-title`} className="flex gap-4 rounded-3xl border border-line bg-surface p-6">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand">
              <Icon aria-hidden="true" className="size-6" strokeWidth={2} />
            </span>
            <div>
              <h2 id={`${key}-title`} className="text-card font-semibold tracking-section">{privacy[`${key}Title`]}</h2>
              <p className="mt-2 text-muted">{privacy[`${key}Body`]}</p>
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}