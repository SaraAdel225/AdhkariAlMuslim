// «مساحة بينك وبين ربنا» — يوميات خاصة
// كل حاجة بتتحفظ على الجهاز بس (localStorage)، ومفيش أي إرسال لأي سيرفر.
// لو المستخدم حط رقم سري: البيانات بتتشفّر بـ AES-GCM بمفتاح مشتق من الرقم السري (PBKDF2)،
// والمفتاح بيفضل في الذاكرة بس طول ما الصفحة مفتوحة.

const KEY = 'private-journal-v1';
const ITERATIONS = 250000;

export const FIELDS = ['gratitude', 'dua', 'repent', 'deed'];

// المفتاح المفكوك — في الذاكرة فقط
let sessionKey = null;
let sessionSalt = null;

const enc = new TextEncoder();
const dec = new TextDecoder();

const toB64 = (buf) => {
  const bytes = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i += 1) s += String.fromCharCode(bytes[i]);
  return btoa(s);
};
const fromB64 = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

export const cryptoSupported = () => !!(window.crypto && window.crypto.subtle);

const readRaw = () => {
  try {
    const v = localStorage.getItem(KEY);
    return v ? JSON.parse(v) : null;
  } catch (e) {
    return null;
  }
};

const writeRaw = (obj) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(obj));
    return true;
  } catch (e) {
    return false;
  }
};

export const isEncrypted = () => {
  const raw = readRaw();
  return !!(raw && raw.enc);
};

export const isUnlocked = () => !isEncrypted() || !!sessionKey;

async function deriveKey(pass, salt) {
  const base = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

async function encryptEntries(entries, key, salt) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(entries)));
  return { v: 1, enc: true, salt: toB64(salt), iv: toB64(iv), ct: toB64(ct) };
}

/** قراءة اليوميات (لو مقفولة ولسه ما اتفتحتش بيرجع null) */
export async function loadEntries() {
  const raw = readRaw();
  if (!raw) return {};
  if (!raw.enc) return raw.entries || {};
  if (!sessionKey) return null;
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(raw.iv) }, sessionKey, fromB64(raw.ct));
  return JSON.parse(dec.decode(pt));
}

/** فتح القفل — بيرمي خطأ لو الرقم غلط */
export async function unlock(pass) {
  const raw = readRaw();
  if (!raw || !raw.enc) return loadEntries();
  const salt = fromB64(raw.salt);
  const key = await deriveKey(pass, salt);
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(raw.iv) }, key, fromB64(raw.ct)); // يرمي لو الرقم غلط
  sessionKey = key;
  sessionSalt = salt;
  return JSON.parse(dec.decode(pt));
}

export function lock() {
  sessionKey = null;
  sessionSalt = null;
}

/** حفظ (بيشفّر تلقائيًا لو القفل مفعّل) */
export async function saveEntries(entries) {
  if (isEncrypted()) {
    if (!sessionKey) return false;
    return writeRaw(await encryptEntries(entries, sessionKey, sessionSalt));
  }
  return writeRaw({ v: 1, enc: false, entries });
}

/** تفعيل أو تغيير الرقم السري */
export async function setPasscode(pass, entries) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await deriveKey(pass, salt);
  const ok = writeRaw(await encryptEntries(entries, key, salt));
  if (ok) {
    sessionKey = key;
    sessionSalt = salt;
  }
  return ok;
}

/** إلغاء القفل (البيانات بترجع غير مشفّرة على الجهاز) */
export function removePasscode(entries) {
  lock();
  return writeRaw({ v: 1, enc: false, entries });
}

/** مسح كل اليوميات نهائيًا */
export function wipeJournal() {
  lock();
  try {
    localStorage.removeItem(KEY);
  } catch (e) {}
}

// ===== النسخ الاحتياطي =====
// النسخة بتتصدّر بنفس حالتها: لو القفل مفعّل بتطلع مشفّرة.
export function exportBackup() {
  const raw = readRaw() || { v: 1, enc: false, entries: {} };
  const blob = new Blob([JSON.stringify({ app: 'adhkar-journal', ...raw })], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `journal-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** استيراد نسخة — بيرجع 'ok' أو 'invalid' */
export async function importBackup(file) {
  try {
    const data = JSON.parse(await file.text());
    if (data.app !== 'adhkar-journal') return 'invalid';
    if (data.enc && !(data.salt && data.iv && data.ct)) return 'invalid';
    if (!data.enc && typeof data.entries !== 'object') return 'invalid';
    lock();
    const { app, ...raw } = data;
    return writeRaw(raw) ? 'ok' : 'invalid';
  } catch (e) {
    return 'invalid';
  }
}

export const hasContent = (entry) => !!entry && FIELDS.some((f) => (entry[f] || '').trim());

/** عدد الأيام المتتالية اللي اتكتب فيها */
export function journalStreak(entries, dayKeyFn, addDaysFn) {
  let d = new Date();
  if (!hasContent(entries[dayKeyFn(d)])) d = addDaysFn(d, -1);
  let n = 0;
  while (hasContent(entries[dayKeyFn(d)])) {
    n += 1;
    d = addDaysFn(d, -1);
  }
  return n;
}
