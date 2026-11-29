import EN_NAMES from '../data/categoriesEn';

// أدوات خاصة ببيانات الأذكار

const stripTashkeel = (s) => s.replace(/[ً-ْٰـ]/g, '');

export const normalize = (s) =>
  stripTashkeel(s)
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase()
    .trim();

// القسم اللي فيه صباح ومساء مع بعض
export const MORNING_EVENING_ID = 1;
export const hasModes = (cat) => cat && cat.id === MORNING_EVENING_ID;
export const modesOf = (cat) => (hasModes(cat) ? ['morning', 'evening'] : ['all']);

export const defaultMode = () => {
  const h = new Date().getHours();
  return h >= 4 && h < 15 ? 'morning' : 'evening';
};

// ملاحظات المساء مكتوبة في النص بالشكل: [وإذا أمسى قال: ...]
const EVENING_NOTE = /\[\s*وإذا أمسى قال:?\s*([^\]]*)\]/g;

/**
 * يرجّع الأذكار المناسبة للوضع (صباح / مساء)
 * - الصباح: يشيل الأذكار الخاصة بالمساء وملاحظات المساء
 * - المساء: يشيل الأذكار الخاصة بالصباح ويعرض صيغة المساء تحت كل ذكر
 */
export function itemsFor(cat, mode) {
  if (!hasModes(cat)) return cat.array.map((i) => ({ ...i, display: i.text, eveningNote: null }));

  return cat.array
    .filter((i) => {
      const t = stripTashkeel(i.text);
      if (mode === 'morning') return !/إذا أمسى\)/.test(t);
      return !/إذا أصبح\)/.test(t);
    })
    .map((i) => {
      const notes = [];
      const display = i.text
        .replace(EVENING_NOTE, (_, note) => {
          notes.push(note.trim());
          return '';
        })
        .replace(/\s+\./g, '.')
        .trim();
      return {
        ...i,
        display,
        eveningNote: mode === 'evening' && notes.length ? notes.join(' — ') : null,
      };
    });
}

export const progressKey = (catId, mode, itemId) => `${catId}:${mode}:${itemId}`;

export const remainingOf = (counts, catId, mode, item) => {
  const v = counts[progressKey(catId, mode, item.id)];
  return v === undefined ? item.count : v;
};

// هل القسم خلص النهارده؟ (لأي وضع)
export function isCategoryDone(cat, counts) {
  return modesOf(cat).some((mode) =>
    itemsFor(cat, mode).every((item) => remainingOf(counts, cat.id, mode, item) === 0)
  );
}

export const modeLabel = { morning: 'الصباح', evening: 'المساء' };

// ===== روابط مقروءة لكل قسم =====
// الأقسام المشهورة ليها رابط إنجليزي قصير، والباقي رابط عربي من اسم القسم
const SLUGS = {
  1: 'morning-evening',
  2: 'sleep',
  3: 'waking-up',
  4: 'entering-toilet',
  5: 'leaving-toilet',
  6: 'before-wudu',
  7: 'after-wudu',
  8: 'leaving-home',
  9: 'entering-home',
  10: 'going-to-mosque',
  11: 'entering-mosque',
  12: 'leaving-mosque',
  13: 'adhan',
  14: 'wearing-clothes',
  15: 'wearing-new-clothes',
  18: 'opening-prayer',
  19: 'ruku',
  20: 'rising-from-ruku',
  21: 'sujud',
  22: 'between-sujud',
  24: 'tashahhud',
  25: 'salat-on-prophet',
  26: 'before-salam',
  27: 'after-prayer',
  28: 'istikhara',
  32: 'qunut',
  34: 'anxiety-grief',
  35: 'distress',
  41: 'debt',
  49: 'visiting-sick',
  53: 'calamity',
  55: 'funeral-prayer',
  61: 'wind',
  62: 'thunder',
  63: 'asking-for-rain',
  64: 'when-it-rains',
  67: 'new-moon',
  68: 'iftar',
  69: 'before-eating',
  70: 'after-eating',
  77: 'sneezing',
  82: 'anger',
  85: 'end-of-gathering',
  95: 'riding',
  96: 'travel',
  105: 'return-from-travel',
  129: 'istighfar',
  130: 'tasbih',
};

// روابط خاصة بتفتح قسم معيّن على وضع معيّن
const MODE_SLUGS = { morning: { id: 1, mode: 'morning' }, evening: { id: 1, mode: 'evening' } };

const arabicSlug = (name) =>
  stripTashkeel(name.normalize('NFKC'))
    .replace(/[؟?،,.()«»"']/g, ' ')
    .trim()
    .replace(/\s+/g, '-');

export const slugOf = (cat) => SLUGS[cat.id] || arabicSlug(cat.category);

export const pathOf = (cat, mode) => {
  if (hasModes(cat) && (mode === 'morning' || mode === 'evening')) return `/adhkar/${mode}`;
  return `/adhkar/${slugOf(cat)}`;
};

// يرجّع { cat, mode } من الرابط
export function resolveSlug(data, rawSlug) {
  let slug = rawSlug;
  try {
    slug = decodeURIComponent(rawSlug);
  } catch (e) {}
  if (MODE_SLUGS[slug]) {
    const { id, mode } = MODE_SLUGS[slug];
    return { cat: data.find((c) => c.id === id) || null, mode };
  }
  if (/^\d+$/.test(slug)) return { cat: data.find((c) => c.id === Number(slug)) || null, mode: null };
  const cat = data.find((c) => slugOf(c) === slug) || data.find((c) => arabicSlug(c.category) === slug);
  return { cat: cat || null, mode: null };
}

// نص الذكر من غير ملاحظات المساء (للمفضلة)
export const cleanText = (text) => text.replace(EVENING_NOTE, '').replace(/\s+\./g, '.').trim();

// ===== اسم القسم حسب اللغة =====

export const catName = (cat, lang) => (lang === 'en' && EN_NAMES[cat.id]) || cat.category;

export const modeLabelEn = { morning: 'Morning', evening: 'Evening' };

// ===== البحث في أسماء الأقسام ونصوص الأذكار =====
export function searchAll(data, query) {
  const q = normalize(query);
  if (!q) return { cats: data, adhkar: [] };
  const qEn = query.trim().toLowerCase();
  const cats = data.filter(
    (c) => normalize(c.category).includes(q) || (EN_NAMES[c.id] || '').toLowerCase().includes(qEn)
  );
  const adhkar = [];
  if (q.length >= 2) {
    for (const c of data) {
      for (const item of c.array) {
        const norm = normalize(item.text);
        const at = norm.indexOf(q);
        if (at >= 0) adhkar.push({ cat: c, item, at, norm });
      }
    }
  }
  return { cats, adhkar };
}

// مقتطف من النص حوالين الكلمة المبحوث عنها
export function snippet(norm, at, qLen, radius = 60) {
  const start = Math.max(0, at - radius);
  const end = Math.min(norm.length, at + qLen + radius);
  return {
    before: (start > 0 ? '… ' : '') + norm.slice(start, at),
    match: norm.slice(at, at + qLen),
    after: norm.slice(at + qLen, end) + (end < norm.length ? ' …' : ''),
  };
}
