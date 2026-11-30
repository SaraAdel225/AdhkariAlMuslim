import { useEffect, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faMoon,
  faSun,
  faBars,
  faXmark,
  faStarAndCrescent,
  faChevronDown,
  faStar,
  faHeartPulse,
  faBookBookmark,
  faPenToSquare,
  faKaaba,
  faCalendarDays,
  faChartLine,
  faGear,
  faBookQuran,
  faDownload,
} from '@fortawesome/free-solid-svg-icons';
import { href } from '../../router';
import { useSettings, updateSettings } from '../../utils/settings';
import { useT } from '../../utils/i18n';
import { useInstallPrompt } from '../Settings/pwa';
import './Navbar.css';

const Navbar = ({ path }) => {
  const t = useT();
  const { theme, lang } = useSettings();
  const { canInstall, install } = useInstallPrompt();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef(null);

  const links = [
    { to: '/', label: t('الرئيسية', 'Home'), match: (p) => p === '/' || p === '/about' || p === '/benefits' },
    { to: '/adhkar', label: t('الأذكار', 'Adhkar'), match: (p) => p.startsWith('/adhkar') },
    { to: '/tasbeeh', label: t('المسبحة', 'Tasbeeh'), match: (p) => p === '/tasbeeh' },
    { to: '/prayer', label: t('مواقيت الصلاة', 'Prayer Times'), match: (p) => p === '/prayer' },
  ];

  const more = [
    { to: '/wird', label: t('وردك حسب حالتك', 'Wird for your mood'), icon: faHeartPulse },
    { to: '/journal', label: t('بينك وبين ربنا', 'Private journal'), icon: faBookBookmark },
    { to: '/favorites', label: t('المفضلة', 'Favorites'), icon: faStar },
    { to: '/my-adhkar', label: t('أذكاري الخاصة', 'My Adhkar'), icon: faPenToSquare },
    { to: '/names', label: t('أسماء الله الحسنى', '99 Names of Allah'), icon: faBookQuran },
    { to: '/qibla', label: t('اتجاه القبلة', 'Qibla'), icon: faKaaba },
    { to: '/occasions', label: t('المناسبات', 'Occasions'), icon: faCalendarDays },
    { to: '/stats', label: t('إحصائياتي', 'My Stats'), icon: faChartLine },
    { to: '/settings', label: t('الإعدادات', 'Settings'), icon: faGear },
  ];
  const moreActive = more.some((m) => m.to === path || (m.to === '/wird' && path.startsWith('/wird/')));

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
    setMoreOpen(false);
  }, [path]);

  // قفل قائمة "المزيد" عند الضغط براها
  useEffect(() => {
    if (!moreOpen) return;
    const onDoc = (e) => {
      if (moreRef.current && !moreRef.current.contains(e.target)) setMoreOpen(false);
    };
    const onKey = (e) => e.key === 'Escape' && setMoreOpen(false);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [moreOpen]);

  const isDark = theme !== 'light';

  return (
    <header className={`navbar ${scrolled ? 'is-scrolled' : ''} ${open ? 'is-open' : ''}`}>
      <div className="container navbar-inner">
        <a href={href('/')} className="brand">
          <span className="brand-mark">
            <FontAwesomeIcon icon={faStarAndCrescent} />
          </span>
          <span className="brand-text">{t('أذكار المسلم', 'Adhkar Al‑Muslim')}</span>
        </a>

        <nav className="nav-links" aria-label={t('القائمة الرئيسية', 'Main menu')}>
          {links.map((l) => (
            <a
              key={l.to}
              href={href(l.to)}
              className={l.match(path) ? 'is-active' : ''}
              aria-current={l.match(path) ? 'page' : undefined}
            >
              {l.label}
            </a>
          ))}

          {/* على الموبايل: كل الروابط تحت بعض */}
          {more.map((m) => (
            <a key={m.to} href={href(m.to)} className={`mobile-only ${path === m.to ? 'is-active' : ''}`}>
              <FontAwesomeIcon icon={m.icon} />
              {m.label}
            </a>
          ))}

          <div className="nav-more desktop-only" ref={moreRef}>
            <button
              className={`more-btn ${moreActive ? 'is-active' : ''}`}
              onClick={() => setMoreOpen((o) => !o)}
              aria-expanded={moreOpen}
              aria-haspopup="true"
            >
              {t('المزيد', 'More')}
              <FontAwesomeIcon icon={faChevronDown} />
            </button>
            {moreOpen && (
              <div className="more-menu" role="menu">
                {more.map((m) => (
                  <a key={m.to} role="menuitem" href={href(m.to)} className={path === m.to ? 'is-active' : ''}>
                    <FontAwesomeIcon icon={m.icon} />
                    {m.label}
                  </a>
                ))}
              </div>
            )}
          </div>
        </nav>

        <div className="nav-actions">
          {canInstall && (
            <button className="icon-btn" onClick={install} title={t('ثبّت التطبيق', 'Install app')} aria-label={t('ثبّت التطبيق', 'Install app')}>
              <FontAwesomeIcon icon={faDownload} />
            </button>
          )}
          <button
            className="icon-btn lang-btn"
            onClick={() => updateSettings({ lang: lang === 'en' ? 'ar' : 'en' })}
            aria-label={lang === 'en' ? 'العربية' : 'English'}
            title={lang === 'en' ? 'العربية' : 'English'}
          >
            {lang === 'en' ? 'ع' : 'EN'}
          </button>
          <button
            className="icon-btn"
            onClick={() => updateSettings({ theme: isDark ? 'light' : 'dark' })}
            aria-label={isDark ? t('الوضع الفاتح', 'Light mode') : t('الوضع الليلي', 'Dark mode')}
            title={isDark ? t('الوضع الفاتح', 'Light mode') : t('الوضع الليلي', 'Dark mode')}
          >
            <FontAwesomeIcon icon={isDark ? faSun : faMoon} />
          </button>
          <button
            className="icon-btn menu-btn"
            onClick={() => setOpen((o) => !o)}
            aria-label={t('القائمة', 'Menu')}
            aria-expanded={open}
          >
            <FontAwesomeIcon icon={open ? faXmark : faBars} />
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
