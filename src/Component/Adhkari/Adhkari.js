import { useMemo, useState } from 'react';
import data from './adhkar.json';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMagnifyingGlass, faBookOpen, faXmark, faCircleCheck, faStar, faArrowLeft } from '@fortawesome/free-solid-svg-icons';
import PageHeader from '../PageHeader/PageHeader';
import { href } from '../../router';
import { useProgress, useFavorites } from '../../utils/storage';
import { normalize, isCategoryDone, pathOf, searchAll, snippet, catName } from '../../utils/adhkar';
import { useT, useLang } from '../../utils/i18n';
import './Adhkari.css';

const PAGE_SIZE = 24;
const TEXT_RESULTS = 12;

const countLabel = (n, lang) =>
  lang === 'en' ? `${n} ${n === 1 ? 'dhikr' : 'adhkar'}` : n >= 3 && n <= 10 ? `${n} أذكار` : `${n} ذكر`;

// صفحة جميع الأذكار
const AdhkarList = () => {
  const t = useT();
  const lang = useLang();
  const [search, setSearch] = useState(() => new URLSearchParams(window.location.search).get('q') || '');
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [textVisible, setTextVisible] = useState(TEXT_RESULTS);
  const [counts] = useProgress();
  const { isCatFav } = useFavorites();

  const { cats: filtered, adhkar: textHits } = useMemo(() => searchAll(data, search), [search]);
  const qLen = normalize(search).length;

  const doneToday = useMemo(() => data.filter((c) => isCategoryDone(c, counts)).length, [counts]);

  return (
    <>
      <PageHeader
        crumbs={[{ to: '/', label: t('الرئيسية', 'Home') }, { label: t('الأذكار', 'Adhkar') }]}
        eyebrow={t('أذكاري', 'My adhkar')}
        title={t('جميع الأذكار', 'All Adhkar')}
        subtitle={t(
          'ابحث باسم القسم أو بكلمة من الذكر نفسه، واختر الذكر ليفتح في صفحة خاصة به.',
          'Search by category or by any word inside a dhikr, then open it on its own page.'
        )}
      />

      <section className="adhkar">
        <div className="container">
          <div className="search">
            <FontAwesomeIcon icon={faMagnifyingGlass} className="search-icon" />
            <input
              type="search"
              placeholder={t('ابحث… مثل: النوم، السفر، حسبي الله', 'Search… e.g. sleep, travel, حسبي الله')}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setVisible(PAGE_SIZE);
                setTextVisible(TEXT_RESULTS);
              }}
              aria-label={t('بحث في الأذكار', 'Search adhkar')}
            />
            {search && (
              <button className="search-clear" onClick={() => setSearch('')} aria-label={t('مسح البحث', 'Clear search')}>
                <FontAwesomeIcon icon={faXmark} />
              </button>
            )}
          </div>
          <p className="results-count">
            {search
              ? t(`${filtered.length} قسم · ${textHits.length} ذكر يحتوي على «${search}»`, `${filtered.length} categories · ${textHits.length} adhkar containing “${search}”`)
              : t(`${filtered.length} قسم`, `${filtered.length} categories`)}
            {doneToday > 0 && <span className="done-today"> · {t(`أتممت اليوم ${doneToday}`, `${doneToday} completed today`)}</span>}
          </p>

          {filtered.length === 0 && textHits.length === 0 ? (
            <p className="empty">{t(`لا توجد نتائج لـ «${search}»`, `No results for “${search}”`)}</p>
          ) : (
            <>
              {search && filtered.length > 0 && <h2 className="results-heading">{t('الأقسام', 'Categories')}</h2>}
              <div className="category-grid">
                {filtered.slice(0, visible).map((item) => {
                  const done = isCategoryDone(item, counts);
                  return (
                    <a key={item.id} className={`category-card ${done ? 'is-done' : ''}`} href={href(pathOf(item))}>
                      <span className="category-num">{item.id}</span>
                      {isCatFav(item.id) && (
                        <FontAwesomeIcon icon={faStar} className="category-fav" aria-label={t('في المفضلة', 'In favorites')} />
                      )}
                      <span className="category-name">{catName(item, lang)}</span>
                      {lang === 'en' && <span className="category-ar ar-text">{item.category}</span>}
                      <span className="category-meta">
                        {done ? (
                          <>
                            <FontAwesomeIcon icon={faCircleCheck} className="meta-done" />
                            {t('تمّ اليوم', 'Done today')}
                          </>
                        ) : (
                          <>
                            <FontAwesomeIcon icon={faBookOpen} />
                            {countLabel(item.array.length, lang)}
                          </>
                        )}
                      </span>
                    </a>
                  );
                })}
              </div>

              {visible < filtered.length && (
                <div className="more">
                  <button className="btn btn-outline" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
                    {t(`عرض المزيد (${filtered.length - visible})`, `Show more (${filtered.length - visible})`)}
                  </button>
                </div>
              )}

              {/* نتائج من داخل نصوص الأذكار */}
              {textHits.length > 0 && (
                <>
                  <h2 className="results-heading">{t('داخل نصوص الأذكار', 'Inside the adhkar text')}</h2>
                  <div className="text-hits">
                    {textHits.slice(0, textVisible).map(({ cat, item, at, norm }) => {
                      const sn = snippet(norm, at, qLen);
                      return (
                        <a
                          key={`${cat.id}-${item.id}`}
                          className="text-hit"
                          href={`${href(pathOf(cat))}?d=${item.id}`}
                        >
                          <p className="ar-text">
                            {sn.before}
                            <mark>{sn.match}</mark>
                            {sn.after}
                          </p>
                          <span className="text-hit-source">
                            {catName(cat, lang)}
                            <FontAwesomeIcon icon={faArrowLeft} className="flip-ltr" />
                          </span>
                        </a>
                      );
                    })}
                  </div>
                  {textVisible < textHits.length && (
                    <div className="more">
                      <button className="btn btn-outline" onClick={() => setTextVisible((v) => v + TEXT_RESULTS)}>
                        {t(`نتائج أكثر (${textHits.length - textVisible})`, `More results (${textHits.length - textVisible})`)}
                      </button>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
};

export default AdhkarList;
