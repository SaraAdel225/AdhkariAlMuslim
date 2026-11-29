import { useCallback, useEffect, useState } from 'react';
import { useLocalState, dayKey, addDays } from '../../utils/storage';

// المواقيت من AlAdhan API (مجاني ومن غير مفتاح)
const API = 'https://api.aladhan.com/v1';

export const PRAYERS = [
  { key: 'Fajr', label: 'الفجر', en: 'Fajr' },
  { key: 'Sunrise', label: 'الشروق', en: 'Sunrise', notPrayer: true },
  { key: 'Dhuhr', label: 'الظهر', en: 'Dhuhr' },
  { key: 'Asr', label: 'العصر', en: 'Asr' },
  { key: 'Maghrib', label: 'المغرب', en: 'Maghrib' },
  { key: 'Isha', label: 'العشاء', en: 'Isha' },
];

// method: 5 = الهيئة المصرية العامة للمساحة، 4 = أم القرى، 16 = دبي، 9 = الكويت، 10 = قطر
export const CITIES = [
  { city: 'Cairo', lat: 30.0444, lng: 31.2357, country: 'Egypt', label: 'القاهرة', method: 5 },
  { city: 'Giza', lat: 30.0131, lng: 31.2089, country: 'Egypt', label: 'الجيزة', method: 5 },
  { city: 'Alexandria', lat: 31.2001, lng: 29.9187, country: 'Egypt', label: 'الإسكندرية', method: 5 },
  { city: 'Mansoura', lat: 31.0409, lng: 31.3785, country: 'Egypt', label: 'المنصورة', method: 5 },
  { city: 'Tanta', lat: 30.7865, lng: 31.0004, country: 'Egypt', label: 'طنطا', method: 5 },
  { city: 'Zagazig', lat: 30.5877, lng: 31.502, country: 'Egypt', label: 'الزقازيق', method: 5 },
  { city: 'Port Said', lat: 31.2653, lng: 32.3019, country: 'Egypt', label: 'بورسعيد', method: 5 },
  { city: 'Ismailia', lat: 30.5965, lng: 32.2715, country: 'Egypt', label: 'الإسماعيلية', method: 5 },
  { city: 'Suez', lat: 29.9668, lng: 32.5498, country: 'Egypt', label: 'السويس', method: 5 },
  { city: 'Asyut', lat: 27.181, lng: 31.1837, country: 'Egypt', label: 'أسيوط', method: 5 },
  { city: 'Luxor', lat: 25.6872, lng: 32.6396, country: 'Egypt', label: 'الأقصر', method: 5 },
  { city: 'Aswan', lat: 24.0889, lng: 32.8998, country: 'Egypt', label: 'أسوان', method: 5 },
  { city: 'Makkah', lat: 21.3891, lng: 39.8579, country: 'Saudi Arabia', label: 'مكة المكرمة', method: 4 },
  { city: 'Madinah', lat: 24.5247, lng: 39.5692, country: 'Saudi Arabia', label: 'المدينة المنورة', method: 4 },
  { city: 'Riyadh', lat: 24.7136, lng: 46.6753, country: 'Saudi Arabia', label: 'الرياض', method: 4 },
  { city: 'Jeddah', lat: 21.4858, lng: 39.1925, country: 'Saudi Arabia', label: 'جدة', method: 4 },
  { city: 'Dubai', lat: 25.2048, lng: 55.2708, country: 'United Arab Emirates', label: 'دبي', method: 16 },
  { city: 'Kuwait City', lat: 29.3759, lng: 47.9774, country: 'Kuwait', label: 'الكويت', method: 9 },
  { city: 'Doha', lat: 25.2854, lng: 51.531, country: 'Qatar', label: 'الدوحة', method: 10 },
];

export const DEFAULT_LOCATION = { type: 'city', ...CITIES[0] };
export const LOCATION_KEY = 'prayer-location-v1';

