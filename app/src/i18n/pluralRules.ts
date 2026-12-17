// Plural forms for "N exercises" in English and Arabic. i18next picks the form with
// Intl.PluralRules; if the phone's JavaScript engine doesn't have it, this stands in, so Arabic
// still gets its six forms (zero, one, two, few, many, other) instead of English's two.

type Category = 'zero' | 'one' | 'two' | 'few' | 'many' | 'other';

export function pluralCategory(language: string, n: number): Category {
  if (language.startsWith('ar')) {
    if (n === 0) return 'zero';
    if (n === 1) return 'one';
    if (n === 2) return 'two';
    const mod100 = n % 100;
    if (Number.isInteger(n) && mod100 >= 3 && mod100 <= 10) return 'few';
    if (Number.isInteger(n) && mod100 >= 11 && mod100 <= 99) return 'many';
    return 'other';
  }
  return n === 1 ? 'one' : 'other';
}

class FallbackPluralRules {
  private readonly language: string;
  constructor(locale?: string | string[]) {
    this.language = (Array.isArray(locale) ? locale[0] : locale) ?? 'en';
  }
  select(n: number): Category {
    return pluralCategory(this.language, n);
  }
  resolvedOptions() {
    const categories: Category[] = this.language.startsWith('ar')
      ? ['zero', 'one', 'two', 'few', 'many', 'other']
      : ['one', 'other'];
    return { locale: this.language, type: 'cardinal', pluralCategories: categories };
  }
}

/** Puts the stand-in in place only when the engine has no Intl.PluralRules of its own. */
export function ensurePluralRules() {
  const g = globalThis as { Intl?: Record<string, unknown> };
  if (!g.Intl) g.Intl = {};
  if (typeof g.Intl.PluralRules !== 'function') g.Intl.PluralRules = FallbackPluralRules;
}
