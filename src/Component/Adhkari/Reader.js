import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import data from './adhkar.json';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faVolumeHigh,
  faPause,
  faPlay,
  faStop,
  faArrowRight,
  faArrowLeft,
  faRotateLeft,
  faCheck,
  faCopy,
  faShareNodes,
  faSun,
  faMoon,
  faMinus,
  faPlus,
  faListUl,
  faStar,
  faFire,
  faImage,
  faCloudArrowDown,
} from '@fortawesome/free-solid-svg-icons';
import { faStar as faStarOutline } from '@fortawesome/free-regular-svg-icons';
import PageHeader from '../PageHeader/PageHeader';
import { href, navigate, setPageMeta } from '../../router';
import {
  useLocalState,
  useProgress,
  useFavorites,
  dhikrFavKey,
  recordCompletion,
  currentStreak,
} from '../../utils/storage';
import {
  hasModes,
  defaultMode,
  itemsFor,
  progressKey,
  remainingOf,
  modeLabel,
  modeLabelEn,
  resolveSlug,
  pathOf,
  catName,
} from '../../utils/adhkar';
import { useT, useLang } from '../../utils/i18n';
import { shareDhikrImage } from '../../utils/shareImage';
import { cacheAudio, cachedAudioSet, audioUrl } from '../Settings/pwa';
import whatsIcon from '../img/whats-app.png';
import './Adhkari.css';
import './Reader.css';

const FONT_MIN = 0.8;
const FONT_MAX = 1.6;
const FONT_STEP = 0.1;

// العدّاد الدائري
export const Counter = ({ remaining, total, onClick, t }) => {
  const r = 26;
  const c = 2 * Math.PI * r;
  const progress = total ? (total - remaining) / total : 1;
  const done = remaining === 0;
  return (
    <button
      className={`counter ${done ? 'is-done' : ''}`}
      onClick={onClick}
      aria-label={done ? t('تم', 'Done') : t(`المتبقي ${remaining}`, `${remaining} remaining`)}
      disabled={done}
    >
      <svg viewBox="0 0 60 60" aria-hidden="true">
        <circle className="ring-bg" cx="30" cy="30" r={r} />
        <circle className="ring" cx="30" cy="30" r={r} strokeDasharray={c} strokeDashoffset={c * (1 - progress)} />
      </svg>
      <span className="counter-value">{done ? <FontAwesomeIcon icon={faCheck} /> : remaining}</span>
    </button>
  );
};

// نسخ نص (مع بديل للمتصفحات القديمة)
export const copyText = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  }
};

