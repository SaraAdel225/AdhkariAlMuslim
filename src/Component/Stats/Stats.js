import { useMemo } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFire, faSun, faMoon, faTrophy, faCalendarCheck, faHandsPraying, faArrowLeft } from '@fortawesome/free-solid-svg-icons';
import data from '../Adhkari/adhkar.json';
import PageHeader from '../PageHeader/PageHeader';
import { href } from '../../router';
import { loadHistory, currentStreak, bestStreak, loadTasbeehStats, dayKey, addDays } from '../../utils/storage';
import { pathOf } from '../../utils/adhkar';
import { useT, useLang } from '../../utils/i18n';
import { catName } from '../../utils/adhkar';
import './Stats.css';

const isMorning = (k) => k === '1:morning';
const isEvening = (k) => k === '1:evening';
const any = () => true;

const daysLabel = (n, en) =>
  en ? (n === 1 ? 'day' : 'days') : n === 1 ? 'يوم' : n === 2 ? 'يومان' : n >= 3 && n <= 10 ? 'أيام' : 'يومًا';

const StreakCard = ({ icon, title, current, best, accent, t, en }) => (
  <div className={`streak-card ${accent || ''}`}>
    <span className="streak-icon">
      <FontAwesomeIcon icon={icon} />
    </span>
    <span className="streak-title">{title}</span>
    <strong>
      <bdi>{current}</bdi> <small>{daysLabel(current, en)}</small>
    </strong>
    <span className="streak-best">
      <FontAwesomeIcon icon={faTrophy} /> {t('الأفضل:', 'Best:')} <bdi>{best}</bdi>
    </span>
  </div>
);

