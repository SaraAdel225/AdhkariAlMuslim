import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faSun,
  faMoon,
  faCloudSun,
  faPersonPraying,
  faHeart,
  faHandsPraying,
  faArrowLeft,
} from '@fortawesome/free-solid-svg-icons';
import { href } from '../../router';
import { useT } from '../../utils/i18n';
import './Home.css';

const quickLinks = [
  { to: '/adhkar/morning', label: 'أذكار الصباح', en: 'Morning', icon: faSun },
  { to: '/adhkar/evening', label: 'أذكار المساء', en: 'Evening', icon: faMoon },
  { to: '/adhkar/sleep', label: 'أذكار النوم', en: 'Sleep', icon: faCloudSun },
  { to: '/adhkar/after-prayer', label: 'بعد الصلاة', en: 'After prayer', icon: faPersonPraying },
  { to: '/adhkar/anxiety-grief', label: 'الهم والحزن', en: 'Anxiety & grief', icon: faHeart },
  { to: '/tasbeeh', label: 'المسبحة', en: 'Tasbeeh', icon: faHandsPraying },
];

const Home = () => {
  const t = useT();
  return (
    <section className="hero" id="home">
      <div className="hero-pattern" aria-hidden="true" />
      <div className="container hero-grid">
        <div className="hero-content reveal">
          <span className="hero-badge">﴿ أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ ﴾</span>
          <h1>
            {t('أذكار', 'Adhkar')} <span>{t('المسلم', 'Al‑Muslim')}</span>
          </h1>
          <p>
            {t(
              'مجموعة شاملة من الأذكار والأدعية التي ترافقك في يومك كله، من الصباح حتى المساء، ومن الصلاة والوضوء إلى الطعام والسفر — مع الصوت وعدّاد لكل ذكر.',
              'A complete collection of daily adhkar and duas — morning and evening, prayer and wudu, food and travel — with audio and a counter for every dhikr.'
            )}
          </p>
          <div className="hero-cta">
            <a href={href('/adhkar')} className="btn btn-gold">
              {t('ابدأ الأذكار', 'Start reading')}
              <FontAwesomeIcon icon={faArrowLeft} className="flip-ltr" />
            </a>
            <a href={href('/about')} className="btn btn-ghost">
              {t('تعرّف على الموقع', 'About the site')}
            </a>
          </div>
        </div>

        <div className="hero-art reveal" aria-hidden="true">
          <div className="arch">
            <div className="arch-inner">
              <svg className="star" viewBox="0 0 100 100">
                <path d="M50 4l11.8 28.2L90 44l-28.2 11.8L50 84 38.2 55.8 10 44l28.2-11.8z" />
                <rect x="27" y="21" width="46" height="46" transform="rotate(45 50 44)" />
              </svg>
              <p className="arch-text">سُبْحَانَ اللَّهِ وَبِحَمْدِهِ</p>
              <p className="arch-sub">سُبْحَانَ اللَّهِ الْعَظِيمِ</p>
            </div>
          </div>
          <span className="lantern lantern-1" />
          <span className="lantern lantern-2" />
        </div>
      </div>

      <div className="container">
        <div className="quick-links reveal">
          {quickLinks.map((q) => (
            <a key={q.to} className="quick-card" href={href(q.to)}>
              <span className="quick-icon">
                <FontAwesomeIcon icon={q.icon} />
              </span>
              <span>{t(q.label, q.en)}</span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Home;
