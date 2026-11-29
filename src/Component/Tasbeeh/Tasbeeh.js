import { useEffect, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faRotateLeft, faVolumeXmark, faMobileScreenButton } from '@fortawesome/free-solid-svg-icons';
import PageHeader from '../PageHeader/PageHeader';
import { useLocalState, addTasbeeh, loadTasbeehStats, dayKey } from '../../utils/storage';
import { useT } from '../../utils/i18n';
import './Tasbeeh.css';

const PHRASES = [
  'سُبْحَانَ اللَّهِ',
  'الْحَمْدُ لِلَّهِ',
  'اللَّهُ أَكْبَرُ',
  'لَا إِلَهَ إِلَّا اللَّهُ',
  'أَسْتَغْفِرُ اللَّهَ',
  'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
  'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
  'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ',
];

const TARGETS = [33, 100, 1000, 0]; // 0 = بلا حد

const vibrate = (pattern) => {
  try {
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch (e) {}
};

const Tasbeeh = () => {
  const t = useT();
  const [state, setState] = useLocalState('tasbeeh-state-v1', {
    phrase: 0,
    target: 33,
    count: 0,
    rounds: 0,
    vibration: true,
  });
  const [stats, setStats] = useState(loadTasbeehStats);
  const [celebrate, setCelebrate] = useState(false);
  const celebrateTimer = useRef(null);

  const { phrase, target, count, rounds, vibration } = state;
  const todayCount = stats.days[dayKey()] || 0;

  useEffect(() => () => clearTimeout(celebrateTimer.current), []);

  const tap = () => {
    const next = count + 1;
    const reached = target > 0 && next >= target;
    setState((s) => ({
      ...s,
      count: reached ? 0 : next,
      rounds: reached ? s.rounds + 1 : s.rounds,
    }));
    setStats(addTasbeeh(1));
    if (vibration) vibrate(reached ? [80, 60, 80] : 12);
    clearTimeout(celebrateTimer.current);
    if (reached) {
      setCelebrate(true);
      celebrateTimer.current = setTimeout(() => setCelebrate(false), 1200);
    } else if (celebrate) {
      setCelebrate(false);
    }
  };

  const reset = () => setState((s) => ({ ...s, count: 0, rounds: 0 }));
  const choosePhrase = (i) => setState((s) => ({ ...s, phrase: i, count: 0, rounds: 0 }));
  const chooseTarget = (t) => setState((s) => ({ ...s, target: t, count: 0, rounds: 0 }));

  // المسافة أو Enter من الكيبورد
  useEffect(() => {
    const onKey = (e) => {
      if ((e.code === 'Space' || e.key === 'Enter') && !['INPUT', 'TEXTAREA', 'BUTTON', 'A'].includes(e.target.tagName)) {
        e.preventDefault();
        tap();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const r = 130;
  const c = 2 * Math.PI * r;
  const progress = target > 0 ? count / target : (count % 100) / 100;
  const displayCount = celebrate && target > 0 ? target : count;

  return (
    <>
      <PageHeader
        crumbs={[{ to: '/', label: t('الرئيسية', 'Home') }, { label: t('المسبحة', 'Tasbeeh') }]}
        eyebrow={t('المسبحة الإلكترونية', 'Digital tasbeeh')}
        title={PHRASES[phrase]}
      />

      <section className="tasbeeh">
        <div className="container">
          <div className="phrase-chips" role="radiogroup" aria-label={t('اختر الذكر', 'Choose a dhikr')}>
            {PHRASES.map((p, i) => (
              <button
                key={p}
                role="radio"
                aria-checked={phrase === i}
                className={phrase === i ? 'is-active' : ''}
                onClick={() => choosePhrase(i)}
              >
                {p}
              </button>
            ))}
          </div>

          <div className="target-row" role="radiogroup" aria-label={t('الهدف', 'Target')}>
            <span>{t('الهدف:', 'Target:')}</span>
            {TARGETS.map((tg) => (
              <button
                key={tg}
                role="radio"
                aria-checked={target === tg}
                className={target === tg ? 'is-active' : ''}
                onClick={() => chooseTarget(tg)}
              >
                {tg === 0 ? t('بلا حد', 'No limit') : tg}
              </button>
            ))}
          </div>

          <div className="bead-wrap">
            <button
              className={`bead ${celebrate ? 'is-celebrating' : ''}`}
              onClick={tap}
              aria-label={t(`سبّح — العدد ${count}`, `Tap to count — ${count}`)}
            >
              <svg viewBox="0 0 300 300" aria-hidden="true">
                <circle className="bead-track" cx="150" cy="150" r={r} />
                <circle
                  className="bead-ring"
                  cx="150"
                  cy="150"
                  r={r}
                  strokeDasharray={c}
                  strokeDashoffset={celebrate ? 0 : c * (1 - progress)}
                />
              </svg>
              <span className="bead-inner">
                <span className="bead-count">{displayCount}</span>
                <span className="bead-target">
                  {celebrate ? t('تقبّل الله', 'May Allah accept') : target > 0 ? t(`من ${target}`, `of ${target}`) : t('اضغط للتسبيح', 'Tap to count')}
                </span>
              </span>
            </button>
            <p className="bead-hint">{t('اضغط على الدائرة، أو استخدم زر المسافة في الكيبورد', 'Tap the circle, or press the space bar')}</p>
          </div>

          <div className="tasbeeh-stats">
            <div>
              <strong>{rounds}</strong>
              <span>{t('دورات مكتملة', 'Rounds')}</span>
            </div>
            <div>
              <strong>{todayCount}</strong>
              <span>{t('تسبيحة اليوم', 'Today')}</span>
            </div>
            <div>
              <strong>{stats.total}</strong>
              <span>{t('الإجمالي', 'All time')}</span>
            </div>
          </div>

          <div className="tasbeeh-actions">
            <button className="btn btn-outline" onClick={reset}>
              <FontAwesomeIcon icon={faRotateLeft} />
              {t('تصفير العدّاد', 'Reset')}
            </button>
            <button
              className="btn btn-outline"
              onClick={() => setState((s) => ({ ...s, vibration: !s.vibration }))}
              aria-pressed={vibration}
            >
              <FontAwesomeIcon icon={vibration ? faMobileScreenButton : faVolumeXmark} />
              {vibration ? t('الاهتزاز: يعمل', 'Vibration: on') : t('الاهتزاز: متوقف', 'Vibration: off')}
            </button>
          </div>
        </div>
      </section>
    </>
  );
};

export default Tasbeeh;
