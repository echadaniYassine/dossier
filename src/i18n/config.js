// Single source of truth for the languages the site supports.
// Plain JS (no server or client imports), so proxy.js, Server Components
// and Client Components can all import it.

export const locales = ["en", "fr", "ar"];
export const defaultLocale = "en";

// Name of the cookie that remembers the language the user picked.
export const localeCookie = "NEXT_LOCALE";

export function hasLocale(value) {
  return locales.includes(value);
}

// Short names shown in the language switch. Each name is written in its own
// language, so a reader finds theirs even if they can't read the others.
export const localeLabels = { en: "EN", fr: "FR", ar: "عربي" };

// Text direction for <html dir>: Arabic is written right to left.
export function localeDir(locale) {
  return locale === "ar" ? "rtl" : "ltr";
}

// Locale used for numbers. Arabic in Morocco uses Western digits (0-9),
// so "ar" gets the "latn" numbering system instead of Arabic-Indic digits.
export function numberLocale(locale) {
  return locale === "ar" ? "ar-u-nu-latn" : locale;
}