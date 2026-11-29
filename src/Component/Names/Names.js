import { useMemo, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMagnifyingGlass, faXmark, faCircleInfo, faShuffle } from '@fortawesome/free-solid-svg-icons';
import PageHeader from '../PageHeader/PageHeader';
import NAMES from '../../data/names';
import { normalize } from '../../utils/adhkar';
import { useT, useLang } from '../../utils/i18n';
import './Names.css';

const Names = () => {
  const t = useT();
  const lang = useLang();
  const en = lang === 'en';
  const [q, setQ] = useState('');
  const [active, setActive] = useState(null);

  const list = useMemo(() => {
    const n = normalize(q);
    const qe = q.trim().toLowerCase();
    return NAMES.map((x, i) => ({ i, ar: x[0], meaning: x[1], tr: x[2], en: x[3] })).filter(
      (x) => !q || normalize(x.ar).includes(n) || normalize(x.meaning).includes(n) || x.tr.toLowerCase().includes(qe) || x.en.toLowerCase().includes(qe)
    );
  }, [q]);

  const random = () => {
    const i = Math.floor(Math.random() * NAMES.length);
    setQ('');
    setActive(i);
    setTimeout(() => {
      const el = document.getElementById(`name-${i}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 50);
  };

  return (
    <>
      <PageHeader
        crumbs={[{ to: '/', label: t('الرئيسية', 'Home') }, { label: t('أسماء الله الحسنى', '99 Names') }]}
        eyebrow="﴿ وَلِلَّهِ الْأَسْمَاءُ الْحُسْنَىٰ فَادْعُوهُ بِهَا ﴾"
        title={t('أسماء الله الحسنى', 'The Beautiful Names of Allah')}
        subtitle={t('«إنَّ لِلَّهِ تِسْعَةً وَتِسْعِينَ اسْمًا، مَن أحْصاها دَخَلَ الجَنَّةَ» — متفق عليه', '“Allah has ninety-nine names; whoever memorizes them will enter Paradise.” — Bukhari & Muslim')}
      />

      <section className="names-page">
        <div className="container">
          <div className="names-tools">
            <div className="search">
              <FontAwesomeIcon icon={faMagnifyingGlass} className="search-icon" />
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t('ابحث باسم أو معنى…', 'Search a name or meaning…')}
                aria-label={t('بحث في الأسماء', 'Search names')}
              />
              {q && (
                <button className="search-clear" onClick={() => setQ('')} aria-label={t('مسح', 'Clear')}>
                  <FontAwesomeIcon icon={faXmark} />
                </button>
              )}
            </div>
            <button className="btn btn-outline" onClick={random}>
              <FontAwesomeIcon icon={faShuffle} />
              {t('اسم عشوائي', 'Random name')}
            </button>
          </div>

          <div className="names-grid">
            {list.map((x) => (
              <button
                key={x.i}
                id={`name-${x.i}`}
                className={`name-card ${active === x.i ? 'is-active' : ''}`}
                onClick={() => setActive(active === x.i ? null : x.i)}
                aria-expanded={active === x.i}
              >
                <span className="name-num">{x.i + 1}</span>
                <span className="name-ar" lang="ar" dir="rtl">
                  {x.ar}
                </span>
                <span className="name-tr">{x.tr}</span>
                <span className="name-meaning" lang={en ? 'en' : 'ar'}>
                  {en ? x.en : x.meaning}
                </span>
              </button>
            ))}
          </div>

          {list.length === 0 && <p className="empty">{t('لا توجد نتائج', 'No results')}</p>}

          <p className="names-note">
            <FontAwesomeIcon icon={faCircleInfo} />
            {t(
              'هذه القائمة هي المشهورة في رواية الترمذي، وقد اختلف العلماء في تعيين الأسماء التسعة والتسعين. المعاني مختصرة للتقريب.',
              'This is the well-known list narrated by at-Tirmidhi; scholars differ on the exact 99. Meanings are brief approximations.'
            )}
          </p>
        </div>
      </section>
    </>
  );
};

export default Names;
