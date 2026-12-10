// Server Component (the default in the App Router): it reads the dictionary on
// the server and only ships the two small interactive parts to the browser
// (LanguageToggle, ThemeToggle and MobileMenu).
import { getDictionary, getLocale } from "@/i18n/get-dictionary";
import Logo from "./Logo";
import LanguageToggle from "./LanguageToggle";
import MobileMenu from "./MobileMenu";
import ThemeToggle from "./ThemeToggle";

export default async function Nav() {
  const locale = await getLocale();
  const dict = await getDictionary();

  const links = [
    { href: `/${locale}#tools`, label: dict.nav.tools },
    { href: `/${locale}#how-it-works`, label: dict.nav.howItWorks },
    { href: `/${locale}/privacy`, label: dict.nav.privacy },
  ];

  return (
    <header className="relative mx-auto flex w-full max-w-360 items-center justify-between gap-6 px-5 py-5 md:px-20 md:py-6">
      <Logo href={`/${locale}`} label={dict.nav.home} />

      <nav aria-label={dict.nav.mainNav} className="hidden md:block">
        <ul className="flex items-center gap-8 font-medium">
          {links.map((link) => (
            <li key={link.href}>
              <a href={link.href} className="rounded-md text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand">
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="flex items-center gap-3">
        <LanguageToggle current={locale} label={dict.nav.languageLabel} />
        {/* On phones the header is full, so the theme switch is in the menu. */}
        <div className="hidden md:block">
          <ThemeToggle label={dict.nav.darkTheme} />
        </div>
        <MobileMenu links={links} openLabel={dict.nav.openMenu} closeLabel={dict.nav.closeMenu} themeLabel={dict.nav.darkTheme} />
      </div>
    </header>
  );
}