// trail: [[label, href], ...]; the last entry is the current page and has no link.
export default function Breadcrumbs({ trail }) {
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      <ol>
        {trail.map(([label, href], i) => {
          const last = i === trail.length - 1;
          return (
            <li key={label}>
              {last || !href ? <span aria-current={last ? 'page' : undefined}>{label}</span> : <a href={href}>{label}</a>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
