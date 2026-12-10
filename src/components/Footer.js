import Link from "next/link";
import { Lock } from "lucide-react";
import { getDictionary, getLocale } from "@/i18n/get-dictionary";
import OfflineStatus from "./OfflineStatus";

export default async function Footer() {
  const locale = await getLocale();
  const dict = await getDictionary();
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex w-full max-w-360 flex-col gap-3 px-5 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between md:px-20">
        <div className="flex flex-col gap-2">
          <p className="flex items-center gap-2">
            <Lock aria-hidden="true" className="size-4 shrink-0" strokeWidth={2} />
            {dict.footer.note}
          </p>
          <OfflineStatus readyLabel={dict.footer.offlineReady} offlineLabel={dict.footer.offline} />
        </div>
        <Link
          href={`/${locale}/privacy`}
          className="font-medium text-ink underline-offset-4 hover:underline focus-visible:underline"
        >
          {dict.footer.privacy}
        </Link>
      </div>
    </footer>
  );
}