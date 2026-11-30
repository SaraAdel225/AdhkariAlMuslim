import { useEffect, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faVolumeXmark, faMosque } from '@fortawesome/free-solid-svg-icons';
import { getSettings } from '../../utils/settings';
import { dayKey, loadHistory } from '../../utils/storage';
import { fetchDay, PRAYERS, timeToDate, DEFAULT_LOCATION, LOCATION_KEY } from '../Prayer/usePrayerTimes';
import { showNotification, playAdhan, stopAdhan } from './pwa';
import './Settings.css';

/**
 * التذكيرات — بتشتغل طول ما الموقع (أو التطبيق) مفتوح، حتى لو في الخلفية.
 * كل تذكير بيظهر مرة واحدة في اليوم.
 */
const FIRED_KEY = 'reminders-fired-v1';
const WINDOW_MS = 10 * 60 * 1000; // لو الجهاز كان نايم وصحي خلال 10 دقايق، التذكير لسه يظهر

const firedToday = () => {
  try {
    const s = JSON.parse(localStorage.getItem(FIRED_KEY));
    return s && s.date === dayKey() ? s.keys : [];
  } catch (e) {
    return [];
  }
};

const markFired = (key) => {
  const keys = firedToday();
  if (!keys.includes(key)) keys.push(key);
  try {
    localStorage.setItem(FIRED_KEY, JSON.stringify({ date: dayKey(), keys }));
  } catch (e) {}
};

const getLocation = () => {
  try {
    return JSON.parse(localStorage.getItem(LOCATION_KEY)) || DEFAULT_LOCATION;
  } catch (e) {
    return DEFAULT_LOCATION;
  }
};

const prayerName = (key, en) => {
  const ar = (PRAYERS.find((p) => p.key === key) || {}).label;
  return en ? key : ar;
};

async function buildEvents(now) {
  const s = getSettings();
  const en = s.lang === 'en';
  const events = [];
  const n = s.notify;

  if (n.enabled) {
    const doneToday = loadHistory()[dayKey(now)] || [];
    if (!doneToday.includes('1:morning')) {
      events.push({
        key: 'morning',
        at: timeToDate(n.morning, now),
        title: en ? 'Morning Adhkar' : 'أذكار الصباح',
        body: en ? "Start your day with remembrance of Allah" : 'ابدأ يومك بذكر الله — أذكار الصباح في انتظارك',
        url: '/adhkar/morning',
      });
    }
    if (!doneToday.includes('1:evening')) {
      events.push({
        key: 'evening',
        at: timeToDate(n.evening, now),
        title: en ? 'Evening Adhkar' : 'أذكار المساء',
        body: en ? 'Time for the evening adhkar' : 'حان وقت أذكار المساء',
        url: '/adhkar/evening',
      });
    }
    if (n.friday && now.getDay() === 5) {
      events.push({
        key: 'friday',
        at: timeToDate('10:00', now),
        title: en ? "Jumu'ah Mubarak" : 'جمعة مباركة',
        body: en
          ? "Don't forget Surat Al-Kahf and sending salawat upon the Prophet ﷺ"
          : 'لا تنسَ قراءة سورة الكهف والإكثار من الصلاة على النبي ﷺ',
        url: '/occasions',
      });
    }
  }

  const wantPrayers = (n.enabled && (n.beforePrayer > 0 || n.atPrayer)) || s.adhan.enabled;
  if (wantPrayers) {
    let day;
    try {
      day = await fetchDay(getLocation(), now);
    } catch (e) {
      day = null;
    }
    if (day) {
      PRAYERS.filter((p) => !p.notPrayer).forEach((p) => {
        const at = timeToDate(day.timings[p.key], now);
        const name = prayerName(p.key, en);
        if (n.enabled && n.beforePrayer > 0) {
          events.push({
            key: `before-${p.key}`,
            at: new Date(at.getTime() - n.beforePrayer * 60000),
            title: en ? `${name} in ${n.beforePrayer} min` : `صلاة ${name} بعد ${n.beforePrayer} دقائق`,
            body: en ? 'Get ready for the prayer' : 'استعد للصلاة',
            url: '/prayer',
          });
        }
        const adhanOn = s.adhan.enabled && s.adhan.prayers[p.key] !== false;
        if ((n.enabled && n.atPrayer) || adhanOn) {
          events.push({
            key: `at-${p.key}`,
            at,
            title: en ? `Time for ${name}` : `حان الآن موعد صلاة ${name}`,
            body: en ? 'Prayer time has started' : 'حيّ على الصلاة',
            url: '/prayer',
            notify: n.enabled && n.atPrayer,
            adhan: adhanOn,
            prayer: p.key,
          });
        }
      });
    }
  }
  return events;
}

const Reminders = () => {
  const [adhanFor, setAdhanFor] = useState(null);

  useEffect(() => {
    let stopped = false;

    const check = async () => {
      const now = new Date();
      const fired = firedToday();
      const events = await buildEvents(now);
      if (stopped) return;
      for (const ev of events) {
        if (fired.includes(ev.key)) continue;
        const diff = now - ev.at;
        if (diff >= 0 && diff < WINDOW_MS) {
          markFired(ev.key);
          if (ev.notify !== false) showNotification(ev.title, ev.body, ev.url);
          if (ev.adhan) {
            const a = getSettings().adhan;
            setAdhanFor(ev.title);
            playAdhan(a.volume, { voice: a.voice, prayer: ev.prayer, fajrVoice: a.fajrVoice, onEnd: () => setAdhanFor(null) });
          }
        }
      }
    };

    check();
    const t = setInterval(check, 20 * 1000);
    return () => {
      stopped = true;
      clearInterval(t);
    };
  }, []);

  if (!adhanFor) return null;
  const en = getSettings().lang === 'en';
  return (
    <div className="adhan-bar" role="status">
      <FontAwesomeIcon icon={faMosque} />
      <span>{adhanFor}</span>
      <button
        onClick={() => {
          stopAdhan();
          setAdhanFor(null);
        }}
      >
        <FontAwesomeIcon icon={faVolumeXmark} />
        {en ? 'Stop' : 'إيقاف'}
      </button>
    </div>
  );
};

export default Reminders;
