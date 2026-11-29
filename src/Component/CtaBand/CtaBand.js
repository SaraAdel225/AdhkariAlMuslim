import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft } from '@fortawesome/free-solid-svg-icons';
import data from '../Adhkari/adhkar.json';
import { href } from '../../router';
import { useT } from '../../utils/i18n';
import './CtaBand.css';

const CtaBand = () => {
  const t = useT();
  return (
    <section className="cta-band">
      <div className="container">
        <div className="cta-card">
          <div>
            <h2>{t(`${data.length} قسمًا من الأذكار والأدعية`, `${data.length} chapters of adhkar and duas`)}</h2>
            <p>
              {t(
                'ابحث عن الذكر الذي تحتاجه، واقرأه مع العدّاد والصوت في صفحة خاصة به.',
                'Find the dhikr you need and read it with a counter and audio on its own page.'
              )}
            </p>
          </div>
          <a href={href('/adhkar')} className="btn btn-gold">
            {t('تصفّح جميع الأذكار', 'Browse all adhkar')}
            <FontAwesomeIcon icon={faArrowLeft} className="flip-ltr" />
          </a>
        </div>
      </div>
    </section>
  );
};

export default CtaBand;
