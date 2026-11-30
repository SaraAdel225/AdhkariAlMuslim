import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faHandHoldingHeart,
  faHandsPraying,
  faFeatherPointed,
  faSeedling,
  faLock,
  faLockOpen,
  faShieldHalved,
  faChevronRight,
  faChevronLeft,
  faCircleCheck,
  faDownload,
  faUpload,
  faTrashCan,
  faEye,
  faEyeSlash,
  faPenToSquare,
  faKey,
  faCalendarDay,
  faFire,
  faBookOpen,
  faStar,
} from '@fortawesome/free-solid-svg-icons';
import { faCircle } from '@fortawesome/free-regular-svg-icons';
import PageHeader from '../PageHeader/PageHeader';
import { dayKey, addDays } from '../../utils/storage';
import { hijri, hijriLabel } from '../../utils/hijri';
import { useT, useLang } from '../../utils/i18n';
import {
  FIELDS,
  cryptoSupported,
  isEncrypted,
  isUnlocked,
  loadEntries,
  unlock,
  lock,
  saveEntries,
  setPasscode,
  removePasscode,
  wipeJournal,
  exportBackup,
  importBackup,
  hasContent,
  journalStreak,
} from '../../utils/journal';
import '../Adhkari/Reader.css';
import './Journal.css';

const META = {
  gratitude: {
    icon: faHandHoldingHeart,
    ar: 'نعمة بحمد ربنا عليها',
    en: 'A blessing I thank Allah for',
    ph: 'الحمد لله على…',
    phEn: 'Alhamdulillah for…',
    verse: 'وَإِن تَعُدُّوا نِعْمَةَ اللَّهِ لَا تُحْصُوهَا',
    ref: 'إبراهيم: 34',
  },
  dua: {
    icon: faHandsPraying,
    ar: 'دعاء نفسي يتحقق',
    en: 'A dua I hope comes true',
    ph: 'يا رب…',
    phEn: 'O Allah…',
    verse: 'ادْعُونِي أَسْتَجِبْ لَكُمْ',
    ref: 'غافر: 60',
  },
  repent: {
    icon: faFeatherPointed,
    ar: 'حاجة عايز أتوب عنها',
    en: 'Something I want to repent from',
    ph: 'أستغفر الله من…',
    phEn: 'I seek Allah’s forgiveness for…',
    verse: 'إِنَّ اللَّهَ يُحِبُّ التَّوَّابِينَ',
    ref: 'البقرة: 222',
  },
  deed: {
    icon: faSeedling,
    ar: 'إنجاز إيماني عملته النهارده',
    en: 'A good deed I did today',
    ph: 'النهارده قدرت…',
    phEn: 'Today I managed to…',
    verse: 'فَمَن يَعْمَلْ مِثْقَالَ ذَرَّةٍ خَيْرًا يَرَهُ',
    ref: 'الزلزلة: 7',
  },
};

const AUTO_LOCK_MS = 3 * 60 * 1000;

const parseDay = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};

