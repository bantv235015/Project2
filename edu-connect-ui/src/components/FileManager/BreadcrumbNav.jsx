import React from 'react';

const BreadcrumbNav = ({ breadcrumb, onNavigate }) => (
  <nav className="flex items-center text-label-md font-label-md text-on-surface-variant gap-1">
    <button
      onClick={() => onNavigate(null)}
      className="hover:text-primary transition-colors"
    >
      My Files
    </button>
    {breadcrumb.map((crumb, i) => (
      <React.Fragment key={crumb._id}>
        <span className="material-symbols-outlined text-sm text-outline">chevron_right</span>
        {i === breadcrumb.length - 1 ? (
          <span className="text-on-surface font-medium">{crumb.name}</span>
        ) : (
          <button
            onClick={() => onNavigate(crumb._id)}
            className="hover:text-primary transition-colors"
          >
            {crumb.name}
          </button>
        )}
      </React.Fragment>
    ))}
  </nav>
);

export default BreadcrumbNav;
