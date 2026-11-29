import { useEffect, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faLocationCrosshairs, faLocationDot, faKaaba, faCompass, faCircleInfo } from '@fortawesome/free-solid-svg-icons';
import PageHeader from '../PageHeader/PageHeader';
import { useLocalState } from '../../utils/storage';
import { useT, useLang } from '../../utils/i18n';
import { CITIES, DEFAULT_LOCATION, LOCATION_KEY, qiblaBearing, distanceKm } from '../Prayer/usePrayerTimes';
import './Qibla.css';

const angleDiff = (a, b) => {
  const d = ((a - b + 540) % 360) - 180;
  return Math.abs(d);
};

const Qibla = () => {
  const t = useT();
  const lang = useLang();
  const [location, setLocation] = useLocalState(LOCATION_KEY, DEFAULT_LOCATION);
  const [heading, setHeading] = useState(null);
  const [compassState, setCompassState] = useState('idle'); // idle | waiting | active | unsupported | denied
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');
  const aligned = useRef(false);

  const city = location.type === 'city' ? CITIES.find((c) => c.city === location.city) : null;
  const lat = location.type === 'coords' ? location.lat : city && city.lat;
  const lng = location.type === 'coords' ? location.lng : city && city.lng;
  const bearing = lat != null ? qiblaBearing(lat, lng) : null;
  const distance = lat != null ? Math.round(distanceKm(lat, lng)) : null;

  // البوصلة
  useEffect(() => {
    if (compassState !== 'waiting' && compassState !== 'active') return;
    const onAbs = (e) => {
      if (e.alpha == null) return;
      setHeading((360 - e.alpha) % 360);
      setCompassState('active');
    };
    const onIOS = (e) => {
      if (e.webkitCompassHeading == null) return;
      setHeading(e.webkitCompassHeading);
      setCompassState('active');
    };
    window.addEventListener('deviceorientationabsolute', onAbs, true);
    window.addEventListener('deviceorientation', onIOS, true);
    const timer = setTimeout(() => setCompassState((s) => (s === 'waiting' ? 'unsupported' : s)), 3500);
    return () => {
      window.removeEventListener('deviceorientationabsolute', onAbs, true);
      window.removeEventListener('deviceorientation', onIOS, true);
      clearTimeout(timer);
    };
  }, [compassState]);

  // اهتزاز خفيف لما تبقى في اتجاه القبلة
  const isAligned = heading != null && bearing != null && angleDiff(heading, bearing) < 4;
  useEffect(() => {
    if (isAligned && !aligned.current && navigator.vibrate) navigator.vibrate([40, 40, 40]);
    aligned.current = isAligned;
  }, [isAligned]);

  const startCompass = async () => {
    const DOE = window.DeviceOrientationEvent;
    if (!DOE) {
      setCompassState('unsupported');
      return;
    }
    if (typeof DOE.requestPermission === 'function') {
      try {
        const res = await DOE.requestPermission();
        if (res !== 'granted') {
          setCompassState('denied');
          return;
        }
      } catch (e) {
        setCompassState('denied');
        return;
      }
    }
    setCompassState('waiting');
  };

  const locate = () => {
    if (!navigator.geolocation) return setError(t('المتصفح لا يدعم تحديد الموقع', 'Geolocation is not supported'));
    setLocating(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setLocation({ type: 'coords', lat: pos.coords.latitude, lng: pos.coords.longitude, label: 'موقعي الحالي' });
      },
      () => {
        setLocating(false);
        setError(t('لم نتمكن من تحديد موقعك — اختر مدينتك من القائمة', 'Could not get your location — pick your city'));
      },
      { timeout: 10000 }
    );
  };

  const dialRotation = heading != null ? -heading : 0;
  const locLabel =
    location.type === 'coords' ? t('موقعي الحالي', 'My location') : lang === 'en' ? location.city : location.label;

  return (
    <>
      <PageHeader
        crumbs={[{ to: '/', label: t('الرئيسية', 'Home') }, { label: t('اتجاه القبلة', 'Qibla') }]}
        title={t('اتجاه القبلة', 'Qibla Direction')}
        subtitle={t('وجّه أعلى الموبايل ناحية السهم الذهبي.', 'Point the top of your phone toward the golden arrow.')}
      />

      <section className="qibla-page">
        <div className="container">
          <div className="location-bar">
            <span className="location-current">
              <FontAwesomeIcon icon={faLocationDot} />
              {locLabel}
            </span>
            <select
              aria-label={t('اختر المدينة', 'Choose city')}
              value={location.type === 'city' ? location.city : ''}
              onChange={(e) => {
                const c = CITIES.find((x) => x.city === e.target.value);
                if (c) setLocation({ type: 'city', ...c });
              }}
            >
              {location.type !== 'city' && <option value="">{t('اختر مدينة…', 'Choose a city…')}</option>}
              {CITIES.map((c) => (
                <option key={c.city} value={c.city}>
                  {lang === 'en' ? c.city : c.label}
                </option>
              ))}
            </select>
            <button className="btn btn-outline" onClick={locate} disabled={locating}>
              <FontAwesomeIcon icon={faLocationCrosshairs} spin={locating} />
              {locating ? t('جارٍ التحديد…', 'Locating…') : t('استخدم موقعي', 'Use my location')}
            </button>
          </div>
          {error && <p className="qibla-error">{error}</p>}

          {bearing != null && (
            <div className="qibla-layout">
              <div className={`compass ${isAligned ? 'is-aligned' : ''}`}>
                <div className="compass-dial" style={{ transform: `rotate(${dialRotation}deg)` }}>
                  {['N', 'E', 'S', 'W'].map((d, i) => (
                    <span key={d} className={`cardinal c-${d}`} style={{ transform: `rotate(${i * 90}deg)` }}>
                      <b style={{ transform: `rotate(${-i * 90 - dialRotation}deg)` }}>{lang === 'en' ? d : { N: 'ش', E: 'ق', S: 'ج', W: 'غ' }[d]}</b>
                    </span>
                  ))}
                  {Array.from({ length: 72 }, (_, i) => (
                    <i key={i} className={`tick ${i % 6 === 0 ? 'major' : ''}`} style={{ transform: `rotate(${i * 5}deg)` }} />
                  ))}
                  <div className="qibla-needle" style={{ transform: `rotate(${bearing}deg)` }}>
                    <span className="needle-line" />
                    <span className="needle-kaaba">
                      <FontAwesomeIcon icon={faKaaba} />
                    </span>
                  </div>
                </div>
                <span className="phone-marker" aria-hidden="true" />
                <div className="compass-center">
                  <strong>{Math.round(bearing)}°</strong>
                  <small>{t('من الشمال', 'from North')}</small>
                </div>
              </div>

              <div className="qibla-info">
                {isAligned && <p className="aligned-msg">{t('أنت الآن في اتجاه القبلة', 'You are facing the Qibla')}</p>}
                <div className="info-grid">
                  <div>
                    <small>{t('زاوية القبلة', 'Qibla angle')}</small>
                    <strong>{Math.round(bearing)}°</strong>
                  </div>
                  <div>
                    <small>{t('المسافة إلى مكة', 'Distance to Makkah')}</small>
                    <strong>
                      {distance.toLocaleString(lang === 'en' ? 'en' : 'ar-EG-u-nu-latn')} {t('كم', 'km')}
                    </strong>
                  </div>
                  {heading != null && (
                    <div>
                      <small>{t('اتجاه الموبايل', 'Phone heading')}</small>
                      <strong>{Math.round(heading)}°</strong>
                    </div>
                  )}
                </div>

                {compassState === 'idle' && (
                  <button className="btn btn-gold" onClick={startCompass}>
                    <FontAwesomeIcon icon={faCompass} />
                    {t('تشغيل البوصلة', 'Start compass')}
                  </button>
                )}
                {compassState === 'waiting' && <p className="muted">{t('جارٍ تشغيل البوصلة…', 'Starting compass…')}</p>}
                {(compassState === 'unsupported' || compassState === 'denied') && (
                  <p className="note">
                    <FontAwesomeIcon icon={faCircleInfo} />
                    {compassState === 'denied'
                      ? t('لم يتم السماح باستخدام البوصلة.', 'Compass permission was denied.')
                      : t(
                          'الجهاز ده مفيهوش بوصلة (زي الكمبيوتر). استخدم الزاوية: القبلة على بعد ' + Math.round(bearing) + '° من الشمال في اتجاه عقارب الساعة.',
                          `No compass on this device. Use the angle: Qibla is ${Math.round(bearing)}° clockwise from North.`
                        )}
                  </p>
                )}
                <p className="note">
                  <FontAwesomeIcon icon={faCircleInfo} />
                  {t(
                    'للدقة: امسك الموبايل بشكل أفقي بعيد عن المعادن والأجهزة، ولو الاتجاه مش ثابت حرّك الموبايل على شكل رقم 8.',
                    'For accuracy: hold the phone flat, away from metal and electronics. If unstable, move it in a figure‑8.'
                  )}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
};

export default Qibla;