const Stats = () => {
  const t = useT();
  const lang = useLang();
  const en = lang === 'en';
  const history = useMemo(loadHistory, []);
  const tasbeeh = useMemo(loadTasbeehStats, []);

  const morning = { current: currentStreak(history, isMorning), best: bestStreak(history, isMorning) };
  const evening = { current: currentStreak(history, isEvening), best: bestStreak(history, isEvening) };
  const daily = { current: currentStreak(history, any), best: bestStreak(history, any) };

  const totalCompletions = Object.values(history).reduce((n, l) => n + l.length, 0);
  const activeDays = Object.keys(history).filter((d) => history[d].length).length;

  // آخر 14 يوم
  const lastDays = Array.from({ length: 14 }, (_, i) => {
    const d = addDays(new Date(), -13 + i);
    const k = dayKey(d);
    const list = history[k] || [];
    return {
      key: k,
      label: d.toLocaleDateString(en ? 'en-GB' : 'ar-EG-u-nu-latn', { weekday: 'short' }),
      date: d.getDate(),
      morning: list.some(isMorning),
      evening: list.some(isEvening),
      other: list.filter((x) => !x.startsWith('1:')).length,
      tasbeeh: tasbeeh.days[k] || 0,
      isToday: k === dayKey(),
    };
  });

  // أكثر الأقسام إتمامًا
  const topCats = useMemo(() => {
    const counts = {};
    Object.values(history).forEach((list) =>
      list.forEach((k) => {
        const id = Number(k.split(':')[0]);
        counts[id] = (counts[id] || 0) + 1;
      })
    );
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id, n]) => ({ cat: data.find((c) => c.id === Number(id)), n }))
      .filter((x) => x.cat);
  }, [history]);

  const empty = totalCompletions === 0 && tasbeeh.total === 0;

  return (
    <>
      <PageHeader
        crumbs={[{ to: '/', label: t('الرئيسية', 'Home') }, { label: t('إحصائياتي', 'My stats') }]}
        eyebrow={t('محفوظة على جهازك فقط', 'Saved on your device only')}
        title={t('إحصائياتي', 'My Stats')}
        subtitle={
          daily.current > 1
            ? t(
                `ما شاء الله! أنت ملتزم بالأذكار منذ ${daily.current} ${daysLabel(daily.current)} متتالية.`,
                `Masha'Allah! ${daily.current} days in a row of dhikr.`
              )
            : t('تابع التزامك اليومي بالأذكار والتسبيح.', 'Track your daily dhikr and tasbeeh.')
        }
      />

      <section className="stats-page">
        <div className="container">
          {empty && (
            <div className="stats-empty">
              <p>
                {t(
                  'لم تكمل أي قسم بعد. أتمم أذكار الصباح أو المساء أو أي قسم، وستظهر إحصائياتك هنا.',
                  'Nothing completed yet. Finish the morning or evening adhkar, or any chapter, and your stats will appear here.'
                )}
              </p>
              <a className="btn btn-gold" href={href('/adhkar/morning')}>
                {t('ابدأ بأذكار الصباح', 'Start with the morning adhkar')}
                <FontAwesomeIcon icon={faArrowLeft} className="flip-ltr" />
              </a>
            </div>
          )}

          <div className="streak-grid">
            <StreakCard icon={faSun} title={t('أذكار الصباح', 'Morning adhkar')} {...morning} t={t} en={en} />
            <StreakCard icon={faMoon} title={t('أذكار المساء', 'Evening adhkar')} {...evening} t={t} en={en} />
            <StreakCard icon={faFire} title={t('أيام الالتزام', 'Daily streak')} {...daily} accent="is-fire" t={t} en={en} />
          </div>

          <div className="numbers">
            <div>
              <FontAwesomeIcon icon={faCalendarCheck} />
              <strong>{activeDays}</strong>
              <span>{t('يوم ذكر', 'active days')}</span>
            </div>
            <div>
              <FontAwesomeIcon icon={faTrophy} />
              <strong>{totalCompletions}</strong>
              <span>{t('قسم مكتمل', 'completed')}</span>
            </div>
            <div>
              <FontAwesomeIcon icon={faHandsPraying} />
              <strong>{tasbeeh.total}</strong>
              <span>{t('تسبيحة', 'tasbeeh')}</span>
            </div>
          </div>

          <h2 className="stats-heading">{t('آخر 14 يومًا', 'Last 14 days')}</h2>
          <div className="days-strip">
            {lastDays.map((d) => {
              const level = (d.morning ? 1 : 0) + (d.evening ? 1 : 0) + (d.other > 0 || d.tasbeeh > 0 ? 1 : 0);
              return (
                <div key={d.key} className={`day level-${level} ${d.isToday ? 'is-today' : ''}`}>
                  <span className="day-name">{d.label}</span>
                  <span className="day-num">{d.date}</span>
                  <span className="day-dots">
                    <i className={d.morning ? 'on' : ''} title={t('الصباح', 'Morning')} />
                    <i className={d.evening ? 'on' : ''} title={t('المساء', 'Evening')} />
                    <i className={d.other > 0 || d.tasbeeh > 0 ? 'on' : ''} title={t('أذكار أخرى أو تسبيح', 'Other adhkar or tasbeeh')} />
                  </span>
                </div>
              );
            })}
          </div>
          <p className="legend">{t('النقاط: الصباح · المساء · أذكار أخرى أو تسبيح', 'Dots: morning · evening · other adhkar or tasbeeh')}</p>

          {topCats.length > 0 && (
            <>
              <h2 className="stats-heading">{t('أكثر ما أتممته', 'Most completed')}</h2>
              <ol className="top-cats">
                {topCats.map(({ cat, n }) => (
                  <li key={cat.id}>
                    <a href={href(pathOf(cat))}>{catName(cat, lang)}</a>
                    <span>
                      <bdi>{n}</bdi> {t('مرة', n === 1 ? 'time' : 'times')}
                    </span>
                  </li>
                ))}
              </ol>
            </>
          )}
        </div>
      </section>
    </>
  );
};

export default Stats;
