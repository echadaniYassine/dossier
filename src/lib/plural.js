// Picks the right plural form for a count, using the language's own rules
// (Intl.PluralRules): in French 0 and 1 are singular, in English only 1 is.
// Arabic has six forms (zero, one, two, few, many, other).
// forms looks like { one: "{count} file", other: "{count} files" }.
import { t } from "./t";
import { numberLocale } from "../i18n/config";

export function plural(forms, count, locale, values = {}) {
  const category = new Intl.PluralRules(numberLocale(locale)).select(count);
  return t(forms[category] ?? forms.other, { count, ...values });
}