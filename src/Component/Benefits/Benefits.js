import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSpa, faHandHoldingHeart, faShieldHalved, faKaaba, faDove } from '@fortawesome/free-solid-svg-icons';
import { useT } from '../../utils/i18n';
import './Benefits.css';

const benefits = [
  {
    title: ['تأمّل', 'Reflection'],
    icon: faSpa,
    text: [
      'يساعد الاستمرار في الأذكار على التأمل والانغماس في ذكر الله، فيهدأ العقل وتتحقق السكينة الداخلية.',
      'Regular dhikr deepens reflection and absorption in the remembrance of Allah, calming the mind and bringing inner peace.',
    ],
  },
  {
    title: ['تواصل', 'Connection'],
    icon: faHandHoldingHeart,
    text: [
      'يعزز الذكر التواصل الدائم مع الله، ويعكس الرغبة في القرب منه والاعتماد عليه في كل الأحوال.',
      'Dhikr keeps you constantly connected to Allah, reflecting a desire to be near Him and rely on Him in every situation.',
    ],
  },
  {
    title: ['سلامة', 'Protection'],
    icon: faShieldHalved,
    text: [
      'تحفظ الأذكار المسلم من الشرور والمحن، وتمنحه الشعور بالأمان والراحة النفسية والثقة في حفظ الله.',
      'Adhkar protect the believer from harm and hardship, bringing a sense of safety, ease and trust in Allah’s care.',
    ],
  },
  {
    title: ['قُربة', 'Nearness'],
    icon: faKaaba,
    text: [
      'الذكر من أعظم القربات إلى الله، فهو وسيلة للتقرب منه وتقوية العلاقة الروحية بين العبد وخالقه.',
      'Dhikr is among the greatest acts of drawing near to Allah, strengthening the bond between the servant and his Creator.',
    ],
  },
  {
    title: ['اطمئنان', 'Tranquility'],
    icon: faDove,
    text: [
      'يمنح الذكر طمأنينة القلب والرضا بالقدر، ويخفف القلق والتوتر ويحقق السلام الداخلي.',
      'Dhikr brings a tranquil heart and contentment with Allah’s decree, easing worry and stress.',
    ],
  },
];

const Benefit = () => {
  const t = useT();
  return (
    <section className="benefits" id="benefits">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">{t('فوائد الأذكار', 'Benefits of dhikr')}</span>
          <h2>{t('لماذا نداوم على الذكر؟', 'Why keep up with dhikr?')}</h2>
          <p>
            {t(
              'ثمرات عظيمة يجنيها المسلم في قلبه ونفسه حين يجعل ذكر الله جزءًا من يومه.',
              'Great rewards a Muslim gains in heart and soul by making the remembrance of Allah part of every day.'
            )}
          </p>
        </div>

        <div className="benefit-grid">
          {benefits.map((b, i) => (
            <article className="benefit-card" key={b.title[0]} style={{ animationDelay: `${i * 0.08}s` }}>
              <span className="benefit-num">{String(i + 1).padStart(2, '0')}</span>
              <div className="benefit-icon">
                <FontAwesomeIcon icon={b.icon} />
              </div>
              <h3>{t(...b.title)}</h3>
              <p>{t(...b.text)}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Benefit;
