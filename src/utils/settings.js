import { useSyncExternalStore } from 'react';

// إعدادات الموقع — مخزن واحد مشترك بين كل الصفحات
const KEY = 'site-settings-v1';

const legacyTheme = () => {
  try {
    return localStorage.getItem('theme');
  } catch (e) {
    return null;
  }
};

const prefersDark = () =>
  typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;

export const DEFAULTS = {
  theme: legacyTheme() || (prefersDark() ? 'dark' : 'light'), // light | dark | dim
  lang: 'ar', // ar | en
  font: 'amiri', // amiri | naskh | scheherazade | cairo
  notify: {
    enabled: false,
    morning: '07:00',
    evening: '17:00',
    beforePrayer: 10, // دقائق قبل الصلاة (0 = متوقف)
    atPrayer: true,
    friday: true, // تذكير سورة الكهف
  },
  adhan: {
    enabled: false,
    volume: 0.8,
    voice: 'makkah', // makkah | alafasy | refaat | qatami
    fajrVoice: true, // أذان الفجر بـ«الصلاة خير من النوم»
    prayers: { Fajr: true, Dhuhr: true, Asr: true, Maghrib: true, Isha: true },
  },
};

const load = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved) {
      return {
        ...DEFAULTS,
        ...saved,
        notify: { ...DEFAULTS.notify, ...(saved.notify || {}) },
        adhan: {
          ...DEFAULTS.adhan,
          ...(saved.adhan || {}),
          prayers: { ...DEFAULTS.adhan.prayers, ...((saved.adhan || {}).prayers || {}) },
        },
      };
    }
  } catch (e) {}
  return DEFAULTS;
};

let state = load();
const listeners = new Set();

export const getSettings = () => state;

export function updateSettings(patch) {
  const next = typeof patch === 'function' ? patch(state) : { ...state, ...patch };
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {}
  listeners.forEach((l) => l());
}

const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useSettings() {
  return useSyncExternalStore(subscribe, getSettings, getSettings);
}

// خطوط القراءة
export const FONTS = {
  amiri: { label: 'Amiri — أميري', css: "'Amiri', serif", google: 'Amiri:wght@400;700' },
  naskh: { label: 'Noto Naskh — نسخ', css: "'Noto Naskh Arabic', serif", google: 'Noto+Naskh+Arabic:wght@400;600' },
  scheherazade: {
    label: 'Scheherazade — شهرزاد',
    css: "'Scheherazade New', serif",
    google: 'Scheherazade+New:wght@400;700',
  },
  cairo: { label: 'Cairo — القاهرة', css: "'Cairo', sans-serif", google: null },
};

const loadedFonts = new Set(['amiri', 'cairo']);
export function ensureFont(key) {
  const f = FONTS[key];
  if (!f || !f.google || loadedFonts.has(key)) return;
  loadedFonts.add(key);
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${f.google}&display=swap`;
  document.head.appendChild(link);
}
