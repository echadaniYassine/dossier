// Root layout. It lives inside [lang], so every page gets its language from the
// URL, and <html lang> always matches the page (/en -> "en", /fr -> "fr", /ar -> "ar"),
// and <html dir> is "rtl" for Arabic.
import { Bricolage_Grotesque, DM_Sans, IBM_Plex_Sans_Arabic } from "next/font/google";
import { lang } from "next/root-params";
import { locales, defaultLocale, localeDir } from "@/i18n/config";
import { getDictionary, getLocale } from "@/i18n/get-dictionary";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import { THEME_SCRIPT } from "@/lib/theme";
import "../globals.css";

// next/font downloads the fonts at build time and serves them from our own
// domain: no request to Google from the visitor's browser.
const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

// Arabic glyphs (OFL license). Only the Arabic pages add its class, so
// English and French visitors never download it.
const plexArabic = IBM_Plex_Sans_Arabic({
  weight: ["400", "500", "600", "700"],
  subsets: ["arabic"],
  variable: "--font-arabic",
  preload: false, // no <link rel=preload> on English and French pages
  display: "swap",
});

// Build-time: prerender one static version of the site per language.
export async function generateStaticParams() {
  return locales.map((locale) => ({ lang: locale }));
}

// <title>, description and hreflang alternates, per language.
export async function generateMetadata() {
  const dict = await getDictionary();
  return {
    // Replace with the real URL after the first Vercel deploy.
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
    title: dict.meta.title,
    description: dict.meta.description,
    alternates: {
      canonical: `/${await lang()}`,
      languages: {
        ...Object.fromEntries(locales.map((l) => [l, `/${l}`])),
        "x-default": `/${defaultLocale}`,
      },
    },
  };
}

export default async function RootLayout({ children }) {
  const locale = await getLocale();
  const dict = await getDictionary();
  const fonts = [bricolage.variable, dmSans.variable, locale === "ar" && plexArabic.variable].filter(Boolean).join(" ");
  return (
    // suppressHydrationWarning: the head script may add data-theme to <html>
    // before React hydrates, and that difference is expected.
    <html lang={locale} dir={localeDir(locale)} className={fonts} suppressHydrationWarning>
      <head>
        {/* Applies a saved light/dark choice before the first paint. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        {/* First tab stop: lets keyboard users jump past the navigation. */}
        <a
          href="#content"
          className="sr-only rounded-full bg-ink font-medium text-surface focus:not-sr-only focus:fixed focus:top-4 focus:start-4 focus:z-50 focus:px-5 focus:py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          {dict.nav.skip}
        </a>
        <Nav />
        <div id="content" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </div>
        <Footer />
      </body>
    </html>
  );
}