const Journal = () => {
  const t = useT();
  const lang = useLang();
  const en = lang === 'en';

  const [entries, setEntries] = useState(null); // null = مقفولة / بتتحمّل
  const [locked, setLocked] = useState(() => !isUnlocked());
  const [encrypted, setEncrypted] = useState(isEncrypted);
  const [selected, setSelected] = useState(() => dayKey());
  const [saveState, setSaveState] = useState(''); // '' | saving | saved
  const [tab, setTab] = useState('days');
  const [revealed, setRevealed] = useState({});
  const [panel, setPanel] = useState(null); // null | 'set' | 'remove'
  const [toast, setToast] = useState('');
  const saveTimer = useRef(null);
  const toastTimer = useRef(null);
  const hiddenAt = useRef(0);
  const today = dayKey();

  const showToast = useCallback((msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2400);
  }, []);

  // التحميل الأول
  useEffect(() => {
    if (locked) return;
    loadEntries()
      .then((e) => setEntries(e || {}))
      .catch(() => setLocked(true));
  }, [locked]);

  useEffect(
    () => () => {
      clearTimeout(saveTimer.current);
      clearTimeout(toastTimer.current);
    },
    []
  );

  // قفل تلقائي لو الصفحة فضلت في الخلفية شوية
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'hidden') hiddenAt.current = Date.now();
      else if (isEncrypted() && hiddenAt.current && Date.now() - hiddenAt.current > AUTO_LOCK_MS) {
        lock();
        setEntries(null);
        setLocked(true);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // حفظ تلقائي
  const persist = useCallback((next) => {
    setSaveState('saving');
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      const ok = await saveEntries(next);
      setSaveState(ok ? 'saved' : 'error');
    }, 500);
  }, []);

  const updateEntry = (field, value) => {
    setEntries((prev) => {
      const cur = prev[selected] || {};
      const entry = { ...cur, [field]: value, updatedAt: Date.now() };
      const next = { ...prev };
      if (!hasContent(entry) && !entry.answered) delete next[selected];
      else next[selected] = entry;
      persist(next);
      return next;
    });
  };

  const toggleAnswered = (key) => {
    setEntries((prev) => {
      const cur = prev[key];
      if (!cur) return prev;
      const next = { ...prev, [key]: { ...cur, answered: !cur.answered, answeredAt: !cur.answered ? Date.now() : undefined } };
      persist(next);
      if (!cur.answered) showToast(t('الحمد لله — استجاب الله دعاءك', 'Alhamdulillah — your dua was answered'));
      return next;
    });
  };

  const deleteDay = (key) => {
    if (!window.confirm(t('تمسح يوميات اليوم ده نهائيًا؟', 'Delete this day permanently?'))) return;
    setEntries((prev) => {
      const next = { ...prev };
      delete next[key];
      persist(next);
      return next;
    });
  };

  const days = useMemo(
    () =>
      entries
        ? Object.keys(entries)
            .filter((k) => hasContent(entries[k]))
            .sort((a, b) => (a < b ? 1 : -1))
        : [],
    [entries]
  );
  const duas = useMemo(() => days.filter((k) => (entries[k].dua || '').trim()), [days, entries]);
  const answeredCount = duas.filter((k) => entries[k].answered).length;
  const streak = entries ? journalStreak(entries, dayKey, addDays) : 0;

  const dateLabel = (key) => {
    const d = parseDay(key);
    const g = d.toLocaleDateString(en ? 'en-GB' : 'ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const h = hijri(d);
    return { g, h: h ? hijriLabel(h, lang) : '' };
  };

  const shiftDay = (n) => {
    const next = dayKey(addDays(parseDay(selected), n));
    if (next > today) return;
    setSelected(next);
  };

  const editDay = (key) => {
    setSelected(key);
    window.scrollTo({ top: document.getElementById('journal-editor')?.offsetTop - 90 || 0, behavior: 'smooth' });
  };

  const lockNow = () => {
    lock();
    setEntries(null);
    setLocked(true);
  };

  const onImport = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (days.length && !window.confirm(t('الاستيراد هيستبدل اليوميات الحالية بالنسخة دي. تكمل؟', 'Importing replaces your current journal. Continue?'))) return;
    const res = await importBackup(file);
    if (res !== 'ok') {
      showToast(t('الملف ده مش نسخة يوميات صحيحة', 'That file is not a valid journal backup'));
      return;
    }
    setEncrypted(isEncrypted());
    setEntries(null);
    if (isEncrypted()) setLocked(true);
    else setEntries((await loadEntries()) || {});
    showToast(t('تم استيراد النسخة', 'Backup imported'));
  };

  const wipeAll = () => {
    if (!window.confirm(t('هتتمسح كل اليوميات نهائيًا ومش هينفع ترجع. متأكد؟', 'This permanently deletes your whole journal. Are you sure?'))) return;
    wipeJournal();
    setEncrypted(false);
    setLocked(false);
    setEntries({});
    showToast(t('تم مسح اليوميات', 'Journal deleted'));
  };

  const header = (
    <PageHeader
      crumbs={[{ to: '/', label: t('الرئيسية', 'Home') }, { label: t('مساحة بينك وبين ربنا', 'Between you and Allah') }]}
      eyebrow={t('يوميات خاصة', 'Private journal')}
      title={t('مساحة بينك وبين ربنا', 'Between You and Allah')}
      subtitle={t(
        'اكتب كل يوم نعمة تحمد ربنا عليها، ودعاء نفسك يتحقق، وحاجة عايز تتوب عنها، وخير عملته. محدش هيشوفها غيرك.',
        'Each day, write a blessing you’re grateful for, a dua you hope for, something to repent from, and a good deed you did. No one sees it but you.'
      )}
    />
  );

  // ===== شاشة القفل =====
  if (locked) {
    return (
      <>
        {header}
        <section className="journal">
          <div className="container">
            <UnlockCard
              t={t}
              onUnlocked={(e) => {
                setEntries(e || {});
                setLocked(false);
              }}
              onWipe={wipeAll}
            />
          </div>
        </section>
        <Toast text={toast} />
      </>
    );
  }

  if (!entries) return header;

  const entry = entries[selected] || {};
  const sel = dateLabel(selected);

  return (
    <>
      {header}
      <section className="journal">
        <div className="container">
          {/* شريط الخصوصية */}
          <div className={`privacy-bar ${encrypted ? 'is-locked' : ''}`}>
            <FontAwesomeIcon icon={encrypted ? faLock : faShieldHalved} className="privacy-icon" />
            <div className="privacy-text">
              <strong>{encrypted ? t('مقفولة بالرقم السري ومشفّرة', 'Locked with a passcode & encrypted') : t('محفوظة على جهازك بس', 'Stored on your device only')}</strong>
              <span>
                {encrypted
                  ? t('بتتقفل لوحدها لو سبت الصفحة شوية. محدش يقدر يقرا اليوميات من غير الرقم السري.', 'Auto-locks when you step away. No one can read it without your passcode.')
                  : t('مش بتتبعت لأي سيرفر ولا بتتشارك. لو حد بيستخدم نفس الجهاز، فعّل الرقم السري.', 'Never sent to any server or shared. If others use this device, turn on a passcode.')}
              </span>
            </div>
            <div className="privacy-actions">
              {encrypted ? (
                <>
                  <button className="btn btn-gold" onClick={lockNow}>
                    <FontAwesomeIcon icon={faLock} />
                    {t('اقفل دلوقتي', 'Lock now')}
                  </button>
                  <button className="btn btn-outline" onClick={() => setPanel(panel === 'set' ? null : 'set')}>
                    <FontAwesomeIcon icon={faKey} />
                    {t('غيّر الرقم', 'Change')}
                  </button>
                  <button className="btn btn-outline" onClick={() => setPanel(panel === 'remove' ? null : 'remove')}>
                    <FontAwesomeIcon icon={faLockOpen} />
                    {t('ألغِ القفل', 'Remove')}
                  </button>
                </>
              ) : (
                cryptoSupported() && (
                  <button className="btn btn-gold" onClick={() => setPanel(panel === 'set' ? null : 'set')}>
                    <FontAwesomeIcon icon={faLock} />
                    {t('فعّل رقم سري', 'Set a passcode')}
                  </button>
                )
              )}
            </div>
          </div>

          {panel === 'set' && (
            <PasscodePanel
              t={t}
              onCancel={() => setPanel(null)}
              onSave={async (pass) => {
                const ok = await setPasscode(pass, entries);
                if (ok) {
                  setEncrypted(true);
                  setPanel(null);
                  showToast(t('تم تفعيل القفل — متنساش الرقم السري', 'Passcode set — don’t forget it'));
                }
              }}
            />
          )}
          {panel === 'remove' && (
            <div className="pass-panel">
              <p>{t('لو ألغيت القفل، اليوميات هتفضل على جهازك بس، لكن من غير تشفير.', 'Without a passcode the journal stays on your device, but unencrypted.')}</p>
              <div className="pass-actions">
                <button
                  className="btn btn-gold"
                  onClick={() => {
                    removePasscode(entries);
                    setEncrypted(false);
                    setPanel(null);
                    showToast(t('تم إلغاء القفل', 'Passcode removed'));
                  }}
                >
                  {t('ألغِ القفل', 'Remove passcode')}
                </button>
                <button className="btn btn-outline" onClick={() => setPanel(null)}>
                  {t('رجوع', 'Cancel')}
                </button>
              </div>
            </div>
          )}

          {/* أرقام بسيطة */}
          <div className="journal-stats">
            <div>
              <FontAwesomeIcon icon={faBookOpen} />
              <strong>
                <bdi>{days.length}</bdi>
              </strong>
              <span>{t('يوم كتبت فيه', 'days written')}</span>
            </div>
            <div>
              <FontAwesomeIcon icon={faFire} />
              <strong>
                <bdi>{streak}</bdi>
              </strong>
              <span>{t('أيام متتالية', 'day streak')}</span>
            </div>
            <div>
              <FontAwesomeIcon icon={faStar} />
              <strong>
                <bdi>
                  {answeredCount}/{duas.length}
                </bdi>
              </strong>
              <span>{t('دعوات استجابها الله', 'duas answered')}</span>
            </div>
          </div>

          {/* محرّر اليوم */}
          <div className="journal-editor" id="journal-editor">
            <div className="editor-head">
              <button className="day-nav" onClick={() => shiftDay(-1)} aria-label={t('اليوم اللي قبله', 'Previous day')}>
                <FontAwesomeIcon icon={faChevronRight} className="flip-ltr" />
              </button>
              <div className="editor-date">
                <strong>{selected === today ? t('النهارده', 'Today') : sel.g}</strong>
                <span>
                  {selected === today ? `${sel.g}` : ''}
                  {sel.h && <> · {sel.h}</>}
                </span>
              </div>
              <button className="day-nav" onClick={() => shiftDay(1)} disabled={selected >= today} aria-label={t('اليوم اللي بعده', 'Next day')}>
                <FontAwesomeIcon icon={faChevronLeft} className="flip-ltr" />
              </button>
            </div>
            {selected !== today && (
              <button className="back-today" onClick={() => setSelected(today)}>
                <FontAwesomeIcon icon={faCalendarDay} />
                {t('ارجع للنهارده', 'Back to today')}
              </button>
            )}

            <div className="journal-fields">
              {FIELDS.map((f) => {
                const m = META[f];
                return (
                  <label key={f} className={`journal-field field-${f}`}>
                    <span className="field-title">
                      <span className="field-icon">
                        <FontAwesomeIcon icon={m.icon} />
                      </span>
                      {en ? m.en : m.ar}
                    </span>
                    <span className="field-verse" dir="rtl" lang="ar">
                      ﴿{m.verse}﴾ <small>[{m.ref}]</small>
                    </span>
                    <textarea
                      dir="auto"
                      rows={3}
                      value={entry[f] || ''}
                      placeholder={en ? m.phEn : m.ph}
                      onChange={(e) => updateEntry(f, e.target.value)}
                      maxLength={2000}
                    />
                    {f === 'dua' && (entry.dua || '').trim() && (
                      <button type="button" className={`answered-btn ${entry.answered ? 'is-on' : ''}`} onClick={() => toggleAnswered(selected)}>
                        <FontAwesomeIcon icon={entry.answered ? faCircleCheck : faCircle} />
                        {entry.answered ? t('استجاب الله — الحمد لله', 'Answered — Alhamdulillah') : t('اتحقق؟ علّم عليه', 'Came true? Mark it')}
                      </button>
                    )}
                  </label>
                );
              })}
            </div>

            <p className={`save-state ${saveState}`} aria-live="polite">
              {saveState === 'saving' && t('بيتحفظ…', 'Saving…')}
              {saveState === 'saved' && (
                <>
                  <FontAwesomeIcon icon={faCircleCheck} /> {t('اتحفظ على جهازك', 'Saved on your device')}
                </>
              )}
              {saveState === 'error' && t('مقدرناش نحفظ — المساحة ممكن تكون مليانة', 'Couldn’t save — storage may be full')}
            </p>
          </div>

          {/* الأرشيف */}
          <div className="journal-tabs" role="tablist">
            <button role="tab" aria-selected={tab === 'days'} className={tab === 'days' ? 'is-active' : ''} onClick={() => setTab('days')}>
              {t('الأيام اللي فاتت', 'Past days')} <span>{days.length}</span>
            </button>
            <button role="tab" aria-selected={tab === 'duas'} className={tab === 'duas' ? 'is-active' : ''} onClick={() => setTab('duas')}>
              {t('دعواتي', 'My duas')} <span>{duas.length}</span>
            </button>
          </div>

          {tab === 'days' &&
            (days.length === 0 ? (
              <p className="journal-empty">{t('لسه مكتبتش حاجة. ابدأ بسطر واحد النهارده.', 'Nothing written yet. Start with one line today.')}</p>
            ) : (
              <ol className="journal-days">
                {days.map((k) => {
                  const e = entries[k];
                  const dl = dateLabel(k);
                  return (
                    <li key={k} className={`journal-day ${k === selected ? 'is-selected' : ''}`}>
                      <div className="day-head">
                        <div>
                          <strong>{k === today ? t('النهارده', 'Today') : dl.g}</strong>
                          {dl.h && <span>{dl.h}</span>}
                        </div>
                        <div className="day-actions">
                          <button onClick={() => editDay(k)} aria-label={t('تعديل', 'Edit')} title={t('تعديل', 'Edit')}>
                            <FontAwesomeIcon icon={faPenToSquare} />
                          </button>
                          <button onClick={() => deleteDay(k)} aria-label={t('مسح', 'Delete')} title={t('مسح', 'Delete')}>
                            <FontAwesomeIcon icon={faTrashCan} />
                          </button>
                        </div>
                      </div>
                      <dl>
                        {FIELDS.filter((f) => (e[f] || '').trim()).map((f) => {
                          const hidden = f === 'repent' && !revealed[k];
                          return (
                            <div key={f} className={`day-row row-${f}`}>
                              <dt>
                                <FontAwesomeIcon icon={META[f].icon} />
                                {en ? META[f].en : META[f].ar}
                                {f === 'dua' && e.answered && <em className="answered-tag">{t('استُجيب', 'Answered')}</em>}
                              </dt>
                              <dd dir="auto" className={hidden ? 'is-hidden' : ''}>
                                {hidden ? (
                                  <button className="reveal-btn" onClick={() => setRevealed((r) => ({ ...r, [k]: true }))}>
                                    <FontAwesomeIcon icon={faEye} />
                                    {t('مخفي للخصوصية — اضغط للعرض', 'Hidden for privacy — tap to show')}
                                  </button>
                                ) : (
                                  <>
                                    {e[f]}
                                    {f === 'repent' && (
                                      <button className="hide-btn" onClick={() => setRevealed((r) => ({ ...r, [k]: false }))} aria-label={t('إخفاء', 'Hide')}>
                                        <FontAwesomeIcon icon={faEyeSlash} />
                                      </button>
                                    )}
                                  </>
                                )}
                              </dd>
                            </div>
                          );
                        })}
                      </dl>
                    </li>
                  );
                })}
              </ol>
            ))}

          {tab === 'duas' &&
            (duas.length === 0 ? (
              <p className="journal-empty">{t('لسه مكتبتش أي دعاء. اكتب اللي في نفسك، وربنا قريب.', 'No duas yet. Write what’s in your heart — Allah is near.')}</p>
            ) : (
              <ul className="journal-duas">
                {duas.map((k) => (
                  <li key={k} className={entries[k].answered ? 'is-answered' : ''}>
                    <button className="dua-check" onClick={() => toggleAnswered(k)} aria-pressed={!!entries[k].answered} aria-label={t('استجاب الله', 'Answered')}>
                      <FontAwesomeIcon icon={entries[k].answered ? faCircleCheck : faCircle} />
                    </button>
                    <div>
                      <p dir="auto">{entries[k].dua}</p>
                      <span>
                        {dateLabel(k).g}
                        {entries[k].answered && entries[k].answeredAt && (
                          <>
                            {' · '}
                            {t('استُجيب في ', 'answered on ')}
                            {new Date(entries[k].answeredAt).toLocaleDateString(en ? 'en-GB' : 'ar-EG-u-nu-latn', { day: 'numeric', month: 'long' })}
                          </>
                        )}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            ))}

          {/* النسخ الاحتياطي */}
          <div className="journal-backup">
            <div>
              <strong>{t('نسخة احتياطية', 'Backup')}</strong>
              <span>
                {t(
                  'اليوميات على المتصفح ده بس. لو مسحت بيانات المتصفح أو غيرت الجهاز هتضيع، فخد نسخة واحفظها عندك.',
                  'Your journal lives only in this browser. Clearing browser data or switching devices loses it — keep a backup.'
                )}
                {encrypted && t(' النسخة هتطلع مشفّرة بنفس الرقم السري.', ' The backup stays encrypted with your passcode.')}
              </span>
            </div>
            <div className="backup-actions">
              <button className="btn btn-outline" onClick={exportBackup} disabled={!days.length}>
                <FontAwesomeIcon icon={faDownload} />
                {t('تنزيل نسخة', 'Download')}
              </button>
              <label className="btn btn-outline">
                <FontAwesomeIcon icon={faUpload} />
                {t('استيراد نسخة', 'Import')}
                <input type="file" accept="application/json,.json" onChange={onImport} hidden />
              </label>
              <button className="btn btn-outline danger" onClick={wipeAll} disabled={!days.length && !encrypted}>
                <FontAwesomeIcon icon={faTrashCan} />
                {t('امسح الكل', 'Delete all')}
              </button>
            </div>
          </div>
        </div>
      </section>
      <Toast text={toast} />
    </>
  );
};

const Toast = ({ text }) => (
  <div className={`toast ${text ? 'is-visible' : ''}`} role="status" aria-live="polite">
    {text}
  </div>
);

// ===== إدخال رقم سري جديد =====
const PasscodePanel = ({ t, onSave, onCancel }) => {
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (a.length < 4) return setErr(t('الرقم السري لازم يكون 4 أرقام أو حروف على الأقل', 'Passcode must be at least 4 characters'));
    if (a !== b) return setErr(t('الرقمين مش زي بعض', 'Passcodes don’t match'));
    setBusy(true);
    await onSave(a);
    setBusy(false);
  };
  return (
    <form className="pass-panel" onSubmit={submit}>
      <p>
        <strong>{t('مهم: ', 'Important: ')}</strong>
        {t(
          'الرقم السري مش متخزن في أي حتة، ولو نسيته مش هينفع نرجّع اليوميات. اختار حاجة تفتكرها.',
          'The passcode isn’t stored anywhere — if you forget it, the journal can’t be recovered. Pick something memorable.'
        )}
      </p>
      <div className="pass-inputs">
        <input type="password" autoComplete="new-password" placeholder={t('الرقم السري', 'Passcode')} value={a} onChange={(e) => setA(e.target.value)} />
        <input type="password" autoComplete="new-password" placeholder={t('اكتبه تاني', 'Repeat it')} value={b} onChange={(e) => setB(e.target.value)} />
      </div>
      {err && <p className="pass-error">{err}</p>}
      <div className="pass-actions">
        <button className="btn btn-gold" type="submit" disabled={busy}>
          <FontAwesomeIcon icon={faLock} />
          {busy ? t('بيتشفّر…', 'Encrypting…') : t('احفظ وقفّل', 'Save & lock')}
        </button>
        <button className="btn btn-outline" type="button" onClick={onCancel}>
          {t('رجوع', 'Cancel')}
        </button>
      </div>
    </form>
  );
};

// ===== شاشة فتح القفل =====
const UnlockCard = ({ t, onUnlocked, onWipe }) => {
  const [pass, setPass] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);
  useEffect(() => inputRef.current && inputRef.current.focus(), []);
  const submit = async (e) => {
    e.preventDefault();
    if (!pass) return;
    setBusy(true);
    setErr('');
    try {
      const entries = await unlock(pass);
      onUnlocked(entries);
    } catch (e2) {
      setErr(t('الرقم السري غلط', 'Wrong passcode'));
      setPass('');
    }
    setBusy(false);
  };
  return (
    <form className="unlock-card" onSubmit={submit}>
      <span className="unlock-icon">
        <FontAwesomeIcon icon={faLock} />
      </span>
      <h2>{t('اليوميات مقفولة', 'Your journal is locked')}</h2>
      <p>{t('اكتب الرقم السري عشان تفتحها.', 'Enter your passcode to open it.')}</p>
      <input ref={inputRef} type="password" autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder={t('الرقم السري', 'Passcode')} />
      {err && <p className="pass-error">{err}</p>}
      <button className="btn btn-gold" type="submit" disabled={busy || !pass}>
        <FontAwesomeIcon icon={faLockOpen} />
        {busy ? t('بيفتح…', 'Unlocking…') : t('افتح', 'Unlock')}
      </button>
      <button type="button" className="forgot" onClick={onWipe}>
        {t('نسيت الرقم السري؟ امسح اليوميات وابدأ من جديد', 'Forgot it? Delete the journal and start over')}
      </button>
    </form>
  );
};

export default Journal;
