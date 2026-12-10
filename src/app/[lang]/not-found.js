// Styled 404 (section 7.5). Rendered inside the [lang] layout.
import { FileQuestion } from "lucide-react";
import { getDictionary, getLocale } from "@/i18n/get-dictionary";
import ButtonLink from "@/components/ui/ButtonLink";

export default async function NotFound() {
  const locale = await getLocale();
  const { notFound } = await getDictionary();
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col items-center px-5 py-16 text-center md:py-24">
      <span className="flex size-16 items-center justify-center rounded-2xl bg-brand-soft text-brand">
        <FileQuestion aria-hidden="true" className="size-8" strokeWidth={2} />
      </span>
      <p className="mt-6 font-heading text-sm font-semibold text-muted">404</p>
      <h1 className="mt-1 text-hero-sm font-bold tracking-hero">{notFound.title}</h1>
      <p className="mt-3 text-lg text-muted">{notFound.body}</p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <ButtonLink href={`/${locale}`}>{notFound.home}</ButtonLink>
        <ButtonLink href={`/${locale}#tools`} variant="ghost">{notFound.tools}</ButtonLink>
      </div>
    </main>
  );
}