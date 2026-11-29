import { addDays, dayKey } from './storage';

// التاريخ الهجري من المتصفح (تقويم أم القرى)
// ملحوظة: بداية الشهور الفعلية ممكن تختلف يوم حسب رؤية الهلال في كل بلد
let fmt = null;
try {
  fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' });
} catch (e) {
  fmt = null;
}

export const hijriSupported = () => !!fmt;

export function hijri(date = new Date()) {
  if (!fmt) return null;
  const parts = fmt.formatToParts(date);
  const get = (type) => Number((parts.find((p) => p.type === type) || {}).value);
  return { day: get('day'), month: get('month'), year: get('year') };
}

export const HIJRI_MONTHS = [
  ['محرم', 'Muharram'],
  ['صفر', 'Safar'],
  ['ربيع الأول', "Rabi' al-Awwal"],
  ['ربيع الآخر', "Rabi' al-Akhir"],
  ['جمادى الأولى', 'Jumada al-Ula'],
  ['جمادى الآخرة', 'Jumada al-Akhirah'],
  ['رجب', 'Rajab'],
  ['شعبان', "Sha'ban"],
  ['رمضان', 'Ramadan'],
  ['شوال', 'Shawwal'],
  ['ذو القعدة', "Dhu al-Qa'dah"],
  ['ذو الحجة', 'Dhu al-Hijjah'],
];

export function hijriLabel(h, lang = 'ar') {
  if (!h) return '';
  const m = HIJRI_MONTHS[h.month - 1] || ['', ''];
  return lang === 'en' ? `${h.day} ${m[1]} ${h.year} AH` : `${h.day} ${m[0]} ${h.year} هـ`;
}

// المناسبات السنوية
export const OCCASIONS = [
  {
    key: 'new-year',
    month: 1,
    day: 1,
    ar: 'رأس السنة الهجرية',
    en: 'Islamic New Year',
    descAr: 'بداية عام هجري جديد.',
    descEn: 'The start of a new Hijri year.',
  },
  {
    key: 'ashura',
    month: 1,
    day: 10,
    ar: 'يوم عاشوراء',
    en: 'Day of Ashura',
    descAr: 'يُستحب صيامه مع اليوم التاسع (تاسوعاء).',
    descEn: 'Recommended to fast, along with the 9th (Tasu‘a).',
    fast: true,
  },
  {
    key: 'ramadan',
    month: 9,
    day: 1,
    ar: 'بداية شهر رمضان',
    en: 'Start of Ramadan',
    descAr: 'شهر الصيام والقرآن.',
    descEn: 'The month of fasting and the Quran.',
  },
  {
    key: 'last-ten',
    month: 9,
    day: 21,
    ar: 'العشر الأواخر من رمضان',
    en: 'Last ten nights of Ramadan',
    descAr: 'فيها ليلة القدر، تُلتمس في الليالي الوتر.',
    descEn: 'Laylat al-Qadr is sought in the odd nights.',
  },
  {
    key: 'eid-fitr',
    month: 10,
    day: 1,
    ar: 'عيد الفطر',
    en: 'Eid al-Fitr',
    descAr: 'ويُستحب بعده صيام ستة أيام من شوال.',
    descEn: 'Followed by the recommended six days of Shawwal.',
  },
  {
    key: 'dhul-hijjah',
    month: 12,
    day: 1,
    ar: 'العشر الأوائل من ذي الحجة',
    en: 'First ten days of Dhu al-Hijjah',
    descAr: 'أفضل أيام الدنيا، يُكثر فيها من الذكر والعمل الصالح.',
    descEn: 'The best days of the year — increase in dhikr and good deeds.',
  },
  {
    key: 'arafah',
    month: 12,
    day: 9,
    ar: 'يوم عرفة',
    en: 'Day of Arafah',
    descAr: 'يُستحب صيامه لغير الحاج، وخير الدعاء دعاء يوم عرفة.',
    descEn: 'Recommended to fast for non-pilgrims; the best supplication is on this day.',
    fast: true,
  },
  {
    key: 'eid-adha',
    month: 12,
    day: 10,
    ar: 'عيد الأضحى',
    en: 'Eid al-Adha',
    descAr: 'يوم النحر، وتكبيرات العيد حتى آخر أيام التشريق.',
    descEn: 'The Day of Sacrifice; takbir continues through the days of Tashreeq.',
  },
];

