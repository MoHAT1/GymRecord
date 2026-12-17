// Every word on screen comes from the translation files, in both languages.
import * as fs from 'fs';
import * as path from 'path';

import ar from '@/i18n/ar.json';
import en from '@/i18n/en.json';

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ''): Record<string, string> {
  return Object.entries(tree).reduce<Record<string, string>>((out, [k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k;
    return typeof v === 'string' ? { ...out, [key]: v } : { ...out, ...flatten(v, key) };
  }, {});
}

const enFlat = flatten(en);
const arFlat = flatten(ar);

// Counted text ("3 exercises") has one key per plural form: English needs one and other,
// Arabic all six.
const PLURAL = /_(zero|one|two|few|many|other)$/;
const baseKey = (k: string) => k.replace(PLURAL, '');
const uniqueSorted = (keys: string[]) => [...new Set(keys.map(baseKey))].sort();
const pluralBases = [...new Set(Object.keys(enFlat).filter((k) => PLURAL.test(k)).map(baseKey))];

describe('translations', () => {
  it('English and Arabic have exactly the same keys (plural forms aside)', () => {
    expect(uniqueSorted(Object.keys(arFlat))).toEqual(uniqueSorted(Object.keys(enFlat)));
  });

  it('every counted text has all its plural forms: one/other in English, six in Arabic', () => {
    for (const base of pluralBases) {
      for (const form of ['one', 'other']) expect(enFlat).toHaveProperty([`${base}_${form}`]);
      for (const form of ['zero', 'one', 'two', 'few', 'many', 'other']) {
        expect(arFlat).toHaveProperty([`${base}_${form}`]);
      }
    }
  });

  it('no translation is empty', () => {
    for (const [key, value] of Object.entries({ ...enFlat, ...arFlat })) {
      expect([key, value.trim().length > 0]).toEqual([key, true]);
    }
  });

  it('Arabic keeps the same {{placeholders}} as English', () => {
    const placeholders = (s: string) => (s.match(/{{\w+}}/g) ?? []).sort();
    for (const key of Object.keys(enFlat).filter((k) => !PLURAL.test(k))) {
      expect([key, placeholders(arFlat[key])]).toEqual([key, placeholders(enFlat[key])]);
    }
    // A plural form may leave the number out ("تمرينان" is "2 exercises"), but never adds one.
    for (const key of Object.keys(arFlat).filter((k) => PLURAL.test(k))) {
      const allowed = new Set(
        Object.keys(enFlat)
          .filter((k) => baseKey(k) === baseKey(key))
          .flatMap((k) => placeholders(enFlat[k])),
      );
      for (const p of placeholders(arFlat[key])) expect([key, allowed.has(p)]).toEqual([key, true]);
    }
  });

  it('Arabic uses Western digits only (no ٠-٩)', () => {
    for (const value of Object.values(arFlat)) {
      expect(value).not.toMatch(/[٠-٩۰-۹]/);
    }
  });

  it('language names are written in their own language in both files', () => {
    expect(enFlat['languageNames.ar']).toBe('العربية');
    expect(arFlat['languageNames.en']).toBe('English');
  });
});

describe('no hard-coded text in screens', () => {
  const roots = ['src/app', 'src/components'].map((p) => path.join(__dirname, '..', p));
  const files = roots.flatMap((root) =>
    fs
      .readdirSync(root, { recursive: true, encoding: 'utf8' })
      .filter((f) => f.endsWith('.tsx'))
      .map((f) => path.join(root, f)),
  );

  it.each(files)('%s has no literal words between JSX tags', (file) => {
    const source = fs.readFileSync(file, 'utf8');
    // Text like <AppText>Hello</AppText>: a word right after a closing ">" of a tag.
    const literal = source.match(/<[A-Za-z][^<>]*>\s*([A-Za-z؀-ۿ][^<>{}]*)</);
    expect(literal?.[1] ?? null).toBeNull();
  });
});
