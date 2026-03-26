import React from 'react';

type PageHeaderProps = {
  icon: React.ReactNode;
  title: string;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
};

const PageHeader: React.FC<PageHeaderProps> = ({ icon, title, subtitle, actions, className = '' }) => {
  return (
    <div className={`page-header-shell flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between ${className}`.trim()}>
      <div className="page-header-content">
        <div className="page-header-icon">
          {icon}
        </div>
        <div className="min-w-0">
          <h1 className="page-header-title">{title}</h1>
          {subtitle ? <p className="page-header-subtitle">{subtitle}</p> : null}
        </div>
      </div>

      {actions ? <div className="page-header-actions">{actions}</div> : null}
    </div>
  );
};

export default PageHeader;
