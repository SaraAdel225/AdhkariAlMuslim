import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faWind, faDove, faCloudRain, faSun, faHandsPraying, faBookBookmark, faArrowLeft } from '@fortawesome/free-solid-svg-icons';
import { href } from '../../router';
import { useT, useLang } from '../../utils/i18n';
import { MOODS } from '../../data/moods';
import './Wird.css';

const ICONS = { wind: faWind, dove: faDove, cloud: faCloudRain, sun: faSun, hands: faHandsPraying };

// شريط «إنت حاسس بإيه؟» في الصفحة الرئيسية
const MoodBand = () => {
  const t = useT();
  const en = useLang() === 'en';
  return (
    <section className="mood-band">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">{t('وردك حسب حالتك', 'Wird for your mood')}</span>
          <h2>{t('إنت حاسس بإيه دلوقتي؟', 'How do you feel right now?')}</h2>
          <p>{t('اختار حالتك ونقترح لك أذكارًا وأدعية صحيحة تناسبها، مع مصدر كل ذكر.', 'Pick your state and get authentic adhkar and duas for it, each with its source.')}</p>
        </div>
        <nav className="mood-picker" aria-label={t('اختار حالتك', 'Pick your mood')}>
          {MOODS.map((m) => (
            <a key={m.key} href={href(`/wird/${m.key}`)} className="mood-chip">
              <span className="mood-icon">
                <FontAwesomeIcon icon={ICONS[m.icon]} />
              </span>
              <span className="mood-label">{en ? m.en : m.label}</span>
            </a>
          ))}
        </nav>
        <a className="journal-link" href={href('/journal')}>
          <FontAwesomeIcon icon={faBookBookmark} />
          <span>
            <strong>{t('مساحة بينك وبين ربنا', 'Between you and Allah')}</strong>
            {t('يوميات خاصة على جهازك بس: نعمة، ودعاء، وتوبة، وخير عملته.', 'A private journal on your device: a blessing, a dua, repentance, a good deed.')}
          </span>
          <FontAwesomeIcon icon={faArrowLeft} className="flip-ltr" />
        </a>
      </div>
    </section>
  );
};

export default MoodBand;
