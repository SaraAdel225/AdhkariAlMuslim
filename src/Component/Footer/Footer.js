import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faStarAndCrescent, faArrowUp } from '@fortawesome/free-solid-svg-icons';
import whats from '../img/whats-app.png';
import telegram from '../img/telegram.png';
import { href } from '../../router';
import { useT } from '../../utils/i18n';
import './Footer.css';

const popular = [
  { to: '/adhkar/morning', label: 'أذكار الصباح', en: 'Morning adhkar' },
  { to: '/adhkar/evening', label: 'أذكار المساء', en: 'Evening adhkar' },
  { to: '/adhkar/sleep', label: 'أذكار النوم', en: 'Before sleeping' },
  { to: '/adhkar/after-prayer', label: 'الأذكار بعد الصلاة', en: 'After prayer' },
  { to: '/adhkar/travel', label: 'دعاء السفر', en: 'Travel dua' },
];

const quick = [
  ['/', 'الرئيسية', 'Home'],
  ['/about', 'عن الموقع', 'About'],
  ['/benefits', 'فوائد الأذكار', 'Benefits'],
  ['/adhkar', 'جميع الأذكار', 'All adhkar'],
  ['/wird', 'وردك حسب حالتك', 'Wird for your mood'],
  ['/journal', 'بينك وبين ربنا', 'Private journal'],
  ['/tasbeeh', 'المسبحة', 'Tasbeeh'],
  ['/prayer', 'مواقيت الصلاة', 'Prayer times'],
  ['/qibla', 'اتجاه القبلة', 'Qibla'],
  ['/names', 'أسماء الله الحسنى', '99 Names'],
  ['/occasions', 'المناسبات', 'Occasions'],
  ['/favorites', 'المفضلة', 'Favorites'],
  ['/my-adhkar', 'أذكاري الخاصة', 'My adhkar'],
  ['/stats', 'إحصائياتي', 'My stats'],
  ['/settings', 'الإعدادات', 'Settings'],
];

const Footer = () => {
  const t = useT();
  return (
    <footer className="footer">
      <div className="footer-pattern" aria-hidden="true" />
      <div className="container footer-grid">
        <div className="footer-brand">
          <div className="brand">
            <span className="brand-mark">
              <FontAwesomeIcon icon={faStarAndCrescent} />
            </span>
            <span className="brand-text">{t('أذكار المسلم', 'Adhkar Al-Muslim')}</span>
          </div>
          <p dir="rtl" lang="ar">
            «مَثَلُ الَّذِي يَذْكُرُ رَبَّهُ وَالَّذِي لَا يَذْكُرُ رَبَّهُ، مَثَلُ الْحَيِّ وَالْمَيِّتِ»
          </p>
        </div>

        <div className="footer-col">
          <h4>{t('روابط سريعة', 'Quick links')}</h4>
          <ul className="footer-links-2col">
            {quick.map(([to, ar, en]) => (
              <li key={to}>
                <a href={href(to)}>{t(ar, en)}</a>
              </li>
            ))}
          </ul>
        </div>

        <div className="footer-col">
          <h4>{t('الأكثر قراءة', 'Most read')}</h4>
          <ul>
            {popular.map((p) => (
              <li key={p.to}>
                <a href={href(p.to)}>{t(p.label, p.en)}</a>
              </li>
            ))}
          </ul>
        </div>

        <div className="footer-col">
          <h4>{t('تواصل معنا', 'Contact')}</h4>
          <div className="socials">
            <a href="https://wa.me/01020870630" target="_blank" rel="noreferrer" aria-label="واتساب">
              <img src={whats} alt="" />
            </a>
            <a href="https://t.me/01020870630" target="_blank" rel="noreferrer" aria-label="تيليجرام">
              <img src={telegram} alt="" />
            </a>
          </div>
        </div>
      </div>

      <div className="container footer-bottom">
        <span>Made By Sara Adel</span>
        <button className="to-top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label={t('العودة للأعلى', 'Back to top')}>
          <FontAwesomeIcon icon={faArrowUp} />
        </button>
      </div>
    </footer>
  );
};

export default Footer;
