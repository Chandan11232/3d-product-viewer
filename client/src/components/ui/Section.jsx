import { Icon } from './Icon.jsx';

/** Collapsible sidebar section built on native <details> (keyboard accessible for free). */
export function Section({ title, icon, children, defaultOpen = true, aside }) {
  return (
    <details className="section" open={defaultOpen}>
      <summary className="section__header">
        <Icon name={icon} />
        <span className="section__title">{title}</span>
        {aside && <span className="section__aside">{aside}</span>}
        <span className="section__chevron" aria-hidden="true" />
      </summary>
      <div className="section__body">{children}</div>
    </details>
  );
}
