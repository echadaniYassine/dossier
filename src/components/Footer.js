import { Lock } from "lucide-react";
import { getDictionary } from "@/i18n/get-dictionary";

export default async function Footer() {
  const dict = await getDictionary();
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex w-full max-w-360 items-center gap-2 px-5 py-8 text-sm text-muted md:px-20">
        <Lock aria-hidden="true" className="size-4 shrink-0" strokeWidth={2} />
        <p>{dict.footer.note}</p>
      </div>
    </footer>
  );
}