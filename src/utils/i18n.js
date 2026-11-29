import { useSettings } from './settings';

/**
 * ترجمة بسيطة للواجهة:
 *   const t = useT();
 *   t('الأذكار', 'Adhkar')
 * النص العربي للأذكار نفسها لا يُترجم.
 */
export function useT() {
  const { lang } = useSettings();
  return (ar, en) => (lang === 'en' && en !== undefined ? en : ar);
}

export function useLang() {
  return useSettings().lang;
}

// أرقام بصيغة الجمع العربية البسيطة
export const arCount = (n, one, few, many) => (n >= 3 && n <= 10 ? few : n === 1 ? one : many || one);
