import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faLocationCrosshairs, faLocationDot, faClock, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons';
import PageHeader from '../PageHeader/PageHeader';
import {
  usePrayerTimes,
  PRAYERS,
  CITIES,
  nextPrayer,
  currentPrayerKey,
  formatCountdown,
  format12,
  hijriText,
  useNow,
} from './usePrayerTimes';
import { useT, useLang } from '../../utils/i18n';
import './Prayer.css';

const Prayer = () => {
  const t = useT();
  const lang = useLang();
  const en = lang === 'en';
  const { status, today, tomorrow, error, location, locating, locateMe, chooseCity } = usePrayerTimes();
  const now = useNow(1000);
  const next = nextPrayer(today, tomorrow, now);
  const current = currentPrayerKey(today, now);

  const gregorian = now.toLocaleDateString(en ? 'en-GB' : 'ar-EG-u-nu-latn', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <>
      <PageHeader
        crumbs={[{ to: '/', label: t('الرئيسية', 'Home') }, { label: t('مواقيت الصلاة', 'Prayer times') }]}
        eyebrow={gregorian}
        title={t('مواقيت الصلاة', 'Prayer Times')}
        subtitle={today ? hijriText(today.date, lang) : ' '}
      />

      <section className="prayer-page">
        <div className="container">
          <div className="location-bar">
            <span className="location-current">
              <FontAwesomeIcon icon={faLocationDot} />
              {location.type === 'coords' ? t('موقعي الحالي', 'My location') : en ? location.city : location.label}
            </span>
            <select
              aria-label={t('اختر المدينة', 'Choose city')}
              value={location.type === 'city' ? location.city : ''}
              onChange={(e) => {
                const city = CITIES.find((c) => c.city === e.target.value);
                if (city) chooseCity(city);
              }}
            >
              {location.type !== 'city' && <option value="">{t('اختر مدينة…', 'Choose a city…')}</option>}
              {CITIES.map((c) => (
                <option key={c.city} value={c.city}>
                  {en ? c.city : c.label}
                </option>
              ))}
            </select>
            <button className="btn btn-outline" onClick={locateMe} disabled={locating}>
              <FontAwesomeIcon icon={faLocationCrosshairs} spin={locating} />
              {locating ? t('جارٍ التحديد…', 'Locating…') : t('استخدم موقعي', 'Use my location')}
            </button>
          </div>

          {error && (
            <p className="prayer-error" role="alert">
              <FontAwesomeIcon icon={faTriangleExclamation} />
              {status === 'error' && !today
                ? t('تعذّر تحميل المواقيت — تأكد من الاتصال بالإنترنت وحاول مرة أخرى.', 'Could not load prayer times — check your connection and try again.')
                : en && /[\u0600-\u06FF]/.test(error)
                ? 'Could not get your location — pick your city from the list.'
                : error}
            </p>
          )}

          {status === 'loading' && !today && <div className="prayer-skeleton" aria-busy="true" />}

          {today && next && (
            <>
              <div className="next-card">
                <div>
                  <span className="next-label">
                    <FontAwesomeIcon icon={faClock} /> {t('الصلاة القادمة', 'Next prayer')} {next.tomorrow && t('(غدًا)', '(tomorrow)')}
                  </span>
                  <h2>{en ? next.en : next.label}</h2>
                  <span className="next-time">{format12(next.time, lang)}</span>
                </div>
                <div className="countdown" aria-live="off">
                  <span className="countdown-value">{formatCountdown(next.at - now)}</span>
                  <span className="countdown-label">{t('ساعة : دقيقة : ثانية', 'hours : minutes : seconds')}</span>
                </div>
              </div>

              <div className="prayer-grid">
                {PRAYERS.map((p) => {
                  const isNext = next.key === p.key && !next.tomorrow;
                  const isCurrent = current === p.key;
                  return (
                    <div
                      key={p.key}
                      className={`prayer-card ${isNext ? 'is-next' : ''} ${isCurrent ? 'is-current' : ''} ${
                        p.notPrayer ? 'is-sunrise' : ''
                      }`}
                    >
                      <span className="prayer-name">{en ? p.en : p.label}</span>
                      <span className="prayer-time">{format12(today.timings[p.key], lang)}</span>
                      {isNext && <span className="prayer-badge">{t('القادمة', 'Next')}</span>}
                      {isCurrent && !isNext && <span className="prayer-badge soft">{t('الآن', 'Now')}</span>}
                    </div>
                  );
                })}
              </div>

              <p className="prayer-note">
                {location.type === 'city'
                  ? t('المواقيت من AlAdhan.com حسب طريقة الحساب المعتمدة في البلد.', 'Times from AlAdhan.com using the official calculation method for the country.')
                  : t('المواقيت من AlAdhan.com حسب أقرب طريقة حساب لموقعك.', 'Times from AlAdhan.com using the nearest calculation method to your location.')}
              </p>
            </>
          )}
        </div>
      </section>
    </>
  );
};

export default Prayer;
