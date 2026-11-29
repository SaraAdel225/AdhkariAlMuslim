import { href } from '../../router';
import './PageHeader.css';

/**
 * رأس الصفحات الداخلية (صفحة الأذكار وصفحة كل ذكر)
 * crumbs: [{ to: '/', label: 'الرئيسية' }, { label: 'الحالية' }]
 */
const PageHeader = ({ eyebrow, title, subtitle, crumbs = [], children }) => {
  return (
    <section className="page-header">
      <div className="page-header-pattern" aria-hidden="true" />
      <div className="container page-header-inner">
        {crumbs.length > 0 && (
          <nav className="crumbs" aria-label="مسار الصفحة">
            {crumbs.map((c, i) => (
              <span key={i}>
                {c.to ? <a href={href(c.to)}>{c.label}</a> : <span aria-current="page">{c.label}</span>}
                {i < crumbs.length - 1 && <span className="crumb-sep">/</span>}
              </span>
            ))}
          </nav>
        )}
        {eyebrow && <span className="page-eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
        {children}
      </div>
    </section>
  );
};

export default PageHeader;
