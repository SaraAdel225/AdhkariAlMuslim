import { useEffect, useRef } from 'react';
import { useRoute, setPageMeta, href } from './router';
import { useSettings, FONTS, ensureFont } from './utils/settings';
import { useT } from './utils/i18n';
import Navbar from './Component/Navbar/Navbar';
import Home from './Component/Home/Home';
import PrayerStrip from './Component/Prayer/PrayerStrip';
import DailyPanel from './Component/Daily/DailyPanel';
import About from './Component/About/About';
import Benefit from './Component/Benefits/Benefits';
import CtaBand from './Component/CtaBand/CtaBand';
import AdhkarList from './Component/Adhkari/Adhkari';
import Reader from './Component/Adhkari/Reader';
import Favorites from './Component/Favorites/Favorites';
import Wird from './Component/Wird/Wird';
import MoodBand from './Component/Wird/MoodBand';
import Journal from './Component/Journal/Journal';
import Tasbeeh from './Component/Tasbeeh/Tasbeeh';
import Prayer from './Component/Prayer/Prayer';
import Stats from './Component/Stats/Stats';
import Qibla from './Component/Qibla/Qibla';
import Names from './Component/Names/Names';
import Occasions from './Component/Occasions/Occasions';
import MyAdhkar from './Component/MyAdhkar/MyAdhkar';
import Settings from './Component/Settings/Settings';
import Reminders from './Component/Settings/Reminders';
import PageHeader from './Component/PageHeader/PageHeader';
import Footer from './Component/Footer/Footer';
import adhkarData from './Component/Adhkari/adhkar.json';
import { resolveSlug } from './utils/adhkar';

// الأقسام اللي جوه الصفحة الرئيسية
const homeSections = { '/about': 'about', '/benefits': 'benefits' };

// [عنوان عربي، عنوان إنجليزي، وصف]
const pageMeta = {
  '/': [null, null, 'أذكار الصباح والمساء والنوم والصلاة وأدعية الحياة اليومية، مع الصوت والعداد ومواقيت الصلاة.'],
  '/about': ['عن الموقع', 'About'],
  '/benefits': ['فوائد الأذكار', 'Benefits of Dhikr'],
  '/adhkar': ['جميع الأذكار', 'All Adhkar', 'جميع الأذكار والأدعية من حصن المسلم مع البحث والصوت والعداد.'],
  '/favorites': ['المفضلة', 'Favorites'],
  '/tasbeeh': ['المسبحة الإلكترونية', 'Tasbeeh Counter', 'مسبحة إلكترونية بأهداف 33 و100 و1000 مع اهتزاز خفيف.'],
  '/prayer': ['مواقيت الصلاة', 'Prayer Times', 'مواقيت الصلاة حسب موقعك مع العد التنازلي للصلاة القادمة والتاريخ الهجري.'],
  '/stats': ['إحصائياتي', 'My Stats'],
  '/qibla': ['اتجاه القبلة', 'Qibla Direction', 'اعرف اتجاه القبلة من مكانك ببوصلة الموبايل.'],
  '/names': ['أسماء الله الحسنى', 'The 99 Names of Allah', 'أسماء الله الحسنى التسعة والتسعون مع معانيها.'],
  '/occasions': ['المناسبات الإسلامية', 'Islamic Occasions', 'عدّ تنازلي لرمضان والعيدين وعرفة وعاشوراء، وأيام الصيام المستحب.'],
  '/my-adhkar': ['أذكاري الخاصة', 'My Adhkar'],
  '/settings': ['الإعدادات', 'Settings'],
  '/journal': ['مساحة بينك وبين ربنا', 'Between You and Allah', 'يوميات خاصة على جهازك: نعمة تحمد الله عليها، ودعاء، وتوبة، وعمل صالح.'],
  '/wird': ['وردك حسب حالتك', 'Wird for your mood', 'اختار إنت حاسس بإيه، ونقترح لك أذكارًا وأدعية صحيحة مناسبة مع مصدر كل ذكر.'],
};

const NotFound = () => {
  const t = useT();
  return (
    <>
      <PageHeader crumbs={[{ to: '/', label: t('الرئيسية', 'Home') }]} title={t('الصفحة غير موجودة', 'Page not found')} />
      <section>
        <div className="container" style={{ textAlign: 'center' }}>
          <a className="btn btn-gold" href={href('/')}>
            {t('العودة للرئيسية', 'Back to home')}
          </a>
        </div>
      </section>
    </>
  );
};

const pages = {
  '/adhkar': AdhkarList,
  '/favorites': Favorites,
  '/tasbeeh': Tasbeeh,
  '/prayer': Prayer,
  '/stats': Stats,
  '/qibla': Qibla,
  '/names': Names,
  '/occasions': Occasions,
  '/my-adhkar': MyAdhkar,
  '/settings': Settings,
  '/journal': Journal,
};

function App() {
  const path = useRoute();
  const settings = useSettings();
  const { theme, lang, font } = settings;

  // الثيم: light / dark / dim (قراءة ليلية دافئة)
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme === 'light' ? 'light' : 'dark');
    if (theme === 'dim') root.setAttribute('data-tone', 'dim');
    else root.removeAttribute('data-tone');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === 'dim' ? '#17130d' : '#0b2e24';
  }, [theme]);

  // اللغة واتجاه الصفحة
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
  }, [lang]);

  // خط القراءة
  useEffect(() => {
    ensureFont(font);
    document.documentElement.style.setProperty('--font-dhikr', (FONTS[font] || FONTS.amiri).css);
  }, [font]);

  // رقم القسم المفتوح (عشان التبديل بين /adhkar/morning و /adhkar/evening ما يعيدش تحميل الصفحة)
  const readerMatch = path.match(/^\/adhkar\/([^/]+)$/);
  const readerKey = readerMatch ? String(resolveSlug(adhkarData, readerMatch[1]).cat?.id ?? readerMatch[1]) : null;
  const prevReaderKey = useRef(null);

  // عند تغيير الصفحة: اطلع لفوق، أو انزل للقسم المطلوب
  useEffect(() => {
    const sameCategory = readerKey && readerKey === prevReaderKey.current;
    prevReaderKey.current = readerKey;
    if (sameCategory) return;
    const section = homeSections[path];
    if (section) {
      requestAnimationFrame(() => {
        const el = document.getElementById(section);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      });
    } else if (!window.location.search.includes('d=')) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [path, readerKey]);

  useEffect(() => {
    if (path.startsWith('/adhkar/') || path.startsWith('/wird/')) return;
    const [ar, en, desc] = pageMeta[path] || ['الصفحة غير موجودة', 'Page not found'];
    setPageMeta(lang === 'en' ? en : ar, desc || pageMeta['/'][2]);
  }, [path, lang]);

  const wirdMatch = path.match(/^\/wird(?:\/([^/]+))?\/?$/);

  let page;
  if (wirdMatch) page = <Wird moodKey={wirdMatch[1]} />;
  else if (readerMatch) page = <Reader key={readerKey} slug={readerMatch[1]} />;
  else if (pages[path]) {
    const Page = pages[path];
    page = <Page />;
  } else if (path === '/' || homeSections[path]) {
    page = (
      <>
        <Home />
        <PrayerStrip />
        <DailyPanel />
        <MoodBand />
        <About />
        <Benefit />
        <CtaBand />
      </>
    );
  } else page = <NotFound />;

  return (
    <div className="App">
      <Navbar path={path} />
      <main>{page}</main>
      <Footer />
      <Reminders />
    </div>
  );
}

export default App;
