import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus, faPen, faTrashCan, faCheck, faRotateLeft, faXmark, faFeather } from '@fortawesome/free-solid-svg-icons';
import PageHeader from '../PageHeader/PageHeader';
import { useLocalState, useProgress, recordCompletion } from '../../utils/storage';
import { useT } from '../../utils/i18n';
import '../Adhkari/Adhkari.css';
import './MyAdhkar.css';

const PRESETS = [1, 3, 7, 10, 33, 100];
const pKey = (id) => `my:all:${id}`;

const emptyForm = { text: '', count: 1, editing: null };

const MyAdhkar = () => {
  const t = useT();
  const [list, setList] = useLocalState('my-adhkar-v1', []);
  const [counts, setCounts] = useProgress();
  const [form, setForm] = useState(emptyForm);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const remaining = (d) => (counts[pKey(d.id)] === undefined ? d.count : counts[pKey(d.id)]);

  const save = (e) => {
    e.preventDefault();
    const text = form.text.trim();
    const count = Math.max(1, Math.min(10000, Number(form.count) || 1));
    if (!text) return;
    if (form.editing) {
      setList((l) => l.map((d) => (d.id === form.editing ? { ...d, text, count } : d)));
      setCounts((c) => {
        const n = { ...c };
        delete n[pKey(form.editing)];
        return n;
      });
    } else {
      setList((l) => [...l, { id: Date.now(), text, count }]);
    }
    setForm(emptyForm);
  };

  const tap = (d) => {
    const k = pKey(d.id);
    setCounts((c) => {
      const cur = c[k] === undefined ? d.count : c[k];
      if (cur <= 0) return c;
      const next = { ...c, [k]: cur - 1 };
      // لما كل أذكاري تخلص، تتسجل في الإحصائيات
      const allDone = list.every((x) => (x.id === d.id ? cur - 1 : next[pKey(x.id)] ?? x.count) === 0);
      if (allDone) recordCompletion('my:all');
      return next;
    });
    if (navigator.vibrate) navigator.vibrate(12);
  };

  const resetAll = () =>
    setCounts((c) => {
      const n = { ...c };
      list.forEach((d) => delete n[pKey(d.id)]);
      return n;
    });

  const remove = (id) => {
    setList((l) => l.filter((d) => d.id !== id));
    setConfirmDelete(null);
  };

  const doneCount = list.filter((d) => remaining(d) === 0).length;

  return (
    <>
      <PageHeader
        crumbs={[{ to: '/', label: t('الرئيسية', 'Home') }, { label: t('أذكاري الخاصة', 'My Adhkar') }]}
        eyebrow={t('محفوظة على جهازك', 'Saved on your device')}
        title={t('أذكاري الخاصة', 'My Adhkar')}
        subtitle={t('أضف أدعيتك وأذكارك الخاصة، وتابعها بالعداد كل يوم.', 'Add your own duas and adhkar and track them daily.')}
      />

      <section className="my-adhkar">
        <div className="container">
          <form className="my-form" onSubmit={save}>
            <label htmlFor="my-text" className="my-label">
              <FontAwesomeIcon icon={faFeather} />
              {form.editing ? t('تعديل الذكر', 'Edit dhikr') : t('ذكر أو دعاء جديد', 'New dhikr or dua')}
            </label>
            <textarea
              id="my-text"
              dir="rtl"
              lang="ar"
              rows={3}
              value={form.text}
              onChange={(e) => setForm((f) => ({ ...f, text: e.target.value }))}
              placeholder="اكتب الذكر أو الدعاء هنا…"
              maxLength={2000}
            />
            <div className="my-form-row">
              <span className="my-count-label">{t('عدد المرات:', 'Repeat:')}</span>
              <div className="my-presets">
                {PRESETS.map((p) => (
                  <button
                    type="button"
                    key={p}
                    className={Number(form.count) === p ? 'is-active' : ''}
                    onClick={() => setForm((f) => ({ ...f, count: p }))}
                  >
                    {p}
                  </button>
                ))}
                <input
                  type="number"
                  min="1"
                  max="10000"
                  value={form.count}
                  onChange={(e) => setForm((f) => ({ ...f, count: e.target.value }))}
                  aria-label={t('عدد مخصص', 'Custom count')}
                />
              </div>
              <div className="my-form-actions">
                {form.editing && (
                  <button type="button" className="btn btn-outline" onClick={() => setForm(emptyForm)}>
                    <FontAwesomeIcon icon={faXmark} />
                    {t('إلغاء', 'Cancel')}
                  </button>
                )}
                <button type="submit" className="btn btn-gold" disabled={!form.text.trim()}>
                  <FontAwesomeIcon icon={form.editing ? faCheck : faPlus} />
                  {form.editing ? t('حفظ التعديل', 'Save') : t('إضافة', 'Add')}
                </button>
              </div>
            </div>
          </form>

          {list.length > 0 ? (
            <>
              <div className="my-head">
                <h2>
                  {t('أذكاري', 'My list')} <span>{doneCount} / {list.length}</span>
                </h2>
                <button className="btn btn-outline" onClick={resetAll}>
                  <FontAwesomeIcon icon={faRotateLeft} />
                  {t('إعادة العدّ', 'Reset')}
                </button>
              </div>
              <div className="dhikr-list my-list">
                {list.map((d, idx) => {
                  const rem = remaining(d);
                  const done = rem === 0;
                  const r = 26;
                  const c = 2 * Math.PI * r;
                  return (
                    <article key={d.id} className={`dhikr-card ${done ? 'is-done' : ''}`}>
                      <span className="dhikr-index">{idx + 1}</span>
                      <div className="dhikr-tools">
                        <button
                          onClick={() => {
                            setForm({ text: d.text, count: d.count, editing: d.id });
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          aria-label={t('تعديل', 'Edit')}
                          title={t('تعديل', 'Edit')}
                        >
                          <FontAwesomeIcon icon={faPen} />
                        </button>
                        <button onClick={() => setConfirmDelete(d.id)} aria-label={t('حذف', 'Delete')} title={t('حذف', 'Delete')}>
                          <FontAwesomeIcon icon={faTrashCan} />
                        </button>
                      </div>
                      <p className="dhikr-text" dir="rtl" lang="ar" onClick={() => !done && tap(d)}>
                        {d.text}
                      </p>
                      {confirmDelete === d.id && (
                        <div className="my-confirm">
                          <span>{t('حذف هذا الذكر نهائيًا؟', 'Delete this dhikr permanently?')}</span>
                          <button className="btn btn-outline" onClick={() => setConfirmDelete(null)}>
                            {t('لا', 'No')}
                          </button>
                          <button className="btn btn-danger" onClick={() => remove(d.id)}>
                            {t('حذف', 'Delete')}
                          </button>
                        </div>
                      )}
                      <div className="dhikr-footer">
                        <span className="repeat-hint">
                          {d.count > 1 ? t(`التكرار: ${d.count} مرات`, `Repeat ${d.count} times`) : t('مرة واحدة', 'Once')}
                        </span>
                        <button
                          className={`counter ${done ? 'is-done' : ''}`}
                          onClick={() => tap(d)}
                          disabled={done}
                          aria-label={done ? t('تم', 'Done') : t(`المتبقي ${rem}`, `${rem} remaining`)}
                        >
                          <svg viewBox="0 0 60 60" aria-hidden="true">
                            <circle className="ring-bg" cx="30" cy="30" r={r} />
                            <circle className="ring" cx="30" cy="30" r={r} strokeDasharray={c} strokeDashoffset={c * (rem / d.count)} />
                          </svg>
                          <span className="counter-value">{done ? <FontAwesomeIcon icon={faCheck} /> : rem}</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          ) : (
            <p className="my-empty">{t('لم تُضف أي ذكر بعد — اكتب أول ذكر في المربع بالأعلى.', 'No adhkar yet — write your first one above.')}</p>
          )}
        </div>
      </section>
    </>
  );
};

export default MyAdhkar;
