import { useEffect, useState } from 'react';

const PUBLIC = process.env.PUBLIC_URL || '';
export const AUDIO_CACHE = 'adhkar-audio-v1';

// ===== تسجيل الـ Service Worker (في النسخة النهائية بس) =====
export function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || process.env.NODE_ENV !== 'production') return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${PUBLIC}/sw.js`).catch(() => {});
  });
}

// ===== زرار "ثبّت التطبيق" =====
let deferredPrompt = null;
const installListeners = new Set();
const notifyInstall = () => installListeners.forEach((l) => l());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    notifyInstall();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    notifyInstall();
  });
}

export const isStandalone = () =>
  (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;

export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;

export function useInstallPrompt() {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    installListeners.add(l);
    return () => installListeners.delete(l);
  }, []);
  return {
    canInstall: !!deferredPrompt && !isStandalone(),
    installed: isStandalone(),
    install: async () => {
      if (!deferredPrompt) return false;
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      deferredPrompt = null;
      notifyInstall();
      return outcome === 'accepted';
    },
  };
}

// ===== حفظ الأصوات للاستخدام بدون إنترنت =====
export const audioUrl = (path) => `${PUBLIC}${path}`;

export async function cachedAudioSet() {
  if (!('caches' in window)) return new Set();
  const cache = await caches.open(AUDIO_CACHE);
  const keys = await cache.keys();
  return new Set(keys.map((r) => new URL(r.url).pathname));
}

/**
 * يحفظ قائمة أصوات — onProgress(done, total)
 * يرجّع عدد الملفات اللي فشلت
 */
export async function cacheAudio(paths, onProgress, signal) {
  if (!('caches' in window)) throw new Error('no-cache-api');
  const cache = await caches.open(AUDIO_CACHE);
  const existing = await cachedAudioSet();
  const urls = [...new Set(paths)].map(audioUrl);
  let done = 0;
  let failed = 0;
  const todo = urls.filter((u) => !existing.has(new URL(u, window.location.href).pathname));
  done = urls.length - todo.length;
  onProgress && onProgress(done, urls.length);

  // 4 ملفات في نفس الوقت
  const queue = [...todo];
  const worker = async () => {
    while (queue.length) {
      if (signal && signal.aborted) return;
      const u = queue.shift();
      try {
        const res = await fetch(u);
        if (res.ok) await cache.put(new URL(u, window.location.href).href, res);
        else failed += 1;
      } catch (e) {
        failed += 1;
      }
      done += 1;
      onProgress && onProgress(done, urls.length);
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  return failed;
}

export async function clearAudioCache() {
  if ('caches' in window) await caches.delete(AUDIO_CACHE);
}

export async function storageEstimate() {
  try {
    if (navigator.storage && navigator.storage.estimate) return await navigator.storage.estimate();
  } catch (e) {}
  return null;
}

// ===== الإشعارات =====
export const notificationsSupported = () => 'Notification' in window;

export async function requestNotifications() {
  if (!notificationsSupported()) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  try {
    return await Notification.requestPermission();
  } catch (e) {
    return 'denied';
  }
}

export async function showNotification(title, body, url = '/') {
  if (!notificationsSupported() || Notification.permission !== 'granted') return false;
  const options = {
    body,
    icon: `${PUBLIC}/icons/icon-192.png`,
    badge: `${PUBLIC}/icons/icon-192.png`,
    dir: 'auto',
    lang: 'ar',
    tag: `${title}-${url}`,
    data: { url: url.replace(/^\//, '') },
  };
  try {
    const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null;
    if (reg) {
      await reg.showNotification(title, options);
      return true;
    }
    const n = new Notification(title, options);
    n.onclick = () => {
      window.focus();
      window.location.href = `${PUBLIC}${url}`;
    };
    return true;
  } catch (e) {
    return false;
  }
}

// ===== صوت التنبيه / الأذان =====
// لو فيه ملف public/audio/adhan.mp3 يشتغل، ولو مش موجود يشتغل تنبيه هادي
let adhanAudio = null;

export function stopAdhan() {
  if (adhanAudio) {
    adhanAudio.pause();
    adhanAudio = null;
  }
}

export async function playAdhan(volume = 0.8) {
  stopAdhan();
  const a = new Audio(audioUrl('/audio/adhan.mp3'));
  a.volume = volume;
  adhanAudio = a;
  try {
    await a.play();
    return 'adhan';
  } catch (e) {
    adhanAudio = null;
    playChime(volume);
    return 'chime';
  }
}

export function playChime(volume = 0.6) {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    const notes = [659.25, 783.99, 987.77, 1318.5]; // نغمة هادية صاعدة
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = ctx.currentTime + i * 0.35;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.25 * volume, start + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 1.6);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 1.7);
    });
    setTimeout(() => ctx.close(), 3500);
  } catch (e) {}
}
