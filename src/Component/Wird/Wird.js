import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faWind,
  faDove,
  faCloudRain,
  faSun,
  faHandsPraying,
  faCopy,
  faImage,
  faPlay,
  faStop,
  faRotateLeft,
  faArrowLeft,
  faCircleCheck,
  faBookOpen,
} from '@fortawesome/free-solid-svg-icons';
import data from '../Adhkari/adhkar.json';
import PageHeader from '../PageHeader/PageHeader';
import { href, navigate, setPageMeta } from '../../router';
import { useProgress, recordCompletion } from '../../utils/storage';
import { pathOf, cleanText, catName } from '../../utils/adhkar';
import { shareDhikrImage } from '../../utils/shareImage';
import { audioUrl } from '../Settings/pwa';
import { useT, useLang } from '../../utils/i18n';
import { Counter, copyText } from '../Adhkari/Reader';
import { MOODS, moodByKey } from '../../data/moods';
import '../Adhkari/Adhkari.css';
import '../Adhkari/Reader.css';
import '../Favorites/Favorites.css';
import './Wird.css';

const ICONS = { wind: faWind, dove: faDove, cloud: faCloudRain, sun: faSun, hands: faHandsPraying };

const buildItems = (mood) =>
  mood.items
    .map((m, idx) => {
      const cat = data.find((c) => c.id === m.cat);
      const item = cat && cat.array.find((i) => i.id === m.item);
      if (!item) return null;
      return {
        ...m,
        idx,
        cat,
        item,
        key: `wird:${mood.key}:${idx}`,
        text: cleanText(item.text),
        total: Math.max(1, Number(item.count) || 1),
      };
    })
    .filter(Boolean);

