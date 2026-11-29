import AboutImg from '../img/about-illustration.svg';
import data from '../Adhkari/adhkar.json';
import { useT } from '../../utils/i18n';
import './About.css';

const categoriesCount = data.length;
const adhkarCount = data.reduce((sum, c) => sum + c.array.length, 0);

const About = () => {
  const t = useT();
  return (
    <section className="about" id="about">
      <div className="container about-grid">
        <div className="about-media">
          <div className="about-frame">
            <img src={AboutImg} alt={t('رسم لمسجد تحت الهلال ليلًا', 'A mosque under the crescent moon at night')} />
          </div>
          <div className="about-quote" dir="rtl" lang="ar">
            <span>﴿ فَاذْكُرُونِي أَذْكُرْكُمْ ﴾</span>
          </div>
        </div>

        <div className="about-text">
          <div className="section-head align-start">
            <span className="eyebrow">{t('عن الموقع', 'About')}</span>
            <h2>{t('رفيقك اليومي في ذكر الله', 'Your daily companion in remembering Allah')}</h2>
          </div>
          <p>
            {t(
              'يوفر موقع «أذكار المسلم» مجموعة متنوعة من الأذكار والأدعية التي تغطي مختلف المواقف التي يمر بها المسلم في حياته اليومية: أذكار الصباح والمساء، وأذكار الوضوء والصلاة، وأذكار الطعام والشراب، وأذكار النوم والاستيقاظ، وغيرها من الأذكار التي تقرّب العبد من ربه وتملأ يومه سكينة.',
              'Adhkar Al-Muslim brings together the authentic adhkar and duas for every moment of a Muslim’s day: morning and evening, wudu and prayer, eating and drinking, sleeping and waking, and much more — to bring you closer to your Lord and fill your day with tranquility. The adhkar are shown in their original Arabic with audio.'
            )}
          </p>

          <div className="stats">
            <div className="stat">
              <strong>{categoriesCount}</strong>
              <span>{t('قسم', 'chapters')}</span>
            </div>
            <div className="stat">
              <strong>{adhkarCount}</strong>
              <span>{t('ذكر ودعاء', 'adhkar & duas')}</span>
            </div>
            <div className="stat">
              <strong>{t('صوت', 'Audio')}</strong>
              <span>{t('لكل ذكر', 'for every dhikr')}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default About;