const Reader = ({ slug }) => {
  const t = useT();
  const lang = useLang();
  const en = lang === 'en';
  const resolved = useMemo(() => resolveSlug(data, slug), [slug]);
  const cat = resolved.cat;
  const index = cat ? data.indexOf(cat) : -1;
  const prev = index > 0 ? data[index - 1] : null;
  const next = index >= 0 && index < data.length - 1 ? data[index + 1] : null;

  const [counts, setCounts] = useProgress();
  const [fontScale, setFontScale] = useLocalState('dhikr-font-scale', 1);
  const [mode, setMode] = useState(() => (hasModes(cat) ? resolved.mode || defaultMode() : 'all'));
  const { isCatFav, isDhikrFav, toggleCat, toggleDhikr } = useFavorites();
  const [streak, setStreak] = useState(0);
  const [playingId, setPlayingId] = useState(null);
  const [autoplay, setAutoplay] = useState(false);
  const [toast, setToast] = useState('');
  const [offline, setOffline] = useState(null); // { saved, total, busy }
  const [targetId] = useState(() => Number(new URLSearchParams(window.location.search).get('d')) || null);
  const audioRef = useRef(null);
  const toastTimer = useRef(null);

  // لو الرابط اتغيّر (مثلاً زرار الرجوع) من /adhkar/morning لـ /adhkar/evening
  useEffect(() => {
    if (resolved.mode) setMode(resolved.mode);
  }, [resolved.mode]);

  const items = useMemo(() => (cat ? itemsFor(cat, mode) : []), [cat, mode]);
  const titleOf = useCallback(
    (m) => (hasModes(cat) ? (en ? `${modeLabelEn[m]} Adhkar` : `أذكار ${modeLabel[m]}`) : catName(cat, lang)),
    [cat, en, lang]
  );

  // عنوان الصفحة + الرابط المقروء (لو الرابط قديم برقم القسم أو اتغيّر الوضع)
  useEffect(() => {
    if (!cat) return;
    const title = titleOf(mode);
    setPageMeta(title, `${hasModes(cat) ? `أذكار ${modeLabel[mode]}` : cat.category} مكتوبة كاملة مع الصوت والعداد — ${cat.array.length} ذكر.`);
    navigate(pathOf(cat, mode), { replace: true });
  }, [cat, mode, titleOf]);

  // لو جاي من البحث: انزل للذكر ونوّره
  useEffect(() => {
    if (!targetId) return;
    const t1 = setTimeout(() => {
      const el = document.getElementById(`dhikr-${targetId}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 350);
    return () => clearTimeout(t1);
  }, [targetId]);

  // هل أصوات القسم محفوظة للاستخدام بدون إنترنت؟
  useEffect(() => {
    if (!cat || !('caches' in window)) return;
    let alive = true;
    cachedAudioSet().then((set) => {
      if (!alive) return;
      const paths = [...new Set(cat.array.map((i) => i.audio))];
      const saved = paths.filter((p) => set.has(new URL(audioUrl(p), window.location.href).pathname)).length;
      setOffline({ saved, total: paths.length, busy: false });
    });
    return () => {
      alive = false;
    };
  }, [cat]);

  // إيقاف الصوت عند الخروج من الصفحة أو تغيير الوضع
  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current = null;
    }
    setPlayingId(null);
    setAutoplay(false);
  }, []);
  useEffect(() => stopAudio, [stopAudio]);
  useEffect(() => {
    stopAudio();
  }, [mode, stopAudio]);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  // تسجيل الإتمام في الإحصائيات
  const total = items.length;
  const doneCount = cat ? items.filter((i) => remainingOf(counts, cat.id, mode, i) === 0).length : 0;
  const allDone = total > 0 && doneCount === total;
  useEffect(() => {
    if (!cat || !allDone) return;
    const key = `${cat.id}:${mode}`;
    const history = recordCompletion(key);
    setStreak(currentStreak(history, (k) => k === key));
  }, [allDone, cat, mode]);

  if (!cat) {
    return (
      <>
        <PageHeader
          crumbs={[
            { to: '/', label: t('الرئيسية', 'Home') },
            { to: '/adhkar', label: t('الأذكار', 'Adhkar') },
          ]}
          title={t('القسم غير موجود', 'Category not found')}
        />
        <section className="adhkar">
          <div className="container" style={{ textAlign: 'center' }}>
            <a className="btn btn-gold" href={href('/adhkar')}>
              {t('العودة لجميع الأذكار', 'Back to all adhkar')}
            </a>
          </div>
        </section>
      </>
    );
  }

  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2200);
  };

  const remaining = (item) => remainingOf(counts, cat.id, mode, item);

  const decrement = (item) => {
    const k = progressKey(cat.id, mode, item.id);
    setCounts((prevCounts) => {
      const current = prevCounts[k] === undefined ? item.count : prevCounts[k];
      if (current <= 0) return prevCounts;
      return { ...prevCounts, [k]: current - 1 };
    });
    if (navigator.vibrate) navigator.vibrate(15);
  };

  const resetCategory = () => {
    setCounts((prevCounts) => {
      const nextCounts = { ...prevCounts };
      items.forEach((item) => delete nextCounts[progressKey(cat.id, mode, item.id)]);
      return nextCounts;
    });
    showToast(t('تمت إعادة العدّ', 'Counters reset'));
  };

  // ===== الصوت =====
  const playAt = (idx, continuous) => {
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
    }
    const item = items[idx];
    if (!item) {
      stopAudio();
      return;
    }
    const audio = new Audio(audioUrl(item.audio));
    audioRef.current = audio;
    setPlayingId(item.id);
    setAutoplay(continuous);

    const goNext = () => (continuous ? playAt(idx + 1, true) : stopAudio());
    audio.onended = goNext;
    audio.onerror = goNext;
    audio.play().catch(() => stopAudio());

    if (continuous) {
      const el = document.getElementById(`dhikr-${item.id}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const toggleItemAudio = (idx) => {
    if (playingId === items[idx].id) stopAudio();
    else playAt(idx, false);
  };

  const togglePlayAll = () => {
    if (autoplay) {
      stopAudio();
      return;
    }
    const firstPending = items.findIndex((i) => remaining(i) > 0);
    playAt(firstPending >= 0 ? firstPending : 0, true);
  };

  const saveOffline = async () => {
    const paths = [...new Set(cat.array.map((i) => i.audio))];
    setOffline((o) => ({ ...(o || {}), busy: true, total: paths.length }));
    try {
      const failed = await cacheAudio(paths, (done, totalFiles) => setOffline({ saved: done, total: totalFiles, busy: true }));
      setOffline({ saved: paths.length - failed, total: paths.length, busy: false });
      showToast(failed ? t('بعض الأصوات لم تُحفظ — حاول مرة أخرى', 'Some files failed — try again') : t('أصوات القسم محفوظة للاستخدام بدون إنترنت', 'Audio saved for offline use'));
    } catch (e) {
      setOffline((o) => ({ ...o, busy: false }));
      showToast(t('المتصفح لا يدعم الحفظ', 'Your browser does not support this'));
    }
  };

  // ===== المشاركة =====
  const catTitle = titleOf(mode);
  const shareTextOf = (item) =>
    `${item.display}${item.eveningNote ? `\n\nفي المساء: ${item.eveningNote}` : ''}\n\n— ${cat.category}\n${window.location.origin}${href(pathOf(cat, mode))}`;

  const handleCopy = async (item) => {
    const ok = await copyText(shareTextOf(item));
    showToast(ok ? t('تم نسخ الذكر', 'Copied') : t('تعذّر النسخ', 'Copy failed'));
  };

  const handleShare = async (item) => {
    const text = shareTextOf(item);
    if (navigator.share) {
      try {
        await navigator.share({ title: cat.category, text });
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  };

  const handleImage = async (item) => {
    showToast(t('جارٍ تجهيز الصورة…', 'Preparing image…'));
    const res = await shareDhikrImage({
      text: item.display,
      title: hasModes(cat) ? `أذكار ${modeLabel[mode]}` : cat.category,
      footer: `أذكار المسلم · ${window.location.host}`,
      filename: `dhikr-${cat.id}-${item.id}.png`,
    });
    if (res === 'downloaded') showToast(t('تم تنزيل الصورة', 'Image downloaded'));
    else if (res === 'shared') showToast(t('تمت المشاركة', 'Shared'));
    else setToast('');
  };

  // ===== حجم الخط =====
  const changeFont = (delta) =>
    setFontScale((s) => Math.min(FONT_MAX, Math.max(FONT_MIN, Math.round((s + delta) * 10) / 10)));

  const catFav = isCatFav(cat.id);
  const countWord = en ? (total === 1 ? 'dhikr' : 'adhkar') : total >= 3 && total <= 10 ? 'أذكار' : 'ذكر';
  const offlineDone = offline && offline.total > 0 && offline.saved === offline.total && !offline.busy;

  return (
    <>
      <PageHeader
        crumbs={[
          { to: '/', label: t('الرئيسية', 'Home') },
          { to: '/adhkar', label: t('الأذكار', 'Adhkar') },
          { label: catName(cat, lang) },
        ]}
        eyebrow={t(`قسم رقم ${cat.id}`, `Chapter ${cat.id}`)}
        title={catName(cat, lang)}
        subtitle={
          en ? (
            <>
              <bdi lang="ar">{cat.category}</bdi> · <bdi>{total}</bdi> {countWord}
            </>
          ) : (
            `${total} ${countWord} في هذا القسم`
          )
        }
      >
        <button
          className={`fav-toggle ${catFav ? 'is-fav' : ''}`}
          onClick={() => {
            toggleCat(cat.id);
            showToast(catFav ? t('تمت الإزالة من المفضلة', 'Removed from favorites') : t('تمت الإضافة للمفضلة', 'Added to favorites'));
          }}
          aria-pressed={catFav}
        >
          <FontAwesomeIcon icon={catFav ? faStar : faStarOutline} />
          {catFav ? t('في المفضلة', 'In favorites') : t('أضف القسم للمفضلة', 'Add to favorites')}
        </button>
        {hasModes(cat) && (
          <div className="mode-switch" role="tablist" aria-label={t('اختر الوقت', 'Choose time')}>
            {['morning', 'evening'].map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={mode === m}
                className={mode === m ? 'is-active' : ''}
                onClick={() => setMode(m)}
              >
                <FontAwesomeIcon icon={m === 'morning' ? faSun : faMoon} />
                {en ? `${modeLabelEn[m]} Adhkar` : `أذكار ${modeLabel[m]}`}
              </button>
            ))}
          </div>
        )}
      </PageHeader>

      <section className="adhkar reader">
        <div className="container">
          {/* شريط الأدوات */}
          <div className="reader-toolbar">
            <a className="btn btn-outline" href={href('/adhkar')}>
              <FontAwesomeIcon icon={faListUl} />
              {t('كل الأذكار', 'All adhkar')}
            </a>

            <div className="toolbar-group">
              <div className="font-control" aria-label={t('حجم الخط', 'Font size')}>
                <button onClick={() => changeFont(-FONT_STEP)} disabled={fontScale <= FONT_MIN} aria-label={t('تصغير الخط', 'Smaller text')}>
                  <FontAwesomeIcon icon={faMinus} />
                </button>
                <span>
                  <span className="font-a">{t('أ', 'A')}</span> <bdi>{Math.round(fontScale * 100)}%</bdi>
                </span>
                <button onClick={() => changeFont(FONT_STEP)} disabled={fontScale >= FONT_MAX} aria-label={t('تكبير الخط', 'Larger text')}>
                  <FontAwesomeIcon icon={faPlus} />
                </button>
              </div>

              <button className={`btn ${autoplay ? 'btn-gold' : 'btn-outline'}`} onClick={togglePlayAll}>
                <FontAwesomeIcon icon={autoplay ? faStop : faPlay} />
                {autoplay ? t('إيقاف', 'Stop') : t('استمع للكل', 'Play all')}
              </button>

              <button className="btn btn-outline" onClick={resetCategory} title={t('إعادة العدّ', 'Reset counters')}>
                <FontAwesomeIcon icon={faRotateLeft} />
                {t('إعادة', 'Reset')}
              </button>

              {offline && (
                <button
                  className={`btn btn-outline offline-btn ${offlineDone ? 'is-done' : ''}`}
                  onClick={saveOffline}
                  disabled={offline.busy || offlineDone}
                  title={t('حفظ أصوات هذا القسم للاستخدام بدون إنترنت', 'Save this category’s audio for offline use')}
                >
                  <FontAwesomeIcon icon={offlineDone ? faCheck : faCloudArrowDown} />
                  {offline.busy
                    ? `${offline.saved}/${offline.total}`
                    : offlineDone
                    ? t('محفوظ أوفلاين', 'Saved offline')
                    : t('حفظ الأصوات', 'Save audio')}
                </button>
              )}
            </div>
          </div>

          <div className="progress" aria-label={t(`تم ${doneCount} من ${total}`, `${doneCount} of ${total} done`)}>
            <div className="progress-bar" style={{ width: `${total ? (doneCount / total) * 100 : 0}%` }} />
            <span className="progress-label">
              <span>
                <bdi>{doneCount}</bdi> {t('من', 'of')} <bdi>{total}</bdi>
                {hasModes(cat) && <> · {en ? modeLabelEn[mode] : modeLabel[mode]}</>}
              </span>
            </span>
          </div>

          <div className="dhikr-list" style={{ '--dhikr-scale': fontScale }}>
            {items.map((item, idx) => {
              const rem = remaining(item);
              const done = rem === 0;
              const isPlaying = playingId === item.id;
              const favKey = dhikrFavKey(cat.id, item.id);
              const fav = isDhikrFav(favKey);
              return (
                <article
                  key={item.id}
                  id={`dhikr-${item.id}`}
                  className={`dhikr-card ${done ? 'is-done' : ''} ${isPlaying ? 'is-playing' : ''} ${
                    targetId === item.id ? 'is-target' : ''
                  }`}
                  style={{ animationDelay: `${Math.min(idx, 8) * 0.05}s` }}
                >
                  <span className="dhikr-index">{idx + 1}</span>

                  <div className="dhikr-tools">
                    <button
                      className={fav ? 'is-fav' : ''}
                      onClick={() => {
                        toggleDhikr(favKey);
                        showToast(fav ? t('تمت الإزالة من المفضلة', 'Removed from favorites') : t('تمت الإضافة للمفضلة', 'Added to favorites'));
                      }}
                      aria-label={fav ? t('إزالة من المفضلة', 'Remove from favorites') : t('إضافة للمفضلة', 'Add to favorites')}
                      aria-pressed={fav}
                      title={t('المفضلة', 'Favorite')}
                    >
                      <FontAwesomeIcon icon={fav ? faStar : faStarOutline} />
                    </button>
                    <button onClick={() => handleCopy(item)} aria-label={t('نسخ الذكر', 'Copy')} title={t('نسخ', 'Copy')}>
                      <FontAwesomeIcon icon={faCopy} />
                    </button>
                    <button onClick={() => handleImage(item)} aria-label={t('مشاركة كصورة', 'Share as image')} title={t('مشاركة كصورة', 'Share as image')}>
                      <FontAwesomeIcon icon={faImage} />
                    </button>
                    <button onClick={() => handleShare(item)} aria-label={t('مشاركة الذكر', 'Share')} title={t('مشاركة', 'Share')}>
                      {navigator.share ? <FontAwesomeIcon icon={faShareNodes} /> : <img src={whatsIcon} alt="" />}
                    </button>
                  </div>

                  <p className="dhikr-text" dir="rtl" lang="ar" onClick={() => !done && decrement(item)}>
                    {item.display}
                  </p>

                  {item.eveningNote && (
                    <p className="evening-note" dir="rtl" lang="ar">
                      <FontAwesomeIcon icon={faMoon} />
                      <span>
                        <strong>في المساء تقول: </strong>
                        {item.eveningNote}
                      </span>
                    </p>
                  )}

                  <div className="dhikr-footer">
                    <button
                      className={`audio-btn ${isPlaying ? 'is-playing' : ''}`}
                      onClick={() => toggleItemAudio(idx)}
                      aria-label={isPlaying ? t('إيقاف الصوت', 'Stop audio') : t('تشغيل الصوت', 'Play audio')}
                    >
                      <FontAwesomeIcon icon={isPlaying ? faPause : faVolumeHigh} />
                      <span>{isPlaying ? t('إيقاف', 'Stop') : t('استماع', 'Listen')}</span>
                    </button>
                    <span className="repeat-hint">
                      {item.count > 1 ? t(`التكرار: ${item.count} مرات`, `Repeat ${item.count} times`) : t('مرة واحدة', 'Once')}
                    </span>
                    <Counter remaining={rem} total={item.count} onClick={() => decrement(item)} t={t} />
                  </div>
                </article>
              );
            })}
          </div>

          {allDone && (
            <div className="complete reveal">
              <p className="complete-title">تقبّل الله منك</p>
              <p>
                {en
                  ? `You completed ${catTitle}. May Allah accept it from you.`
                  : `أتممت ${hasModes(cat) ? `أذكار ${modeLabel[mode]}` : cat.category}، جعلها الله في ميزان حسناتك.`}
              </p>
              {streak > 1 && (
                <p className="streak-msg">
                  <FontAwesomeIcon icon={faFire} />{' '}
                  {en ? (
                    <>
                      <bdi>{streak}</bdi> days in a row — keep going!
                    </>
                  ) : (
                    <>
                      أتممتها <bdi>{streak}</bdi> أيام متتالية — استمر!
                    </>
                  )}
                </p>
              )}
              {next && (
                <a className="btn btn-gold" href={href(pathOf(next))}>
                  {t('القسم التالي', 'Next chapter')}
                  <FontAwesomeIcon icon={faArrowLeft} className="flip-ltr" />
                </a>
              )}
            </div>
          )}

          {/* التنقل بين الأقسام */}
          <nav className="pager" aria-label={t('التنقل بين الأقسام', 'Chapter navigation')}>
            {prev ? (
              <a href={href(pathOf(prev))} className="pager-link">
                <FontAwesomeIcon icon={faArrowRight} className="flip-ltr" />
                <span>
                  <small>{t('السابق', 'Previous')}</small>
                  {catName(prev, lang)}
                </span>
              </a>
            ) : (
              <span />
            )}
            {next && (
              <a href={href(pathOf(next))} className="pager-link is-next">
                <span>
                  <small>{t('التالي', 'Next')}</small>
                  {catName(next, lang)}
                </span>
                <FontAwesomeIcon icon={faArrowLeft} className="flip-ltr" />
              </a>
            )}
          </nav>
        </div>
      </section>

      <div className={`toast ${toast ? 'is-visible' : ''}`} role="status" aria-live="polite">
        {toast}
      </div>
    </>
  );
};

export default Reader;