const Wird = ({ moodKey }) => {
  const t = useT();
  const lang = useLang();
  const en = lang === 'en';
  const mood = moodByKey(moodKey);
  const [counts, setCounts] = useProgress();
  const [toast, setToast] = useState('');
  const [playing, setPlaying] = useState(null);
  const audioRef = useRef(null);
  const toastTimer = useRef(null);

  const items = useMemo(() => (mood ? buildItems(mood) : []), [mood]);

  const remainingOf = (e) => Math.max(0, e.total - (counts[e.key] || 0));
  const doneCount = items.filter((e) => remainingOf(e) === 0).length;
  const allDone = items.length > 0 && doneCount === items.length;

  useEffect(() => {
    if (moodKey && !mood) return;
    if (mood) setPageMeta(`${en ? mood.en : mood.label} · ${t('وردك حسب حالتك', 'Wird for your mood')}`, en ? mood.tipEn : mood.tip);
  }, [mood, moodKey, en, t]);

  useEffect(() => {
    if (allDone && mood) recordCompletion(`wird:${mood.key}`);
  }, [allDone, mood]);

  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2000);
  };

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current = null;
    }
    setPlaying(null);
  }, []);

  useEffect(() => stopAudio, [stopAudio, moodKey]);

  const toggleAudio = (e) => {
    if (playing === e.key) return stopAudio();
    stopAudio();
    if (!e.item.audio) return;
    const audio = new Audio(audioUrl(e.item.audio));
    audioRef.current = audio;
    setPlaying(e.key);
    audio.onended = stopAudio;
    audio.onerror = stopAudio;
    audio.play().catch(stopAudio);
  };

  const tap = (e) => {
    if (remainingOf(e) === 0) return;
    setCounts((c) => ({ ...c, [e.key]: (c[e.key] || 0) + 1 }));
    if (navigator.vibrate) navigator.vibrate(12);
  };

  const reset = () => {
    setCounts((c) => {
      const next = { ...c };
      items.forEach((e) => delete next[e.key]);
      return next;
    });
  };

  const copy = async (e) => {
    const ok = await copyText(`${e.text}\n\n[${e.source}]`);
    showToast(ok ? t('تم النسخ', 'Copied') : t('تعذّر النسخ', 'Copy failed'));
  };

  const shareImage = async (e) => {
    showToast(t('جارٍ تجهيز الصورة…', 'Preparing image…'));
    const res = await shareDhikrImage({
      text: e.text,
      title: mood.label,
      footer: `${e.source} · أذكار المسلم`,
      filename: `wird-${mood.key}-${e.idx + 1}.png`,
    });
    if (res === 'downloaded') showToast(t('تم تنزيل الصورة', 'Image downloaded'));
    else if (res === 'shared') showToast(t('تمت المشاركة', 'Shared'));
    else setToast('');
  };

  const crumbs = [
    { to: '/', label: t('الرئيسية', 'Home') },
    mood ? { to: '/wird', label: t('وردك حسب حالتك', 'Wird for your mood') } : { label: t('وردك حسب حالتك', 'Wird for your mood') },
  ];
  if (mood) crumbs.push({ label: en ? mood.en : mood.label });

  return (
    <>
      <PageHeader
        crumbs={crumbs}
        eyebrow={t('أذكار صحيحة من حصن المسلم', 'Authentic adhkar from Hisn al-Muslim')}
        title={mood ? (en ? mood.en : mood.label) : t('وردك حسب حالتك', 'Wird for your mood')}
        subtitle={
          mood
            ? en
              ? mood.tipEn
              : mood.tip
            : t('إنت حاسس بإيه دلوقتي؟ اختار حالتك، ونقترح لك أذكارًا وأدعية صحيحة تناسبها، مع مصدر كل ذكر.', 'How do you feel right now? Pick your state and we’ll suggest authentic adhkar and duas for it, each with its source.')
        }
      />

      <section className="wird">
        <div className="container">
          <nav className={`mood-picker ${mood ? 'is-compact' : ''}`} aria-label={t('اختار حالتك', 'Pick your mood')}>
            {MOODS.map((m) => (
              <a
                key={m.key}
                href={href(`/wird/${m.key}`)}
                className={`mood-chip ${mood && mood.key === m.key ? 'is-active' : ''}`}
                aria-current={mood && mood.key === m.key ? 'page' : undefined}
              >
                <span className="mood-icon">
                  <FontAwesomeIcon icon={ICONS[m.icon]} />
                </span>
                <span className="mood-label">{en ? m.en : m.label}</span>
                {!mood && <span className="mood-count">{t(`${m.items.length} أذكار`, `${m.items.length} adhkar`)}</span>}
              </a>
            ))}
          </nav>

          {moodKey && !mood && (
            <div className="empty-state">
              <h2>{t('الحالة دي مش موجودة', 'Mood not found')}</h2>
              <button className="btn btn-gold" onClick={() => navigate('/wird')}>
                {t('اختار حالتك', 'Pick your mood')}
              </button>
            </div>
          )}

          {mood && (
            <>
              <figure className="wird-verse">
                <blockquote className="ar-text" dir="rtl">
                  ﴿{mood.verse}﴾
                </blockquote>
                <figcaption>
                  {en ? (
                    <>
                      “{mood.verseEn}” — <bdi>{mood.verseRefEn}</bdi>
                    </>
                  ) : (
                    <bdi>[{mood.verseRef}]</bdi>
                  )}
                </figcaption>
              </figure>

              <div className="wird-progress">
                <div className="wird-progress-bar" aria-hidden="true">
                  <span style={{ width: `${(doneCount / items.length) * 100}%` }} />
                </div>
                <span className="wird-progress-text">
                  <bdi>
                    {doneCount}/{items.length}
                  </bdi>{' '}
                  {t('مكتمل', 'done')}
                </span>
                {doneCount > 0 && (
                  <button className="wird-reset" onClick={reset}>
                    <FontAwesomeIcon icon={faRotateLeft} />
                    {t('إعادة', 'Reset')}
                  </button>
                )}
              </div>

              {allDone && (
                <div className="wird-done" role="status">
                  <FontAwesomeIcon icon={faCircleCheck} />
                  <div>
                    <strong>{t('تقبّل الله منك', 'May Allah accept it from you')}</strong>
                    <span>{t('خلّصت وردك. ممكن تختار حالة تانية أو ترجع له في أي وقت.', 'You completed this wird. Pick another mood or come back anytime.')}</span>
                  </div>
                </div>
              )}

              <ol className="wird-list">
                {items.map((e) => {
                  const remaining = remainingOf(e);
                  const isPlaying = playing === e.key;
                  return (
                    <li key={e.key} className={`wird-card ${remaining === 0 ? 'is-done' : ''}`}>
                      <div className="wird-card-head">
                        <span className="wird-num">{e.idx + 1}</span>
                        <span className="wird-source" title={t('المصدر', 'Source')}>
                          <FontAwesomeIcon icon={faBookOpen} />
                          <span dir="auto">{en ? e.sourceEn : e.source}</span>
                        </span>
                        {e.total > 1 && <span className="wird-times">{t(`${e.total} مرات`, `${e.total}×`)}</span>}
                      </div>

                      <p className="wird-text ar-text" dir="rtl" lang="ar" onClick={() => tap(e)}>
                        {e.text}
                      </p>

                      <div className="wird-card-foot">
                        <div className="wird-actions">
                          {e.item.audio && (
                            <button
                              className={`audio-btn ${isPlaying ? 'is-playing' : ''}`}
                              onClick={() => toggleAudio(e)}
                              aria-label={isPlaying ? t('إيقاف الصوت', 'Stop audio') : t('تشغيل الصوت', 'Play audio')}
                              title={isPlaying ? t('إيقاف الصوت', 'Stop audio') : t('تشغيل الصوت', 'Play audio')}
                            >
                              <FontAwesomeIcon icon={isPlaying ? faStop : faPlay} />
                            </button>
                          )}
                          <button onClick={() => copy(e)} aria-label={t('نسخ', 'Copy')} title={t('نسخ', 'Copy')}>
                            <FontAwesomeIcon icon={faCopy} />
                          </button>
                          <button onClick={() => shareImage(e)} aria-label={t('مشاركة كصورة', 'Share as image')} title={t('مشاركة كصورة', 'Share as image')}>
                            <FontAwesomeIcon icon={faImage} />
                          </button>
                          <a className="wird-cat-link" href={href(`${pathOf(e.cat)}?d=${e.item.id}`)}>
                            {catName(e.cat, lang)}
                            <FontAwesomeIcon icon={faArrowLeft} className="flip-ltr" />
                          </a>
                        </div>
                        <Counter remaining={remaining} total={e.total} onClick={() => tap(e)} t={t} />
                      </div>
                    </li>
                  );
                })}
              </ol>

              <p className="wird-note">
                {t(
                  'كل الأذكار هنا من «حصن المسلم» للشيخ سعيد بن وهف القحطاني، والمصادر حسب تخريجه. استبعدنا عمدًا أي ذكر في سنده خلاف. ودي اقتراحات للتذكير، والذكر والدعاء مفتوحين بأي صيغة صحيحة في أي وقت.',
                  'All adhkar here are from “Hisn al-Muslim” by Sa‘id al-Qahtani, with sources per its takhrij. Any dhikr with a disputed chain was deliberately left out. These are suggestions; dhikr and dua are open at any time.'
                )}
              </p>
            </>
          )}
        </div>
      </section>

      <div className={`toast ${toast ? 'is-visible' : ''}`} role="status" aria-live="polite">
        {toast}
      </div>
    </>
  );
};

export default Wird;