const apiDate = (d) =>
  `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;

const buildUrl = (loc, date) => {
  if (loc.type === 'coords') {
    return `${API}/timings/${apiDate(date)}?latitude=${loc.lat}&longitude=${loc.lng}`;
  }
  return `${API}/timingsByCity/${apiDate(date)}?city=${encodeURIComponent(loc.city)}&country=${encodeURIComponent(
    loc.country
  )}&method=${loc.method}`;
};

const locKey = (loc) => (loc.type === 'coords' ? `${loc.lat.toFixed(2)},${loc.lng.toFixed(2)}` : loc.city);

// "04:52 (EET)" → Date النهارده الساعة 4:52
export const timeToDate = (hhmm, base = new Date()) => {
  const [h, m] = hhmm.slice(0, 5).split(':').map(Number);
  const d = new Date(base);
  d.setHours(h, m, 0, 0);
  return d;
};

export const format12 = (hhmm, lang = 'ar') => {
  const [h, m] = hhmm.slice(0, 5).split(':').map(Number);
  const suffix = lang === 'en' ? (h < 12 ? 'AM' : 'PM') : h < 12 ? 'ص' : 'م';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
};

export const fetchDay = async (loc, date) => {
  const cacheKey = `prayer-cache:${locKey(loc)}:${dayKey(date)}`;
  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) return JSON.parse(cached);
  } catch (e) {}
  const res = await fetch(buildUrl(loc, date));
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (json.code !== 200 || !json.data) throw new Error('bad response');
  const data = { timings: json.data.timings, date: json.data.date };
  try {
    localStorage.setItem(cacheKey, JSON.stringify(data));
  } catch (e) {}
  return data;
};

export function usePrayerTimes() {
  const [location, setLocation] = useLocalState(LOCATION_KEY, DEFAULT_LOCATION);
  const [state, setState] = useState({ status: 'loading', today: null, tomorrow: null, error: null });
  const [locating, setLocating] = useState(false);
  const [day, setDay] = useState(dayKey());

  // تحديث عند بداية يوم جديد
  useEffect(() => {
    const t = setInterval(() => {
      const k = dayKey();
      setDay((d) => (d === k ? d : k));
    }, 60 * 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ ...s, status: s.today ? 'refreshing' : 'loading', error: null }));
    const now = new Date();
    Promise.all([fetchDay(location, now), fetchDay(location, addDays(now, 1))])
      .then(([today, tomorrow]) => {
        if (!cancelled) setState({ status: 'ready', today, tomorrow, error: null });
      })
      .catch((err) => {
        if (!cancelled) setState((s) => ({ ...s, status: 'error', error: err.message }));
      });
    return () => {
      cancelled = true;
    };
  }, [location, day]);

  const locateMe = useCallback(() => {
    if (!navigator.geolocation) {
      setState((s) => ({ ...s, error: 'المتصفح لا يدعم تحديد الموقع' }));
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setLocation({
          type: 'coords',
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: 'موقعي الحالي',
        });
      },
      () => {
        setLocating(false);
        setState((s) => ({ ...s, error: 'لم نتمكن من تحديد موقعك — اختر مدينتك من القائمة' }));
      },
      { timeout: 10000, maximumAge: 60 * 60 * 1000 }
    );
  }, [setLocation]);

  const chooseCity = useCallback((city) => setLocation({ type: 'city', ...city }), [setLocation]);

  return { ...state, location, locating, locateMe, chooseCity };
}

// الصلاة القادمة + الوقت المتبقي
export function nextPrayer(today, tomorrow, now = new Date()) {
  if (!today) return null;
  for (const p of PRAYERS) {
    if (p.notPrayer) continue;
    const at = timeToDate(today.timings[p.key], now);
    if (at > now) return { ...p, at, time: today.timings[p.key] };
  }
  const src = tomorrow || today;
  const at = timeToDate(src.timings.Fajr, addDays(now, 1));
  return { ...PRAYERS[0], at, time: src.timings.Fajr, tomorrow: true };
}

// الصلاة الحالية (للتمييز في الجدول)
export function currentPrayerKey(today, now = new Date()) {
  if (!today) return null;
  let current = 'Isha';
  for (const p of PRAYERS) {
    if (p.notPrayer) continue;
    if (timeToDate(today.timings[p.key], now) <= now) current = p.key;
  }
  const fajr = timeToDate(today.timings.Fajr, now);
  return now < fajr ? 'Isha' : current;
}

export const formatCountdown = (ms) => {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map((n) => String(n).padStart(2, '0')).join(':');
};

export const hijriText = (date, lang = 'ar') => {
  if (!date || !date.hijri) return '';
  const h = date.hijri;
  if (lang === 'en') return `${Number(h.day)} ${h.month && h.month.en ? h.month.en : ''} ${h.year} AH`;
  return `${Number(h.day)} ${h.month && h.month.ar ? h.month.ar : ''} ${h.year} هـ`;
};

// ===== اتجاه القبلة =====
export const KAABA = { lat: 21.422487, lng: 39.826206 };
const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;

export function qiblaBearing(lat, lng) {
  const φ1 = rad(lat);
  const φ2 = rad(KAABA.lat);
  const Δλ = rad(KAABA.lng - lng);
  const θ = Math.atan2(Math.sin(Δλ), Math.cos(φ1) * Math.tan(φ2) - Math.sin(φ1) * Math.cos(Δλ));
  return (deg(θ) + 360) % 360;
}

export function distanceKm(lat, lng, to = KAABA) {
  const R = 6371;
  const dφ = rad(to.lat - lat);
  const dλ = rad(to.lng - lng);
  const a = Math.sin(dφ / 2) ** 2 + Math.cos(rad(lat)) * Math.cos(rad(to.lat)) * Math.sin(dλ / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function useNow(interval = 1000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), interval);
    return () => clearInterval(t);
  }, [interval]);
  return now;
}
