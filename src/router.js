import { useEffect, useState } from 'react';

// راوتر بسيط بروابط حقيقية  (/adhkar/morning)
// - مش محتاج أي مكتبة
// - بيشتغل لو الموقع مرفوع على فولدر فرعي (homepage في package.json)
// - الروابط القديمة (#/adhkar/1) بتتحول لوحدها للشكل الجديد

export const BASE = (() => {
  try {
    return new URL(process.env.PUBLIC_URL || '/', window.location.origin).pathname.replace(/\/$/, '');
  } catch (e) {
    return '';
  }
})();

export const href = (to) => `${BASE}${to === '/' ? '/' : to}`;

const currentPath = () => {
  let p = window.location.pathname;
  if (BASE && p.startsWith(BASE)) p = p.slice(BASE.length);
  if (!p || p === '') p = '/';
  return p.length > 1 ? p.replace(/\/$/, '') : p;
};

const notify = () => window.dispatchEvent(new Event('routechange'));

export const navigate = (to, { replace = false } = {}) => {
  const url = href(to);
  if (url === window.location.pathname + window.location.search) return;
  window.history[replace ? 'replaceState' : 'pushState']({}, '', url);
  notify();
};

// تحويل الروابط القديمة اللي بالـ hash
const upgradeHashLink = () => {
  const h = window.location.hash;
  if (h.startsWith('#/')) {
    window.history.replaceState({}, '', href(h.slice(1)));
  } else if (/^#(about|benefits|adhkar)$/.test(h)) {
    window.history.replaceState({}, '', href(`/${h.slice(1)}`));
  }
};

// أي لينك داخلي في الموقع يفتح من غير إعادة تحميل الصفحة
const onLinkClick = (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest && e.target.closest('a');
  if (!a || !a.href || a.target === '_blank' || a.hasAttribute('download')) return;
  const url = new URL(a.href, window.location.href);
  if (url.origin !== window.location.origin) return;
  if (BASE && !url.pathname.startsWith(BASE)) return;
  // ملفات (صوت/صور) تتفتح عادي
  if (/\.[a-z0-9]{2,5}$/i.test(url.pathname)) return;
  e.preventDefault();
  let p = url.pathname.slice(BASE.length) || '/';
  navigate(p + url.search);
};

export function useRoute() {
  const [path, setPath] = useState(() => {
    upgradeHashLink();
    return currentPath();
  });

  useEffect(() => {
    const update = () => setPath(currentPath());
    window.addEventListener('popstate', update);
    window.addEventListener('routechange', update);
    document.addEventListener('click', onLinkClick);
    return () => {
      window.removeEventListener('popstate', update);
      window.removeEventListener('routechange', update);
      document.removeEventListener('click', onLinkClick);
    };
  }, []);

  return path;
}

// عنوان الصفحة ووصفها (بيفيد في المشاركة ونتائج البحث)
const SITE = 'أذكار المسلم';
export const setPageMeta = (title, description) => {
  document.title = title ? `${title} | ${SITE}` : SITE;
  if (description) {
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'description';
      document.head.appendChild(meta);
    }
    meta.content = description;
  }
};
