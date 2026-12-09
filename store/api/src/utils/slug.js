import { nanoid } from 'nanoid';

const AR_MAP = {
  ا: 'a', أ: 'a', إ: 'i', آ: 'a', ب: 'b', ت: 't', ث: 'th', ج: 'j', ح: 'h', خ: 'kh',
  د: 'd', ذ: 'th', ر: 'r', ز: 'z', س: 's', ش: 'sh', ص: 's', ض: 'd', ط: 't', ظ: 'z',
  ع: 'a', غ: 'gh', ف: 'f', ق: 'q', ك: 'k', ل: 'l', م: 'm', ن: 'n', ه: 'h', و: 'w',
  ي: 'y', ة: 'a', ؤ: 'o', ئ: 'e', ى: 'a', ء: ''
};

function transliterate(input) {
  return input
    .split('')
    .map((ch) => AR_MAP[ch] ?? ch)
    .join('');
}

export function slugify(input) {
  const latin = transliterate(String(input || ''))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-+|-+$)/g, '');
  return latin || `item-${nanoid(8)}`;
}

export function uniqueSlug(input, existing = new Set()) {
  const base = slugify(input);
  let slug = base;
  let i = 2;
  while (existing.has(slug)) {
    slug = `${base}-${i++}`;
  }
  return slug;
}

export const newId = nanoid;