// أقرب موعد لكل مناسبة (خلال سنة)
export function upcomingOccasions(from = new Date()) {
  if (!fmt) return [];
  const found = {};
  const start = new Date(from);
  start.setHours(12, 0, 0, 0);
  for (let i = 0; i <= 390 && Object.keys(found).length < OCCASIONS.length; i++) {
    const d = addDays(start, i);
    const h = hijri(d);
    OCCASIONS.forEach((o) => {
      if (!found[o.key] && h.month === o.month && h.day === o.day) found[o.key] = { ...o, date: d, days: i, hijri: h };
    });
  }
  return Object.values(found).sort((a, b) => a.days - b.days);
}

// ملاحظات اليوم: صيام مستحب، الجمعة، مناسبة
export function dayNotes(date = new Date()) {
  const notes = [];
  const h = hijri(date);
  const wd = date.getDay();
  if (wd === 5) {
    notes.push({
      key: 'friday',
      ar: 'يوم الجمعة: سورة الكهف والإكثار من الصلاة على النبي ﷺ',
      en: "Friday: read Surat Al-Kahf and send abundant salawat upon the Prophet ﷺ",
    });
  }
  if (!h) return notes;
  const ramadan = h.month === 9;
  const eid = (h.month === 10 && h.day === 1) || (h.month === 12 && h.day >= 10 && h.day <= 13);
  if (!ramadan && !eid) {
    if (wd === 1 || wd === 4) {
      notes.push({
        key: 'mon-thu',
        ar: wd === 1 ? 'يوم الاثنين: يُستحب صيامه' : 'يوم الخميس: يُستحب صيامه',
        en: wd === 1 ? 'Monday: a recommended fast' : 'Thursday: a recommended fast',
        fast: true,
      });
    }
    if (h.day >= 13 && h.day <= 15) {
      notes.push({ key: 'white', ar: 'من الأيام البيض (13، 14، 15): يُستحب صيامها', en: 'One of the White Days (13–15): recommended to fast', fast: true });
    }
    if (h.month === 1 && (h.day === 9 || h.day === 10)) {
      notes.push({ key: 'ashura', ar: h.day === 9 ? 'تاسوعاء: يُستحب صيامه مع عاشوراء' : 'عاشوراء: يُستحب صيامه', en: h.day === 9 ? 'Tasu‘a: fast it with Ashura' : 'Ashura: recommended to fast', fast: true });
    }
    if (h.month === 12 && h.day <= 9) {
      notes.push({
        key: 'dhul-hijjah',
        ar: h.day === 9 ? 'يوم عرفة: يُستحب صيامه لغير الحاج' : 'من العشر الأوائل من ذي الحجة: أكثر من الذكر والتكبير',
        en: h.day === 9 ? 'Day of Arafah: recommended to fast (non-pilgrims)' : 'First ten of Dhu al-Hijjah: increase dhikr and takbir',
        fast: h.day === 9,
      });
    }
    if (h.month === 10 && h.day >= 2) {
      notes.push({ key: 'shawwal', ar: 'شوال: يُستحب صيام ستة أيام منه', en: 'Shawwal: fasting six days is recommended' });
    }
  }
  if (ramadan) notes.push({ key: 'ramadan', ar: `اليوم ${h.day} من رمضان`, en: `Day ${h.day} of Ramadan` });
  if (eid) notes.push({ key: 'eid', ar: 'عيد مبارك — يحرم صيام يوم العيد', en: 'Eid Mubarak — fasting on Eid is not permitted' });
  return notes;
}

// أيام الصيام المستحب في الأسبوعين الجايين
export function upcomingFastDays(from = new Date(), days = 14) {
  const list = [];
  for (let i = 0; i < days; i++) {
    const d = addDays(from, i);
    const notes = dayNotes(d).filter((n) => n.fast);
    if (notes.length) list.push({ date: d, key: dayKey(d), notes, days: i });
  }
  return list;
}

// رقم ثابت لكل يوم (لذكر اليوم)
export const dayIndex = (date = new Date()) => {
  const start = new Date(2024, 0, 1);
  return Math.floor((date - start) / 86400000);
};
