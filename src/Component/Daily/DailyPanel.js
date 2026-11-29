import { useMemo, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faQuoteRight, faCopy, faImage, faArrowLeft, faCalendarDays, faMoon, faCheck } from '@fortawesome/free-solid-svg-icons';
import data from '../Adhkari/adhkar.json';
import { href } from '../../router';
import { useT, useLang } from '../../utils/i18n';
import { pathOf, catName, cleanText } from '../../utils/adhkar';
import { hijri, hijriLabel, dayNotes, upcomingOccasions, dayIndex } from '../../utils/hijri';
import { shareDhikrImage } from '../../utils/shareImage';
import './Daily.css';

// الأقسام اللي بنختار منها ذكر اليوم
const POOL_CATS = [1, 2, 27, 34, 35, 85, 107, 108, 129, 130];
const POOL = data
  .filter((c) => POOL_CATS.includes(c.id))
  .flatMap((c) => c.array.map((item) => ({ cat: c, item, text: cleanText(item.text) })))
  .filter((x) => x.text.length >= 25 && x.text.length <= 320);

const daysText = (n, en) => {
  if (en) return n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`;
  if (n === 0) return 'اليوم';
  if (n === 1) return 'غدًا';
  if (n === 2) return 'بعد يومين';
  return n <= 10 ? `بعد ${n} أيام` : `بعد ${n} يومًا`;
};

const DailyPanel = () => {
  const t = useT();
  const lang = useLang();
  const en = lang === 'en';
  const [copied, setCopied] = useState(false);
  const today = new Date();

  const pick = useMemo(() => POOL[((dayIndex(today) % POOL.length) + POOL.length) % POOL.length], [today.toDateString()]); // eslint-disable-line react-hooks/exhaustive-deps
  const h = hijri(today);
  const notes = dayNotes(today);
  const next = useMemo(() => upcomingOccasions(today).slice(0, 2), [today.toDateString()]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!pick) return null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${pick.text}\n\n— ${pick.cat.category}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch (e) {}
  };

  return (
    <section className="daily">
      <div className="container daily-grid">
        <article className="daily-dhikr">
          <span className="daily-label">
            <FontAwesomeIcon icon={faQuoteRight} />
            {t('ذكر اليوم', 'Dhikr of the day')}
          </span>
          <p className="ar-text daily-text">{pick.text}</p>
          <div className="daily-actions">
            <a href={`${href(pathOf(pick.cat))}?d=${pick.item.id}`} className="daily-source">
              {catName(pick.cat, lang)}
              <FontAwesomeIcon icon={faArrowLeft} className="flip-ltr" />
            </a>
            <div>
              <button onClick={copy} aria-label={t('نسخ', 'Copy')} title={t('نسخ', 'Copy')}>
                <FontAwesomeIcon icon={copied ? faCheck : faCopy} />
              </button>
              <button
                onClick={() =>
                  shareDhikrImage({
                    text: pick.text,
                    title: 'ذكر اليوم',
                    footer: `أذكار المسلم · ${window.location.host}`,
                    filename: 'dhikr-of-the-day.png',
                  })
                }
                aria-label={t('مشاركة كصورة', 'Share as image')}
                title={t('مشاركة كصورة', 'Share as image')}
              >
                <FontAwesomeIcon icon={faImage} />
              </button>
            </div>
          </div>
        </article>

        <aside className="daily-today">
          <span className="daily-label">
            <FontAwesomeIcon icon={faMoon} />
            {t('اليوم', 'Today')}
          </span>
          <p className="today-date">
            {today.toLocaleDateString(en ? 'en-GB' : 'ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          {h && <p className="today-hijri">{hijriLabel(h, lang)}</p>}

          {notes.length > 0 && (
            <ul className="today-notes">
              {notes.map((n) => (
                <li key={n.key} className={n.fast ? 'is-fast' : ''}>
                  {en ? n.en : n.ar}
                </li>
              ))}
            </ul>
          )}

          {next.length > 0 && (
            <div className="today-next">
              {next.map((o) => (
                <div key={o.key}>
                  <strong>{en ? o.en : o.ar}</strong>
                  <span>{daysText(o.days, en)}</span>
                </div>
              ))}
            </div>
          )}

          <a href={href('/occasions')} className="today-more">
            <FontAwesomeIcon icon={faCalendarDays} />
            {t('كل المناسبات', 'All occasions')}
          </a>
        </aside>
      </div>
    </section>
  );
};

export default DailyPanel;
