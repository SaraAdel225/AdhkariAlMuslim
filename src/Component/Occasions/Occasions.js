import { useMemo } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleInfo, faUtensils, faMoon } from '@fortawesome/free-solid-svg-icons';
import PageHeader from '../PageHeader/PageHeader';
import { useT, useLang } from '../../utils/i18n';
import { hijri, hijriLabel, hijriSupported, upcomingOccasions, upcomingFastDays, dayNotes } from '../../utils/hijri';
import './Occasions.css';

const daysWord = (n, en) => {
  if (en) return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `${n} days`;
  if (n === 0) return 'اليوم';
  if (n === 1) return 'غدًا';
  if (n === 2) return 'يومان';
  return n <= 10 ? `${n} أيام` : `${n} يومًا`;
};

const Occasions = () => {
  const t = useT();
  const lang = useLang();
  const en = lang === 'en';
  const today = new Date();
  const key = today.toDateString();

  const list = useMemo(() => upcomingOccasions(new Date()), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const fasts = useMemo(() => upcomingFastDays(new Date(), 14), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const notes = dayNotes(today);
  const h = hijri(today);
  const locale = en ? 'en-GB' : 'ar-EG-u-nu-latn';

  return (
    <>
      <PageHeader
        crumbs={[{ to: '/', label: t('الرئيسية', 'Home') }, { label: t('المناسبات', 'Occasions') }]}
        eyebrow={today.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        title={t('المناسبات الإسلامية', 'Islamic Occasions')}
        subtitle={h ? hijriLabel(h, lang) : ''}
      />

      <section className="occasions-page">
        <div className="container">
          {!hijriSupported() && (
            <p className="occ-warning">{t('المتصفح ده لا يدعم التقويم الهجري.', 'This browser does not support the Hijri calendar.')}</p>
          )}

          {notes.length > 0 && (
            <div className="occ-today">
              <h2>{t('اليوم', 'Today')}</h2>
              <ul>
                {notes.map((n) => (
                  <li key={n.key} className={n.fast ? 'is-fast' : ''}>
                    <FontAwesomeIcon icon={n.fast ? faUtensils : faMoon} />
                    {en ? n.en : n.ar}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <h2 className="occ-heading">{t('المناسبات القادمة', 'Upcoming occasions')}</h2>
          <div className="occ-grid">
            {list.map((o, i) => (
              <article key={o.key} className={`occ-card ${i === 0 ? 'is-next' : ''}`}>
                <div className="occ-count">
                  <strong>{o.days === 0 ? '✓' : o.days}</strong>
                  <span>{o.days === 0 ? daysWord(0, en) : en ? (o.days === 1 ? 'day' : 'days') : o.days === 1 ? 'يوم' : o.days === 2 ? 'يومان' : o.days <= 10 ? 'أيام' : 'يومًا'}</span>
                </div>
                <div className="occ-body">
                  <h3>{en ? o.en : o.ar}</h3>
                  <p className="occ-date">
                    {hijriLabel(o.hijri, lang)} · {o.date.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })}
                  </p>
                  <p>{en ? o.descEn : o.descAr}</p>
                </div>
              </article>
            ))}
          </div>

          <h2 className="occ-heading">{t('أيام الصيام المستحب (أسبوعين)', 'Recommended fasting days (next 2 weeks)')}</h2>
          {fasts.length === 0 ? (
            <p className="muted">{t('لا توجد أيام صيام مستحب في الأسبوعين القادمين.', 'No recommended fasts in the next two weeks.')}</p>
          ) : (
            <ul className="fast-list">
              {fasts.map((f) => (
                <li key={f.key}>
                  <span className="fast-day">
                    <strong>{f.date.toLocaleDateString(locale, { weekday: 'long' })}</strong>
                    <small>
                      {f.date.toLocaleDateString(locale, { day: 'numeric', month: 'short' })} · {hijriLabel(hijri(f.date), lang)}
                    </small>
                  </span>
                  <span className="fast-why">{f.notes.map((n) => (en ? n.en : n.ar)).join(' · ')}</span>
                  <span className="fast-in">{daysWord(f.days, en)}</span>
                </li>
              ))}
            </ul>
          )}

          <p className="occ-note">
            <FontAwesomeIcon icon={faCircleInfo} />
            {t(
              'التواريخ محسوبة بتقويم أم القرى، وبداية الشهور الفعلية ممكن تختلف يومًا حسب رؤية الهلال في بلدك — تابع الإعلان الرسمي.',
              'Dates use the Umm al-Qura calendar; actual month starts may differ by a day based on local moon sighting.'
            )}
          </p>
        </div>
      </section>
    </>
  );
};

export default Occasions;
