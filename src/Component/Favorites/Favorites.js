import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faStar, faBookOpen, faArrowLeft, faCopy } from '@fortawesome/free-solid-svg-icons';
import { faStar as faStarOutline } from '@fortawesome/free-regular-svg-icons';
import data from '../Adhkari/adhkar.json';
import PageHeader from '../PageHeader/PageHeader';
import { href } from '../../router';
import { useFavorites } from '../../utils/storage';
import { pathOf, cleanText, catName } from '../../utils/adhkar';
import { useT, useLang } from '../../utils/i18n';
import '../Adhkari/Adhkari.css';
import './Favorites.css';

const Favorites = () => {
  const t = useT();
  const lang = useLang();
  const en = lang === 'en';
  const { favs, toggleCat, toggleDhikr } = useFavorites();
  const [copied, setCopied] = useState(null);

  const cats = favs.cats.map((id) => data.find((c) => c.id === id)).filter(Boolean);

  const adhkar = favs.adhkar
    .map((key) => {
      const [catId, itemId] = key.split(':').map(Number);
      const cat = data.find((c) => c.id === catId);
      const item = cat && cat.array.find((i) => i.id === itemId);
      return item ? { key, cat, item, text: cleanText(item.text) } : null;
    })
    .filter(Boolean);

  const copy = async (entry) => {
    try {
      await navigator.clipboard.writeText(`${entry.text}\n\n— ${entry.cat.category}`);
      setCopied(entry.key);
      setTimeout(() => setCopied(null), 1800);
    } catch (e) {}
  };

  const empty = cats.length === 0 && adhkar.length === 0;

  return (
    <>
      <PageHeader
        crumbs={[{ to: '/', label: t('الرئيسية', 'Home') }, { label: t('المفضلة', 'Favorites') }]}
        eyebrow={t('محفوظة على جهازك', 'Saved on your device')}
        title={t('المفضلة', 'Favorites')}
        subtitle={t('الأقسام والأذكار اللي ميّزتها بالنجمة، عشان توصلها بسرعة.', 'Chapters and adhkar you starred, for quick access.')}
      />

      <section className="favorites">
        <div className="container">
          {empty && (
            <div className="empty-state">
              <FontAwesomeIcon icon={faStarOutline} className="empty-icon" />
              <h2>{t('لا توجد مفضلة بعد', 'No favorites yet')}</h2>
              <p>
                {t('افتح أي قسم واضغط على ', 'Open any chapter and tap ')}
                <FontAwesomeIcon icon={faStarOutline} />
                {t(' بجانب الذكر، أو على «أضف القسم للمفضلة» أعلى الصفحة.', ' next to a dhikr, or “Add to favorites” at the top.')}
              </p>
              <a className="btn btn-gold" href={href('/adhkar')}>
                {t('تصفّح الأذكار', 'Browse adhkar')}
                <FontAwesomeIcon icon={faArrowLeft} className="flip-ltr" />
              </a>
            </div>
          )}

          {cats.length > 0 && (
            <>
              <h2 className="fav-heading">
                {t('الأقسام المفضلة', 'Favorite chapters')} <span>{cats.length}</span>
              </h2>
              <div className="category-grid">
                {cats.map((cat) => (
                  <div key={cat.id} className="fav-cat">
                    <a className="category-card" href={href(pathOf(cat))}>
                      <span className="category-num">{cat.id}</span>
                      <span className="category-name">{catName(cat, lang)}</span>
                      <span className="category-meta">
                        <FontAwesomeIcon icon={faBookOpen} />
                        {cat.array.length} {en ? 'adhkar' : cat.array.length >= 3 && cat.array.length <= 10 ? 'أذكار' : 'ذكر'}
                      </span>
                    </a>
                    <button
                      className="unfav"
                      onClick={() => toggleCat(cat.id)}
                      aria-label={t(`إزالة ${cat.category} من المفضلة`, 'Remove from favorites')}
                      title={t('إزالة من المفضلة', 'Remove from favorites')}
                    >
                      <FontAwesomeIcon icon={faStar} />
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}

          {adhkar.length > 0 && (
            <>
              <h2 className="fav-heading">
                {t('الأذكار المفضلة', 'Favorite adhkar')} <span>{adhkar.length}</span>
              </h2>
              <div className="fav-adhkar">
                {adhkar.map((entry) => (
                  <article key={entry.key} className="fav-dhikr">
                    <p className="fav-dhikr-text ar-text">{entry.text}</p>
                    <div className="fav-dhikr-footer">
                      <a href={href(pathOf(entry.cat))} className="fav-source">
                        {catName(entry.cat, lang)}
                        <FontAwesomeIcon icon={faArrowLeft} className="flip-ltr" />
                      </a>
                      <div className="fav-actions">
                        <button onClick={() => copy(entry)} aria-label={t('نسخ', 'Copy')} title={t('نسخ', 'Copy')}>
                          <FontAwesomeIcon icon={faCopy} />
                          {copied === entry.key && <span className="copied">{t('تم النسخ', 'Copied')}</span>}
                        </button>
                        <button
                          className="is-fav"
                          onClick={() => toggleDhikr(entry.key)}
                          aria-label={t('إزالة من المفضلة', 'Remove from favorites')}
                          title={t('إزالة من المفضلة', 'Remove from favorites')}
                        >
                          <FontAwesomeIcon icon={faStar} />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
};

export default Favorites;
