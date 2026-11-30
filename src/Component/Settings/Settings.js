import { useEffect, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faMobileScreenButton,
  faBookOpenReader,
  faBell,
  faMosque,
  faCloudArrowDown,
  faCheck,
  faTrashCan,
  faPlay,
  faStop,
  faCircleInfo,
  faCircleCheck,
  faVolumeXmark,
} from '@fortawesome/free-solid-svg-icons';
import data from '../Adhkari/adhkar.json';
import PageHeader from '../PageHeader/PageHeader';
import { useSettings, updateSettings, FONTS, ensureFont } from '../../utils/settings';
import { useT } from '../../utils/i18n';
import {
  useInstallPrompt,
  isIOS,
  notificationsSupported,
  requestNotifications,
  showNotification,
  playAdhan,
  stopAdhan,
  cachedAudioSet,
  cacheAudio,
  clearAudioCache,
  audioUrl,
  ADHAN_VOICES,
  cacheAdhan,
} from './pwa';
import { PRAYERS } from '../Prayer/usePrayerTimes';
import './Settings.css';

const ALL_AUDIO = [...new Set(data.flatMap((c) => c.array.map((i) => i.audio)))];
const AUDIO_MB = 122;

const Section = ({ icon, title, children }) => (
  <section className="settings-card">
    <h2>
      <FontAwesomeIcon icon={icon} />
      {title}
    </h2>
    {children}
  </section>
);

const Toggle = ({ checked, onChange, label, hint }) => (
  <label className="toggle-row">
    <span>
      {label}
      {hint && <small>{hint}</small>}
    </span>
    <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    <span className="switch" aria-hidden="true" />
  </label>
);

