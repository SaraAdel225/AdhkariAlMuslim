import { useCallback, useEffect, useState } from 'react';

// ===== أدوات عامة =====
const read = (key, fallback) => {
  try {
    const v = localStorage.getItem(key);
    return v !== null ? JSON.parse(v) : fallback;
  } catch (e) {
    return fallback;
  }
};

const write = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {}
};

// تاريخ بالشكل YYYY-MM-DD حسب توقيت الجهاز
export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const addDays = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

// قيمة محفوظة في المتصفح
export function useLocalState(key, initial) {
  const [value, setValue] = useState(() => read(key, initial));
  useEffect(() => write(key, value), [key, value]);
  return [value, setValue];
}

// ===== حفظ تقدّم العدّ — بيرجع للصفر كل يوم =====
const PROGRESS_KEY = 'adhkar-progress-v2';

const loadProgress = () => {
  const saved = read(PROGRESS_KEY, null);
  return saved && saved.date === dayKey() ? saved.counts || {} : {};
};

export function useProgress() {
  const [counts, setCounts] = useState(loadProgress);

  useEffect(() => write(PROGRESS_KEY, { date: dayKey(), counts }), [counts]);

  // لو الصفحة فضلت مفتوحة لليوم اللي بعده
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') setCounts(loadProgress());
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  return [counts, setCounts];
}

// ===== المفضلة =====
const FAV_KEY = 'favorites-v1';
const emptyFavs = { cats: [], adhkar: [] };

export function useFavorites() {
  const [favs, setFavs] = useState(() => ({ ...emptyFavs, ...read(FAV_KEY, emptyFavs) }));

  useEffect(() => write(FAV_KEY, favs), [favs]);

  const toggle = useCallback((type, id) => {
    setFavs((f) => {
      const list = f[type] || [];
      const exists = list.includes(id);
      return { ...f, [type]: exists ? list.filter((x) => x !== id) : [id, ...list] };
    });
  }, []);

  return {
    favs,
    isCatFav: (catId) => favs.cats.includes(catId),
    isDhikrFav: (key) => favs.adhkar.includes(key),
    toggleCat: (catId) => toggle('cats', catId),
    toggleDhikr: (key) => toggle('adhkar', key),
  };
}

export const dhikrFavKey = (catId, itemId) => `${catId}:${itemId}`;

// ===== سجل الإتمام اليومي (للإحصائيات) =====
// { "2026-11-29": ["1:morning", "2:all"] }
const HISTORY_KEY = 'adhkar-history-v1';

export const loadHistory = () => read(HISTORY_KEY, {});

export function recordCompletion(key) {
  const history = loadHistory();
  const today = dayKey();
  const list = history[today] || [];
  if (!list.includes(key)) {
    history[today] = [...list, key];
    write(HISTORY_KEY, history);
  }
  return history;
}

const dayMatches = (history, day, test) => (history[day] || []).some(test);

/**
 * عدد الأيام المتتالية لحد النهارده
 * (لو النهارده لسه ما خلصش، بنعد من امبارح عشان السلسلة ما تتقطعش قبل آخر اليوم)
 */
export function currentStreak(history, test = () => true) {
  let d = new Date();
  if (!dayMatches(history, dayKey(d), test)) d = addDays(d, -1);
  let n = 0;
  while (dayMatches(history, dayKey(d), test)) {
    n += 1;
    d = addDays(d, -1);
  }
  return n;
}

export function bestStreak(history, test = () => true) {
  const days = Object.keys(history)
    .filter((d) => dayMatches(history, d, test))
    .sort();
  let best = 0;
  let run = 0;
  let prev = null;
  days.forEach((d) => {
    const isNext = prev && dayKey(addDays(new Date(`${prev}T12:00:00`), 1)) === d;
    run = isNext ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  });
  return best;
}

// ===== المسبحة =====
const TASBEEH_KEY = 'tasbeeh-stats-v1';

export const loadTasbeehStats = () => {
  const s = read(TASBEEH_KEY, { total: 0, days: {} });
  return { total: s.total || 0, days: s.days || {} };
};

export function addTasbeeh(n = 1) {
  const s = loadTasbeehStats();
  const today = dayKey();
  s.total += n;
  s.days[today] = (s.days[today] || 0) + n;
  write(TASBEEH_KEY, s);
  return s;
}
