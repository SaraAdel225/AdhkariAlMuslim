import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faLocationDot, faMosque } from '@fortawesome/free-solid-svg-icons';
import { href } from '../../router';
import { usePrayerTimes, nextPrayer, formatCountdown, format12, hijriText, useNow } from './usePrayerTimes';
import { useT, useLang } from '../../utils/i18n';
import './Prayer.css';

// شريط صغير في الصفحة الرئيسية: الصلاة القادمة + العد التنازلي
const PrayerStrip = () => {
  const t = useT();
  const lang = useLang();
  const en = lang === 'en';
  const { today, tomorrow, location } = usePrayerTimes();
  const now = useNow(1000);
  const next = nextPrayer(today, tomorrow, now);

  return (
    <section className="prayer-strip-wrap">
      <div className="container">
        <a className="prayer-strip" href={href('/prayer')}>
          <span className="strip-icon">
            <FontAwesomeIcon icon={faMosque} />
          </span>
          {next ? (
            <>
              <span className="strip-block">
                <small>{t('الصلاة القادمة', 'Next prayer')}</small>
                <strong>
                  {en ? next.en : next.label} · {format12(next.time, lang)}
                </strong>
              </span>
              <span className="strip-block strip-countdown">
                <small>{t('متبقي', 'Remaining')}</small>
                <strong>{formatCountdown(next.at - now)}</strong>
              </span>
              <span className="strip-block strip-hide-sm">
                <small>
                  <FontAwesomeIcon icon={faLocationDot} />{' '}
                  {location.type === 'coords' ? t('موقعي الحالي', 'My location') : en ? location.city : location.label}
                </small>
                <strong>{hijriText(today.date, lang)}</strong>
              </span>
            </>
          ) : (
            <span className="strip-block">
              <small>{t('مواقيت الصلاة', 'Prayer times')}</small>
              <strong>{t('جارٍ التحميل…', 'Loading…')}</strong>
            </span>
          )}
          <span className="strip-more">
            {t('كل المواقيت', 'All times')}
            <FontAwesomeIcon icon={faArrowLeft} className="flip-ltr" />
          </span>
        </a>
      </div>
    </section>
  );
};

export default PrayerStrip;