const Settings = () => {
  const t = useT();
  const s = useSettings();
  const { canInstall, installed, install } = useInstallPrompt();
  const [permission, setPermission] = useState(notificationsSupported() ? Notification.permission : 'unsupported');
  const [cachedCount, setCachedCount] = useState(null);
  const [progress, setProgress] = useState(null);
  const [adhanTesting, setAdhanTesting] = useState(false);
  const abortRef = useRef(null);

  const setNotify = (patch) => updateSettings((st) => ({ ...st, notify: { ...st.notify, ...patch } }));
  const setAdhan = (patch) => updateSettings((st) => ({ ...st, adhan: { ...st.adhan, ...patch } }));

  const refreshCached = async () => {
    const set = await cachedAudioSet();
    setCachedCount(ALL_AUDIO.filter((p) => set.has(new URL(audioUrl(p), window.location.href).pathname)).length);
  };

  useEffect(() => {
    refreshCached();
    // تحميل كل الخطوط عشان المعاينة
    Object.keys(FONTS).forEach(ensureFont);
    return () => abortRef.current && abortRef.current.abort();
  }, []);

  const enableNotifications = async (on) => {
    if (!on) {
      setNotify({ enabled: false });
      return;
    }
    const p = await requestNotifications();
    setPermission(p);
    setNotify({ enabled: p === 'granted' });
    if (p === 'granted') {
      showNotification(t('تم تفعيل التذكيرات', 'Reminders enabled'), t('هنفكّرك بالأذكار ومواعيد الصلاة', "We'll remind you of adhkar and prayer times"));
    }
  };

  const downloadAll = async () => {
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setProgress({ done: 0, total: ALL_AUDIO.length, failed: 0 });
    try {
      const failed = await cacheAudio(ALL_AUDIO, (done, total) => setProgress({ done, total, failed: 0 }), ctrl.signal);
      setProgress((p) => ({ ...p, finished: true, failed }));
    } catch (e) {
      setProgress({ error: true });
    }
    abortRef.current = null;
    refreshCached();
  };

  const testAdhan = async (prayer = 'Dhuhr') => {
    if (adhanTesting) {
      stopAdhan();
      setAdhanTesting(false);
      if (adhanTesting === prayer) return;
    }
    setAdhanTesting(prayer);
    await playAdhan(s.adhan.volume, { voice: s.adhan.voice, prayer, fajrVoice: s.adhan.fajrVoice, onEnd: () => setAdhanTesting(false) });
  };

  // حفظ ملف الأذان المختار للاستخدام من غير إنترنت
  useEffect(() => {
    if (s.adhan.enabled) cacheAdhan(s.adhan.voice, s.adhan.fajrVoice);
  }, [s.adhan.enabled, s.adhan.voice, s.adhan.fajrVoice]);

  useEffect(() => () => stopAdhan(), []);

  return (
    <>
      <PageHeader
        crumbs={[{ to: '/', label: t('الرئيسية', 'Home') }, { label: t('الإعدادات', 'Settings') }]}
        title={t('الإعدادات', 'Settings')}
        subtitle={t('كل الإعدادات محفوظة على جهازك فقط.', 'All settings are saved on your device only.')}
      />

      <div className="container settings-page">
        {/* التطبيق */}
        <Section icon={faMobileScreenButton} title={t('التطبيق', 'App')}>
          {installed ? (
            <p className="ok-line">
              <FontAwesomeIcon icon={faCheck} /> {t('الموقع مثبّت كتطبيق على هذا الجهاز.', 'Installed as an app on this device.')}
            </p>
          ) : canInstall ? (
            <>
              <p>{t('ثبّت الموقع كتطبيق على جهازك، ويفتح من غير إنترنت.', 'Install the site as an app — it works offline too.')}</p>
              <button className="btn btn-gold" onClick={install}>
                <FontAwesomeIcon icon={faMobileScreenButton} />
                {t('ثبّت التطبيق', 'Install app')}
              </button>
            </>
          ) : isIOS() ? (
            <p>
              {t(
                'على الآيفون: افتح الموقع من Safari، ثم اضغط زر المشاركة واختر «إضافة إلى الشاشة الرئيسية».',
                'On iPhone: open the site in Safari, tap Share, then “Add to Home Screen”.'
              )}
            </p>
          ) : (
            <p>
              {t(
                'من قائمة المتصفح اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية». (الزر يظهر هنا لما المتصفح يسمح بالتثبيت)',
                'Use your browser menu: “Install app” or “Add to Home screen”. (A button appears here when your browser allows it.)'
              )}
            </p>
          )}
        </Section>

        {/* القراءة */}
        <Section icon={faBookOpenReader} title={t('القراءة والمظهر', 'Reading & appearance')}>
          <div className="field">
            <span className="field-label">{t('المظهر', 'Theme')}</span>
            <div className="seg">
              {[
                ['light', t('فاتح', 'Light')],
                ['dark', t('داكن', 'Dark')],
                ['dim', t('قراءة ليلية دافئة', 'Warm night reading')],
              ].map(([k, label]) => (
                <button key={k} className={s.theme === k ? 'is-active' : ''} onClick={() => updateSettings({ theme: k })} aria-pressed={s.theme === k}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <span className="field-label">{t('اللغة', 'Language')}</span>
            <div className="seg">
              <button className={s.lang === 'ar' ? 'is-active' : ''} onClick={() => updateSettings({ lang: 'ar' })} aria-pressed={s.lang === 'ar'}>
                العربية
              </button>
              <button className={s.lang === 'en' ? 'is-active' : ''} onClick={() => updateSettings({ lang: 'en' })} aria-pressed={s.lang === 'en'}>
                English
              </button>
            </div>
          </div>

          <div className="field">
            <span className="field-label">{t('خط الأذكار', 'Adhkar font')}</span>
            <div className="font-grid">
              {Object.entries(FONTS).map(([k, f]) => (
                <button
                  key={k}
                  className={`font-option ${s.font === k ? 'is-active' : ''}`}
                  onClick={() => updateSettings({ font: k })}
                  aria-pressed={s.font === k}
                >
                  <span className="font-sample" style={{ fontFamily: f.css }} dir="rtl">
                    سُبْحَانَ اللَّهِ وَبِحَمْدِهِ
                  </span>
                  <small>{f.label}</small>
                </button>
              ))}
            </div>
          </div>
        </Section>

        {/* الإشعارات */}
        <Section icon={faBell} title={t('التذكيرات', 'Reminders')}>
          {permission === 'unsupported' ? (
            <p>{t('المتصفح ده مش بيدعم الإشعارات.', 'This browser does not support notifications.')}</p>
          ) : (
            <>
              <Toggle
                checked={s.notify.enabled && permission === 'granted'}
                onChange={enableNotifications}
                label={t('تفعيل التذكيرات', 'Enable reminders')}
                hint={permission === 'denied' ? t('الإشعارات مقفولة من إعدادات المتصفح — افتحها من علامة القفل بجانب الرابط.', 'Notifications are blocked — allow them from the lock icon next to the address.') : null}
              />
              <fieldset disabled={!s.notify.enabled} className="sub-fields">
                <label className="inline-field">
                  {t('أذكار الصباح الساعة', 'Morning adhkar at')}
                  <input type="time" value={s.notify.morning} onChange={(e) => setNotify({ morning: e.target.value })} />
                </label>
                <label className="inline-field">
                  {t('أذكار المساء الساعة', 'Evening adhkar at')}
                  <input type="time" value={s.notify.evening} onChange={(e) => setNotify({ evening: e.target.value })} />
                </label>
                <label className="inline-field">
                  {t('تنبيه قبل الصلاة', 'Alert before prayer')}
                  <select value={s.notify.beforePrayer} onChange={(e) => setNotify({ beforePrayer: Number(e.target.value) })}>
                    <option value={0}>{t('متوقف', 'Off')}</option>
                    {[5, 10, 15, 20, 30].map((m) => (
                      <option key={m} value={m}>
                        {t(`${m} دقائق`, `${m} minutes`)}
                      </option>
                    ))}
                  </select>
                </label>
                <Toggle checked={s.notify.atPrayer} onChange={(v) => setNotify({ atPrayer: v })} label={t('إشعار عند دخول وقت الصلاة', 'Notify at prayer time')} />
                <Toggle checked={s.notify.friday} onChange={(v) => setNotify({ friday: v })} label={t('تذكير الجمعة بسورة الكهف', "Friday reminder for Surat Al-Kahf")} />
                <button className="btn btn-outline" onClick={() => showNotification(t('أذكار المسلم', 'Adhkar Al-Muslim'), t('هكذا سيظهر التذكير 🌙', 'This is how a reminder looks 🌙'), '/')}>
                  {t('جرّب إشعار', 'Send a test')}
                </button>
              </fieldset>
              <p className="note">
                <FontAwesomeIcon icon={faCircleInfo} />
                {t(
                  'التذكيرات بتوصل طول ما الموقع أو التطبيق مفتوح (حتى لو في الخلفية). لو الموبايل قفل التطبيق تمامًا، التذكير هيظهر أول ما تفتحه خلال 10 دقائق من موعده.',
                  'Reminders arrive while the site or app is open (even in the background). If the app is fully closed, a reminder shows when you reopen it within 10 minutes of its time.'
                )}
              </p>
            </>
          )}
        </Section>

        {/* الأذان */}
        <Section icon={faMosque} title={t('الأذان', 'Adhan')}>
          <Toggle checked={s.adhan.enabled} onChange={(v) => setAdhan({ enabled: v })} label={t('تشغيل الأذان عند دخول وقت الصلاة', 'Play the adhan at prayer time')} />
          <fieldset className="sub-fields" disabled={!s.adhan.enabled}>
            <div className="field">
              <span className="field-label">{t('صوت المؤذن', 'Muezzin')}</span>
              <div className="voice-grid">
                {ADHAN_VOICES.map((v) => (
                  <div key={v.key} className={`voice-option ${s.adhan.voice === v.key ? 'is-active' : ''}`}>
                    <button type="button" className="voice-pick" onClick={() => setAdhan({ voice: v.key })} aria-pressed={s.adhan.voice === v.key}>
                      <FontAwesomeIcon icon={s.adhan.voice === v.key ? faCircleCheck : faMosque} />
                      {t(v.ar, v.en)}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <Toggle
              checked={s.adhan.fajrVoice}
              onChange={(v) => setAdhan({ fajrVoice: v })}
              label={t('أذان خاص لصلاة الفجر', 'Special Fajr adhan')}
              hint={t('فيه «الصلاة خير من النوم»', 'Includes “prayer is better than sleep”')}
            />

            <div className="field">
              <span className="field-label">{t('الأذان في صلوات', 'Adhan for')}</span>
              <div className="prayer-chips">
                {PRAYERS.filter((p) => !p.notPrayer).map((p) => {
                  const on = s.adhan.prayers[p.key] !== false;
                  return (
                    <button
                      type="button"
                      key={p.key}
                      className={on ? 'is-active' : ''}
                      aria-pressed={on}
                      onClick={() => setAdhan({ prayers: { ...s.adhan.prayers, [p.key]: !on } })}
                    >
                      <FontAwesomeIcon icon={on ? faCheck : faVolumeXmark} />
                      {t(p.label, p.en)}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="inline-field">
              {t('مستوى الصوت', 'Volume')}
              <input type="range" min="0.1" max="1" step="0.1" value={s.adhan.volume} onChange={(e) => setAdhan({ volume: Number(e.target.value) })} />
            </label>

            <div className="btn-row">
              <button type="button" className="btn btn-outline" onClick={() => testAdhan('Dhuhr')}>
                <FontAwesomeIcon icon={adhanTesting === 'Dhuhr' ? faStop : faPlay} />
                {adhanTesting === 'Dhuhr' ? t('إيقاف', 'Stop') : t('اسمع الأذان', 'Preview adhan')}
              </button>
              {s.adhan.fajrVoice && (
                <button type="button" className="btn btn-outline" onClick={() => testAdhan('Fajr')}>
                  <FontAwesomeIcon icon={adhanTesting === 'Fajr' ? faStop : faPlay} />
                  {adhanTesting === 'Fajr' ? t('إيقاف', 'Stop') : t('اسمع أذان الفجر', 'Preview Fajr adhan')}
                </button>
              )}
            </div>
          </fieldset>
          <p className="note">
            <FontAwesomeIcon icon={faCircleInfo} />
            {t(
              'الأذان بيشتغل طول ما الموقع أو التطبيق مفتوح، حتى لو في الخلفية. المتصفحات مش بتسمح لأي موقع يشغّل صوت وهو مقفول تمامًا، فلو قفلته هيوصلك إشعار بدل الأذان لو مفعّل الإشعارات. وأول مرة لازم تضغط في أي حتة في الصفحة عشان المتصفح يسمح بالصوت.',
              'The adhan plays while the site or app is open, even in the background. Browsers don’t let websites play sound when fully closed, so you’ll get a notification instead if enabled. Tap anywhere on the page once so the browser allows sound.'
            )}
          </p>
        </Section>

        {/* بدون إنترنت */}
        <Section icon={faCloudArrowDown} title={t('الاستخدام بدون إنترنت', 'Offline use')}>
          <p>
            {t(
              'الصفحات والأذكار بتشتغل من غير إنترنت بعد أول زيارة. الأصوات اللي سمعتها بتتحفظ تلقائيًا، وتقدر تحفظ أصوات قسم معيّن من صفحته، أو كل الأصوات من هنا.',
              'Pages and adhkar work offline after your first visit. Audio you play is saved automatically; you can also save a category’s audio from its page, or everything here.'
            )}
          </p>
          <p className="ok-line">
            {cachedCount === null ? '…' : t(`محفوظ: ${cachedCount} من ${ALL_AUDIO.length} ملف صوت`, `Saved: ${cachedCount} of ${ALL_AUDIO.length} audio files`)}
          </p>

          {progress && !progress.finished && !progress.error && (
            <div className="dl-progress">
              <div className="dl-bar" style={{ width: `${(progress.done / progress.total) * 100}%` }} />
              <span>
                {progress.done} / {progress.total}
              </span>
            </div>
          )}
          {progress && progress.finished && (
            <p className="ok-line">
              <FontAwesomeIcon icon={faCheck} />{' '}
              {progress.failed ? t(`تم — ${progress.failed} ملف لم يُحفظ، جرّب مرة أخرى.`, `Done — ${progress.failed} files failed, try again.`) : t('تم حفظ كل الأصوات.', 'All audio saved.')}
            </p>
          )}

          <div className="btn-row">
            {progress && !progress.finished && !progress.error ? (
              <button className="btn btn-outline" onClick={() => abortRef.current && abortRef.current.abort()}>
                {t('إلغاء', 'Cancel')}
              </button>
            ) : (
              <button className="btn btn-gold" onClick={downloadAll} disabled={cachedCount === ALL_AUDIO.length}>
                <FontAwesomeIcon icon={faCloudArrowDown} />
                {t(`حفظ كل الأصوات (حوالي ${AUDIO_MB} ميجا)`, `Save all audio (~${AUDIO_MB} MB)`)}
              </button>
            )}
            <button
              className="btn btn-outline"
              onClick={async () => {
                await clearAudioCache();
                setProgress(null);
                refreshCached();
              }}
              disabled={!cachedCount}
            >
              <FontAwesomeIcon icon={faTrashCan} />
              {t('مسح الأصوات المحفوظة', 'Clear saved audio')}
            </button>
          </div>
        </Section>
      </div>
    </>
  );
};

export default Settings;
