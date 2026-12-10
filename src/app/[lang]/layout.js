// Root layout. It lives inside [lang], so every page gets its language from the
// URL, and <html lang> always matches the page (/en -> "en", /fr -> "fr").
import { Bricolage_Grotesque, DM_Sans } from "next/font/google";
import { lang } from "next/root-params";
import { locales, defaultLocale } from "@/i18n/config";
import { getDictionary, getLocale } from "@/i18n/get-dictionary";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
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

// Build-time: prerender one static version of the site per language.
export async function generateStaticParams() {
  return locales.map((locale) => ({ lang: locale }));
}

// <title>, description and hreflang alternates, per language.
export async function generateMetadata() {
  const dict = await getDictionary();
  return {
    // Replace with the real URL after the first Vercel deploy.
    metadataBase: new URL(
      process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
    ),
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
  return (
    <html lang={locale} className={`${bricolage.variable} ${dmSans.variable}`}>
      <body className="flex min-h-dvh flex-col">
        {/* First tab stop: lets keyboard users jump past the navigation. */}
        <a
          href="#content"
          className="sr-only rounded-full bg-ink font-medium text-surface focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-5 focus:py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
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
